import { sendEmail } from '../../src/utils/email.service';
import { logger } from '../../src/config/logger.config';
import { config } from '../../src/config/env.config';
import sgMail from '@sendgrid/mail';

jest.mock('@sendgrid/mail', () => ({
  __esModule: true,
  default: {
    setApiKey: jest.fn(),
    send: jest.fn().mockResolvedValue([{ statusCode: 202 }]),
  },
}));

jest.mock('../../src/config/logger.config', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('../../src/config/env.config', () => ({
  config: {
    email: {
      sendgrid: {
        apiKey: 'SG.placeholder',
        fromEmail: 'noreply@example.com',
        fromName: 'Reality Snap',
      },
    },
  },
}));

describe('Unit: Email Service (sendEmail)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should log email and not crash when SendGrid is unconfigured or in dev mode', async () => {
    config.email.sendgrid.apiKey = 'SG.placeholder';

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
    expect(sgMail.send).not.toHaveBeenCalled();
  });

  it('should call sgMail.send when SendGrid is configured', async () => {
    config.email.sendgrid.apiKey = 'SG.valid_mock_api_key_for_testing';

    await expect(
      sendEmail({
        to: 'buyer@example.com',
        subject: 'Welcome',
        text: 'Hello!',
      })
    ).resolves.toBeUndefined();

    expect(sgMail.send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'buyer@example.com',
        subject: 'Welcome',
      })
    );
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'buyer@example.com', subject: 'Welcome' }),
      expect.stringContaining('Email sent via SendGrid')
    );
  });
});
