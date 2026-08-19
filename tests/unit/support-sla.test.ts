import { escalateTicketSchema, createTicketSchema } from '../../src/modules/support/support.validator';

describe('Unit: Support Ticket SLA & Escalation Validator', () => {
  it('should validate valid ticket creation payload', () => {
    const input = {
      name: 'John Doe',
      email: 'john@example.com',
      subject: 'Property dispute issue',
      category: 'property',
      priority: 'urgent',
      message: 'Urgent assistance needed regarding auction deed delivery.',
    };

    const parsed = createTicketSchema.parse(input);
    expect(parsed.priority).toBe('urgent');
    expect(parsed.category).toBe('property');
  });

  it('should validate escalation input schema', () => {
    const input = {
      reason: 'No response received within 24 hours of standard SLA.',
      level: 2,
    };

    const parsed = escalateTicketSchema.parse(input);
    expect(parsed.reason).toBe('No response received within 24 hours of standard SLA.');
    expect(parsed.level).toBe(2);
  });

  it('should reject too short escalation reason', () => {
    expect(() =>
      escalateTicketSchema.parse({
        reason: 'Help',
      })
    ).toThrow();
  });
});
