import { config } from '../config/env.config';
import { logger } from '../config/logger.config';
import { syncAuctionStatuses } from './auction-status.job';
import { expireStaleListings } from './listing-expiry.job';
import { refreshLocationStatistics } from './location-stats.job';
import { processSubscriptionLifecycle } from './subscription-lifecycle.job';

export interface ScheduledJob {
  readonly name: string;
  readonly intervalMs: number;
  readonly run: () => Promise<any>;
}

const MINUTE = 60 * 1000;

export const JOBS: readonly ScheduledJob[] = [
  { name: 'auction-status', intervalMs: 5 * MINUTE, run: syncAuctionStatuses },
  { name: 'listing-expiry', intervalMs: 60 * MINUTE, run: expireStaleListings },
  { name: 'location-stats', intervalMs: 6 * 60 * MINUTE, run: refreshLocationStatistics },
  { name: 'subscription-lifecycle', intervalMs: 30 * MINUTE, run: processSubscriptionLifecycle },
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
