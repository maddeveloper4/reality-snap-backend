import { Project } from '../modules/project/project.model';
import { Builder } from '../modules/builder/builder.model';
import { NotificationService } from '../modules/notification/notification.service';
import { logger } from '../config/logger.config';

/**
 * Scans active real estate projects and automatically flags milestones
 * that have passed their scheduled targetDate without completion as 'delayed'.
 */
export const syncProjectTimelines = async (): Promise<void> => {
  try {
    const now = new Date();
    const projects = await Project.find({
      status: 'under_construction',
      'milestones.status': { $in: ['in_progress', 'pending'] },
    });

    let delayedMilestonesCount = 0;

    for (const project of projects) {
      let modified = false;
      const newlyDelayedTitles: string[] = [];

      for (const milestone of project.milestones) {
        if (
          (milestone.status === 'in_progress' || milestone.status === 'pending') &&
          milestone.targetDate &&
          milestone.targetDate < now
        ) {
          milestone.status = 'delayed';
          newlyDelayedTitles.push(milestone.title);
          modified = true;
          delayedMilestonesCount++;
        }
      }

      if (modified) {
        await project.save();

        // Notify Builder about delayed milestones
        try {
          const builder = await Builder.findById(project.builder).select('owner');
          if (builder?.owner) {
            await NotificationService.createNotification(builder.owner.toString(), {
              title: `Project Milestone Overdue: ${project.name}`,
              message: `The milestone(s) "${newlyDelayedTitles.join(', ')}" have passed their target completion date and are now flagged as delayed. Please update the construction status.`,
              type: 'system',
            });
          }
        } catch {}
      }
    }

    if (delayedMilestonesCount > 0) {
      logger.info({ delayedMilestonesCount }, '[Jobs] Project milestone timeline statuses updated to delayed');
    }
  } catch (error: any) {
    logger.error({ err: error.message }, '[Jobs] Failed to run project timeline sync job');
  }
};
