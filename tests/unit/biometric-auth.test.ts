import crypto from 'crypto';
import { hashToken } from '../../src/utils';

describe('Unit: Biometric Authentication Security Utility', () => {
  it('should generate consistent SHA-256 hash for raw biometric token', () => {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const hash1 = hashToken(rawToken);
    const hash2 = hashToken(rawToken);

    expect(hash1).toBe(hash2);
    expect(hash1).toHaveLength(64); // SHA-256 hex length
  });

  it('should generate distinct hashes for different biometric tokens', () => {
    const tokenA = crypto.randomBytes(32).toString('hex');
    const tokenB = crypto.randomBytes(32).toString('hex');

    expect(hashToken(tokenA)).not.toEqual(hashToken(tokenB));
  });
});
