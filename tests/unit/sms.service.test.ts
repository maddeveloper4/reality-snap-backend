import { sendSms } from '../../src/utils/sms.service';
import { logger } from '../../src/config/logger.config';

jest.mock('../../src/config/logger.config', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
  },
}));

describe('Unit: SMS Service (sendSms)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should log message and not crash when Twilio is unconfigured or in dev mode', async () => {
    await expect(sendSms('+1234567890', 'Test OTP 123456')).resolves.toBeUndefined();
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({ to: '+1234567890' }),
      expect.stringContaining('[SMS]')
    );
  });
});
