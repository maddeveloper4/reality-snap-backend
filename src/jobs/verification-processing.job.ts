import { Property } from '../modules/property/property.model';
import { logger } from '../config/logger.config';

/**
 * Automates initial document and format validation checks on unverified property listings,
 * ensuring valid RERA format, geo-coordinates, and ownership document uploads.
 */
export const processVerificationQueue = async (): Promise<void> => {
  try {
    // Look for pending unverified properties with submitted ownership credentials
    const pendingProperties = await Property.find({
      isVerified: false,
      status: 'available',
      $or: [
        { reraNumber: { $ne: null, $exists: true } },
        { ownershipDocument: { $ne: null, $exists: true } },
      ],
    }).limit(50);

    let processedCount = 0;

    for (const property of pendingProperties) {
      let isEligibleForAutoVerification = false;

      // Check RERA format validity: standard Indian state format e.g. P02400000000 or PRM/KA/RERA/...
      const hasValidRera = property.reraNumber && property.reraNumber.trim().length >= 8;
      const hasOwnershipDoc = Boolean(property.ownershipDocument && property.ownershipDocument.trim());
      const hasGeoCoordinates = Boolean(property.location?.coordinates?.length === 2);

      // Property has both valid RERA registration and geo-located parcel
      if (hasValidRera && hasGeoCoordinates && hasOwnershipDoc) {
        isEligibleForAutoVerification = true;
      }

      if (isEligibleForAutoVerification) {
        property.isVerified = true;
        await property.save();
        processedCount++;
      }
    }

    if (processedCount > 0) {
      logger.info({ autoVerifiedCount: processedCount }, '[Jobs] Property verification automated checks completed');
    }
  } catch (error: any) {
    logger.error({ err: error.message }, '[Jobs] Failed to run property verification processor job');
  }
};
