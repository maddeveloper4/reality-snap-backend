import {
  createQuestionSchema,
  updateQuestionSchema,
  questionQuerySchema,
  createAnswerSchema,
  pinQuestionSchema,
  updateQAStatusSchema,
  reportQASchema,
} from '../../src/modules/qa/qa.validator';
import {
  getNewQuestionReceivedEmail,
  getQuestionAnsweredEmail,
} from '../../src/utils/email-templates/engagement.templates';

describe('Unit: Q&A (Questions & Answers) Module', () => {
  describe('Zod Validation Schemas', () => {
    const validTargetId = '650000000000000000000003';
    const validProjectId = '650000000000000000000004';

    it('should validate valid question creation input for builder', () => {
      const input = {
        targetType: 'builder',
        targetId: validTargetId,
        title: 'When is possession expected for Tower C?',
        content: 'Can you provide official clarity on the expected delivery milestone for Tower C in Phase 2?',
        category: 'possession_timeline',
        project: validProjectId,
        isPrivate: false,
        tags: ['possession', 'tower-c'],
      };

      const parsed = createQuestionSchema.parse(input);
      expect(parsed.targetType).toBe('builder');
      expect(parsed.targetId).toBe(validTargetId);
      expect(parsed.title).toBe(input.title);
      expect(parsed.category).toBe('possession_timeline');
      expect(parsed.tags).toContain('possession');
    });

    it('should validate valid question creation input for agent', () => {
      const input = {
        targetType: 'agent',
        targetId: validTargetId,
        title: 'What are the stamp duty rates in Whitefield?',
        content: 'I need information on stamp duty and government registration fees for resale flats.',
        category: 'legal_and_documentation',
      };

      const parsed = createQuestionSchema.parse(input);
      expect(parsed.targetType).toBe('agent');
      expect(parsed.category).toBe('legal_and_documentation');
      expect(parsed.isPrivate).toBe(false);
    });

    it('should validate valid question creation input for property and vendor', () => {
      const propertyInput = {
        targetType: 'property',
        targetId: validTargetId,
        title: 'Is this apartment available for immediate possession?',
        content: 'I want to check the current occupancy and possession status.',
      };
      const vendorInput = {
        targetType: 'vendor',
        targetId: validTargetId,
        title: 'Do you offer modular kitchen interior design services?',
        content: 'Looking for turnkey interior consultation in Bangalore.',
      };

      expect(createQuestionSchema.parse(propertyInput).targetType).toBe('property');
      expect(createQuestionSchema.parse(vendorInput).targetType).toBe('vendor');
    });

    it('should reject invalid targetType', () => {
      const invalid = {
        targetType: 'invalid_type',
        targetId: validTargetId,
        title: 'Valid title here',
        content: 'Valid content that has more than 10 characters',
      };

      expect(() => createQuestionSchema.parse(invalid)).toThrow();
    });

    it('should reject title that is too short', () => {
      const invalid = {
        targetType: 'builder',
        targetId: validTargetId,
        title: 'Hi', // < 5 chars
        content: 'Valid content that has more than 10 characters',
      };

      expect(() => createQuestionSchema.parse(invalid)).toThrow();
    });

    it('should validate question query filters and sort options', () => {
      const query = {
        targetType: 'builder',
        targetId: validTargetId,
        category: 'construction_quality',
        status: 'answered',
        isPinned: 'true',
        sortBy: 'helpful',
        page: '2',
        limit: '15',
      };

      const parsed = questionQuerySchema.parse(query);
      expect(parsed.targetType).toBe('builder');
      expect(parsed.isPinned).toBe(true);
      expect(parsed.sortBy).toBe('helpful');
      expect(parsed.page).toBe(2);
      expect(parsed.limit).toBe(15);
    });

    it('should validate answer creation schema', () => {
      const input = {
        content: 'Possession for Tower C is scheduled for December 2026. The 18th floor slab has been cast.',
      };

      const parsed = createAnswerSchema.parse(input);
      expect(parsed.content).toBe(input.content);
    });

    it('should reject answer content that is too short', () => {
      expect(() => createAnswerSchema.parse({ content: 'No' })).toThrow();
    });

    it('should validate pin and status update schemas', () => {
      const pin = pinQuestionSchema.parse({ isPinned: true });
      expect(pin.isPinned).toBe(true);

      const status = updateQAStatusSchema.parse({ status: 'closed' });
      expect(status.status).toBe('closed');

      const report = reportQASchema.parse({ reason: 'Spam query' });
      expect(report.reason).toBe('Spam query');
    });
  });

  describe('Branded Email Templates for Q&A', () => {
    it('should generate new question received email for builder with correct subject and links', () => {
      const email = getNewQuestionReceivedEmail({
        recipientName: 'Prestige Group Team',
        askerName: 'Aarav Mehta',
        targetType: 'builder',
        targetName: 'Prestige Group',
        questionTitle: 'What are the maintenance charges for 3BHK?',
        questionContent: 'Could you clarify the per-sqft monthly deposit?',
        questionId: '650000000000000000000050',
      });

      expect(email.subject).toContain('New Question from Aarav Mehta for "Prestige Group"');
      expect(email.html).toContain('Prestige Group Team');
      expect(email.html).toContain('Aarav Mehta');
      expect(email.html).toContain('What are the maintenance charges for 3BHK?');
      expect(email.html).toContain('650000000000000000000050');
      expect(email.text).toContain('Aarav Mehta');
    });

    it('should generate question answered email with official badge notation', () => {
      const email = getQuestionAnsweredEmail({
        recipientName: 'Aarav Mehta',
        responderName: 'Prestige Group Official',
        targetName: 'Prestige Group',
        isOfficial: true,
        questionTitle: 'What are the maintenance charges for 3BHK?',
        answerContent: 'Maintenance charges are fixed at ₹3.50 per sqft/month.',
        questionId: '650000000000000000000050',
      });

      expect(email.subject).toContain('Official Answer Received');
      expect(email.html).toContain('Official Developer/Agent Answer');
      expect(email.html).toContain('Prestige Group Official');
      expect(email.html).toContain('₹3.50 per sqft/month');
      expect(email.text).toContain('Prestige Group Official');
    });

    it('should generate question answered email with community badge notation when not official', () => {
      const email = getQuestionAnsweredEmail({
        recipientName: 'Aarav Mehta',
        responderName: 'Rohan Sharma',
        targetName: 'Prestige Group',
        isOfficial: false,
        questionTitle: 'What are the maintenance charges for 3BHK?',
        answerContent: 'In my experience living in Phase 1, it is around ₹3.50.',
      });

      expect(email.subject).toContain('New Answer Received');
      expect(email.html).toContain('Community Response');
      expect(email.html).toContain('Rohan Sharma');
    });
  });
});
