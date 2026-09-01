import cron from 'node-cron';
import { BackupService } from './backup.service';
import { config } from '../../config/env.config';
import { logger } from '../../config/logger.config';

type ScheduledTask = ReturnType<typeof cron.schedule>;
let backupTask: ScheduledTask | null = null;

export class BackupCron {
  /**
   * Initialize and start automated database backup cron scheduler
   */
  public static start(): void {
    if (config.isTest) {
      return;
    }

    if (!config.backup.enabled) {
      logger.info('[BackupCron] Automated database backups are disabled in configuration.');
      return;
    }

    const cronExpression = config.backup.cron || '0 2 * * 0'; // Default: Sunday 2:00 AM UTC
    logger.info({ cronExpression }, '[BackupCron] 🕒 Initializing database backup cron schedule');

    if (!cron.validate(cronExpression)) {
      logger.error({ cronExpression }, '[BackupCron] ❌ Invalid cron expression. Backup scheduler not started.');
      return;
    }

    backupTask = cron.schedule(
      cronExpression,
      async () => {
        logger.info('[BackupCron] 🔔 Automated database backup cron triggered');
        try {
          const result = await BackupService.runBackup({ triggeredBy: 'cron' });
          logger.info(
            { filename: result.filename, size: result.sizeFormatted, s3Key: result.s3Key },
            '[BackupCron] 🎉 Automated database backup completed successfully'
          );
        } catch (error: any) {
          logger.error({ err: error.message }, '[BackupCron] ❌ Automated database backup failed');
        }
      },
      {
        timezone: 'UTC',
      }
    );
  }

  /**
   * Stop backup cron scheduler during graceful shutdown
   */
  public static stop(): void {
    if (backupTask) {
      backupTask.stop();
      backupTask = null;
      logger.info('[BackupCron] Database backup cron stopped.');
    }
  }
}
