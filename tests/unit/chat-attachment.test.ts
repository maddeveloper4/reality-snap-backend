import { sendMessageSchema } from '../../src/modules/chat/chat.validator';

describe('Unit: Chat Attachment Validator', () => {
  it('should validate message with attachment URLs and metadata', () => {
    const input = {
      content: 'Here is the floor plan for the 3BHK unit.',
      attachments: [
        {
          url: 'https://cdn.realitysnap.com/uploads/floorplan-3bhk.pdf',
          fileType: 'application/pdf',
          fileName: 'floorplan-3bhk.pdf',
        },
      ],
    };

    const parsed = sendMessageSchema.parse(input);
    expect(parsed.content).toBe('Here is the floor plan for the 3BHK unit.');
    expect(parsed.attachments).toHaveLength(1);
    expect(parsed.attachments![0].fileName).toBe('floorplan-3bhk.pdf');
  });

  it('should reject invalid attachment URL', () => {
    expect(() =>
      sendMessageSchema.parse({
        content: 'Check this image',
        attachments: [
          {
            url: 'invalid-url-string',
          },
        ],
      })
    ).toThrow();
  });
});
