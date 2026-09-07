import { config } from '../config/env.config';
import { logger } from '../config/logger.config';
import { syncAuctionStatuses } from './auction-status.job';
import { expireStaleListings } from './listing-expiry.job';
import { refreshLocationStatistics } from './location-stats.job';
import { processSubscriptionLifecycle } from './subscription-lifecycle.job';
import { retryFailedNotifications } from './notification-retry.job';
import { expireListingBoosts } from './listing-boost-expiry.job';
import { purgeExpiredOtps } from './otp-cleanup.job';
import { dispatchAuctionReminders } from './auction-reminders.job';
import { checkUncontactedLeads } from './lead-followup.job';
import { syncProjectTimelines } from './project-timeline.job';
import { processVerificationQueue } from './verification-processing.job';
import { precomputeHotspots } from './hotspots-aggregation.job';
import { aggregatePlatformAnalytics } from './analytics-aggregation.job';
import { warmPropertyAiScores } from './ai-score-batch.job';
import { purgeOrphanedMedia } from './media-cleanup.job';
import { purgeOldAuditLogs } from './audit-cleanup.job';
import { dispatchSavedSearchDigests } from './saved-search-digest.job';

export interface ScheduledJob {
  readonly name: string;
  readonly intervalMs: number;
  readonly run: () => Promise<any>;
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const JOBS: readonly ScheduledJob[] = [
  // High Priority: Reliability, Security & Lifecycle
  { name: 'auction-status', intervalMs: 5 * MINUTE, run: syncAuctionStatuses },
  { name: 'notification-retry', intervalMs: 5 * MINUTE, run: retryFailedNotifications },
  { name: 'otp-cleanup', intervalMs: 15 * MINUTE, run: purgeExpiredOtps },
  { name: 'subscription-lifecycle', intervalMs: 30 * MINUTE, run: processSubscriptionLifecycle },
  { name: 'listing-expiry', intervalMs: HOUR, run: expireStaleListings },
  { name: 'listing-boost-expiry', intervalMs: HOUR, run: expireListingBoosts },

  // Medium Priority: Business Operations & Reminders
  { name: 'verification-processing', intervalMs: 10 * MINUTE, run: processVerificationQueue },
  { name: 'auction-reminders', intervalMs: 15 * MINUTE, run: dispatchAuctionReminders },
  { name: 'lead-followup', intervalMs: 12 * HOUR, run: checkUncontactedLeads },
  { name: 'project-timeline', intervalMs: DAY, run: syncProjectTimelines },

  // Medium Priority: AI & Analytics
  { name: 'ai-score-batch', intervalMs: 30 * MINUTE, run: warmPropertyAiScores },
  { name: 'location-stats', intervalMs: 6 * HOUR, run: refreshLocationStatistics },
  { name: 'hotspots-aggregation', intervalMs: 6 * HOUR, run: precomputeHotspots },
  { name: 'analytics-aggregation', intervalMs: DAY, run: aggregatePlatformAnalytics },

  // Low Priority: Maintenance & Housekeeping
  { name: 'saved-search-digest', intervalMs: DAY, run: dispatchSavedSearchDigests },
  { name: 'media-cleanup', intervalMs: DAY, run: purgeOrphanedMedia },
  { name: 'audit-cleanup', intervalMs: 7 * DAY, run: purgeOldAuditLogs },
];

const timers: NodeJS.Timeout[] = [];
const runningJobs = new Set<string>();

import { getRedis } from '../config/redis.config';

/**
 * Executes a job safely, preventing overlapping execution ticks across cluster instances.
 */
export const runSafely = async (job: ScheduledJob): Promise<void> => {
  if (runningJobs.has(job.name)) {
    logger.warn({ job: job.name }, '[Jobs] Previous run still active — skipping tick');
    return;
  }

  const redis = getRedis();
  const lockKey = `job:lock:${job.name}`;
  const lockTTLSeconds = Math.max(Math.floor(job.intervalMs / 1000) - 5, 10);
  let lockAcquired = false;

  if (redis) {
    try {
      const result = await redis.set(lockKey, 'LOCKED', 'EX', lockTTLSeconds, 'NX');
      if (!result) {
        logger.debug({ job: job.name }, '[Jobs] Job lock active on another node — skipping tick');
        return;
      }
      lockAcquired = true;
    } catch {
      // Fallback to local process set if Redis call fails
    }
  }

  runningJobs.add(job.name);
  const start = Date.now();

  try {
    await job.run();
    logger.debug({ job: job.name, durationMs: Date.now() - start }, '[Jobs] Job finished');
  } catch (error: any) {
    logger.error({ err: error.message, job: job.name }, '[Jobs] Job execution failed');
  } finally {
    runningJobs.delete(job.name);
    if (lockAcquired && redis) {
      await redis.del(lockKey).catch(() => {});
    }
  }
};

/**
 * Starts all scheduled background timers.
 */
export const startScheduledJobs = (): void => {
  if (config.isTest) return;

  for (const job of JOBS) {
    const timer = setInterval(() => void runSafely(job), job.intervalMs);
    timer.unref();
    timers.push(timer);
  }

  logger.info({ jobs: JOBS.map((j) => j.name) }, '[Jobs] Scheduled background jobs started');
};

/**
 * Clears active timers during graceful shutdown.
 */
export const stopScheduledJobs = (): void => {
  for (const timer of timers) clearInterval(timer);
  timers.length = 0;
  runningJobs.clear();
  logger.info('[Jobs] Scheduled background jobs stopped');
};
