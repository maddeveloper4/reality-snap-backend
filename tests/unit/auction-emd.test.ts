import { lockEmdSchema, settleEscrowSchema } from '../../src/modules/auction/auction.validator';

describe('Unit: Auction EMD Escrow & Settlement Validator', () => {
  it('should validate valid EMD escrow lock payload', () => {
    const input = {
      depositAmount: 500000,
      depositTransactionId: 'TXN_EMD_987654',
    };

    const parsed = lockEmdSchema.parse(input);
    expect(parsed.depositAmount).toBe(500000);
    expect(parsed.depositTransactionId).toBe('TXN_EMD_987654');
  });

  it('should reject non-positive deposit amount', () => {
    expect(() => lockEmdSchema.parse({ depositAmount: -100 })).toThrow();
    expect(() => lockEmdSchema.parse({ depositAmount: 0 })).toThrow();
  });

  it('should validate escrow settlement decisions', () => {
    expect(settleEscrowSchema.parse({ decision: 'refund' }).decision).toBe('refund');
    expect(settleEscrowSchema.parse({ decision: 'release' }).decision).toBe('release');
    expect(settleEscrowSchema.parse({ decision: 'forfeit' }).decision).toBe('forfeit');

    expect(() => settleEscrowSchema.parse({ decision: 'unknown_action' })).toThrow();
  });
});
