import { User } from '../modules/user/user.model';
import { logger } from '../config/logger.config';

/**
 * Purges expired one-time passwords (OTPs) from user documents.
 */
export const purgeExpiredOtps = async (): Promise<void> => {
  try {
    const now = new Date();
    const result = await User.updateMany(
      { 'otp.expiresAt': { $lte: now } },
      { $unset: { otp: 1 } }
    );

    if (result.modifiedCount > 0) {
      logger.info(
        { purgedCount: result.modifiedCount },
        '[Jobs] Stale expired OTPs purged from user accounts'
      );
    }
  } catch (error: any) {
    logger.error({ err: error.message }, '[Jobs] Failed to run OTP cleanup job');
  }
};
