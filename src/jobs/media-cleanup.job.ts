import { Upload } from '../modules/upload/upload.model';
import { Property } from '../modules/property/property.model';
import { Project } from '../modules/project/project.model';
import { User } from '../modules/user/user.model';
import { UploadService } from '../modules/upload/upload.service';
import { logger } from '../config/logger.config';

/**
 * Scans temporary or orphaned media uploads created more than 48 hours ago
 * that were never attached to any property, project, or user profile, and removes them.
 */
export const purgeOrphanedMedia = async (): Promise<void> => {
  try {
    const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);

    const staleUploads = await Upload.find({
      createdAt: { $lte: fortyEightHoursAgo },
    })
      .limit(50)
      .lean();

    let purgedCount = 0;

    for (const upload of staleUploads) {
      const url = upload.url;
      const key = upload.key;

      // Check if attached to any entity
      const [isPropertyMedia, isProjectMedia, isUserAvatar] = await Promise.all([
        Property.exists({
          $or: [
            { 'media.url': url },
            { ownershipDocument: url },
            { virtualTourUrl: url },
          ],
        }),
        Project.exists({
          $or: [
            { 'floorPlans.floorPlanImage': url },
            { 'milestones.mediaUrl': url },
          ],
        }),
        User.exists({ avatar: url }),
      ]);

      if (!isPropertyMedia && !isProjectMedia && !isUserAvatar) {
        try {
          await UploadService.deleteFile(key, { role: 'admin' });
          await Upload.deleteOne({ _id: upload._id });
          purgedCount++;
        } catch (err: any) {
          logger.warn({ err: err.message, key }, '[Jobs] Failed to delete orphaned media file');
        }
      }
    }

    if (purgedCount > 0) {
      logger.info({ purgedCount }, '[Jobs] Orphaned media uploads successfully pruned');
    }
  } catch (error: any) {
    logger.error({ err: error.message }, '[Jobs] Failed to run media cleanup job');
  }
};
