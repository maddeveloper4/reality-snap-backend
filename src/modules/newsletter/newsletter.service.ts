import { NewsletterSubscription } from './newsletter.model';
import { SubscribeNewsletterInput, UnsubscribeNewsletterInput, NewsletterQueryInput } from './newsletter.validator';
import { AppError, sendEmail, getNewsletterWelcomeEmail } from '../../utils';

export class NewsletterService {
  static async subscribe(data: SubscribeNewsletterInput) {
    const email = data.email.toLowerCase();
    let subscription = await NewsletterSubscription.findOne({ email });

    if (subscription) {
      subscription.status = 'subscribed';
      subscription.subscribedAt = new Date();
      subscription.unsubscribedAt = undefined;
      if (data.preferences && data.preferences.length > 0) {
        subscription.preferences = Array.from(new Set([...subscription.preferences, ...data.preferences]));
      }
      await subscription.save();
    } else {
      subscription = await NewsletterSubscription.create({
        email,
        status: 'subscribed',
        preferences: data.preferences || ['magazine', 'market_updates'],
        subscribedAt: new Date(),
      });
    }

    // Send newsletter welcome confirmation email
    const emailData = getNewsletterWelcomeEmail({
      subscriberEmail: email,
      preferences: subscription.preferences,
    });
    sendEmail({
      to: email,
      subject: emailData.subject,
      text: emailData.text,
      html: emailData.html,
    }).catch(() => {});

    return subscription;
  }


  static async unsubscribe(data: UnsubscribeNewsletterInput) {
    const email = data.email.toLowerCase().trim();
    const subscription = await NewsletterSubscription.findOne({ email });

    if (!subscription) {
      throw new AppError('Subscription not found for this email address', 404);
    }

    if (subscription.status === 'unsubscribed') {
      return subscription;
    }

    subscription.status = 'unsubscribed';
    subscription.unsubscribedAt = new Date();
    await subscription.save();

    return subscription;
  }


  static async getSubscribers(query: NewsletterQueryInput) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};
    if (query.status) filter.status = query.status;

    const [subscribers, total] = await Promise.all([
      NewsletterSubscription.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      NewsletterSubscription.countDocuments(filter),
    ]);

    return {
      subscribers,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
