import { updateNotificationPreferencesSchema } from '../../src/modules/notification/notification.validator';

describe('Unit: Notification Preferences Validator', () => {
  it('should validate valid notification preferences update payload', () => {
    const input = {
      channels: {
        push: true,
        email: false,
        sms: true,
        whatsapp: true,
      },
      categories: {
        leads: true,
        propertyAlerts: false,
        auctionUpdates: true,
        marketing: false,
      },
      frequency: 'daily',
    };

    const parsed = updateNotificationPreferencesSchema.parse(input);
    expect(parsed.channels?.whatsapp).toBe(true);
    expect(parsed.categories?.propertyAlerts).toBe(false);
    expect(parsed.frequency).toBe('daily');
  });

  it('should reject invalid digest frequency value', () => {
    expect(() =>
      updateNotificationPreferencesSchema.parse({
        frequency: 'every_minute',
      })
    ).toThrow();
  });
});
