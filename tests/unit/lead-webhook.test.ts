import { createLeadWebhookSchema } from '../../src/modules/lead/lead.validator';
import crypto from 'crypto';

describe('Unit: Lead Outbound Webhook Validator & HMAC Signing', () => {
  it('should validate valid outbound webhook configuration payload', () => {
    const input = {
      targetUrl: 'https://api.hubspot.com/crm/v3/webhooks/realitysnap',
      events: ['lead.created', 'lead.status_updated'],
      provider: 'hubspot',
      secretKey: 'custom_secure_secret_key_123',
    };

    const parsed = createLeadWebhookSchema.parse(input);
    expect(parsed.targetUrl).toBe('https://api.hubspot.com/crm/v3/webhooks/realitysnap');
    expect(parsed.events).toHaveLength(2);
    expect(parsed.provider).toBe('hubspot');
  });

  it('should reject invalid targetUrl format', () => {
    expect(() =>
      createLeadWebhookSchema.parse({
        targetUrl: 'not-a-valid-url',
        events: ['lead.created'],
      })
    ).toThrow();
  });

  it('should generate valid HMAC-SHA256 signature for webhook payload', () => {
    const secret = 'super_secret_crm_key';
    const payload = {
      event: 'lead.created',
      timestamp: '2026-08-19T12:00:00.000Z',
      data: { leadId: '650000000000000000000010', name: 'John Doe' },
    };

    const signature = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(payload))
      .digest('hex');

    expect(signature).toBeDefined();
    expect(signature.length).toBe(64);
  });
});
