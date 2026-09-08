import { AuditLog } from '../modules/admin/audit-log.model';
import { logger } from '../config/logger.config';

/**
 * Prunes system and admin audit log entries older than 180 days
 * to maintain bounded database storage while complying with data retention policies.
 */
export const purgeOldAuditLogs = async (): Promise<void> => {
  try {
    const oneHundredEightyDaysAgo = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);

    const result = await AuditLog.deleteMany({
      createdAt: { $lte: oneHundredEightyDaysAgo },
    });

    if (result.deletedCount > 0) {
      logger.info(
        { deletedCount: result.deletedCount },
        '[Jobs] Expired audit log records purged'
      );
    }
  } catch (error: any) {
    logger.error({ err: error.message }, '[Jobs] Failed to run audit log cleanup job');
  }
};
