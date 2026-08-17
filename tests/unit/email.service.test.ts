import { sendEmail } from '../../src/utils/email.service';
import { logger } from '../../src/config/logger.config';

jest.mock('../../src/config/logger.config', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
  },
}));

describe('Unit: Email Service (sendEmail)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should log email and not crash when SendGrid is unconfigured or in dev mode', async () => {
    await expect(
      sendEmail({
        to: 'user@example.com',
        subject: 'Test Subject',
        text: 'Test Body',
      })
    ).resolves.toBeUndefined();

    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'user@example.com', subject: 'Test Subject' }),
      expect.stringContaining('[Email]')
    );
  });
});
