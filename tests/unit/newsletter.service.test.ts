import { NewsletterService } from '../../src/modules/newsletter/newsletter.service';
import { NewsletterSubscription } from '../../src/modules/newsletter/newsletter.model';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/newsletter/newsletter.model');

describe('Unit: Newsletter Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('subscribe', () => {
    it('should create new subscription if email does not exist', async () => {
      (NewsletterSubscription.findOne as jest.Mock).mockResolvedValueOnce(null);

      const mockCreated = {
        email: 'news@example.com',
        status: 'subscribed',
        preferences: ['magazine', 'market_updates'],
        subscribedAt: new Date(),
      };
      (NewsletterSubscription.create as jest.Mock).mockResolvedValueOnce(mockCreated);

      const result = await NewsletterService.subscribe({
        email: 'NEWS@example.com',
        preferences: ['magazine', 'market_updates'],
      });

      expect(NewsletterSubscription.findOne).toHaveBeenCalledWith({ email: 'news@example.com' });
      expect(NewsletterSubscription.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'news@example.com',
          status: 'subscribed',
        })
      );
      expect(result).toEqual(mockCreated);
    });

    it('should update existing inactive subscription and merge preferences', async () => {
      const existingDoc = {
        email: 'existing@example.com',
        status: 'unsubscribed',
        preferences: ['magazine'],
        subscribedAt: new Date(Date.now() - 100000),
        unsubscribedAt: new Date(),
        save: jest.fn().mockResolvedValue(true),
      };

      (NewsletterSubscription.findOne as jest.Mock).mockResolvedValueOnce(existingDoc);

      const result = await NewsletterService.subscribe({
        email: 'existing@example.com',
        preferences: ['market_updates', 'property_alerts'],
      });

      expect(existingDoc.status).toBe('subscribed');
      expect(existingDoc.unsubscribedAt).toBeUndefined();
      expect(existingDoc.preferences).toContain('magazine');
      expect(existingDoc.preferences).toContain('market_updates');
      expect(existingDoc.save).toHaveBeenCalled();
      expect(result).toBe(existingDoc);
    });
  });

  describe('unsubscribe', () => {
    it('should throw 404 AppError if subscription not found', async () => {
      (NewsletterSubscription.findOne as jest.Mock).mockResolvedValueOnce(null);

      await expect(
        NewsletterService.unsubscribe({ email: 'unknown@example.com' })
      ).rejects.toThrow(AppError);
    });

    it('should mark active subscription as unsubscribed', async () => {
      const activeDoc = {
        email: 'active@example.com',
        status: 'subscribed',
        save: jest.fn().mockResolvedValue(true),
      };
      (NewsletterSubscription.findOne as jest.Mock).mockResolvedValueOnce(activeDoc);

      const result = await NewsletterService.unsubscribe({ email: 'active@example.com' });

      expect(result.status).toBe('unsubscribed');
      expect(activeDoc.save).toHaveBeenCalled();
    });

    it('should return immediately if already unsubscribed', async () => {
      const unsubscribedDoc = {
        email: 'already@example.com',
        status: 'unsubscribed',
        save: jest.fn(),
      };
      (NewsletterSubscription.findOne as jest.Mock).mockResolvedValueOnce(unsubscribedDoc);

      const result = await NewsletterService.unsubscribe({ email: 'already@example.com' });

      expect(result.status).toBe('unsubscribed');
      expect(unsubscribedDoc.save).not.toHaveBeenCalled();
    });
  });

  describe('getSubscribers', () => {
    it('should return paginated subscribers with metadata', async () => {
      const mockList = [
        { email: 'sub1@example.com', status: 'subscribed' },
        { email: 'sub2@example.com', status: 'subscribed' },
      ];

      const mockQueryChain = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(mockList),
      };

      (NewsletterSubscription.find as jest.Mock).mockReturnValue(mockQueryChain);
      (NewsletterSubscription.countDocuments as jest.Mock).mockResolvedValue(25);

      const result = await NewsletterService.getSubscribers({ page: 2, limit: 10, status: 'subscribed' });

      expect(NewsletterSubscription.find).toHaveBeenCalledWith({ status: 'subscribed' });
      expect(mockQueryChain.skip).toHaveBeenCalledWith(10);
      expect(mockQueryChain.limit).toHaveBeenCalledWith(10);
      expect(result.subscribers).toEqual(mockList);
      expect(result.meta.total).toBe(25);
      expect(result.meta.page).toBe(2);
      expect(result.meta.totalPages).toBe(3);
    });
  });
});
