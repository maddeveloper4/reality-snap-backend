import {
  addBookingSlotsSchema,
  bookVendorSlotSchema,
  updateVendorSlotStatusSchema,
} from '../../src/modules/vendor/vendor.validator';

describe('Unit: Vendor Consultation Booking Slots Validator', () => {
  it('should validate valid booking slots input', () => {
    const input = {
      slots: [
        { date: '2026-09-01', timeSlot: '10:00 AM - 11:00 AM' },
        { date: '2026-09-01', timeSlot: '02:00 PM - 03:00 PM' },
      ],
    };

    const parsed = addBookingSlotsSchema.parse(input);
    expect(parsed.slots).toHaveLength(2);
    expect(parsed.slots[0].date).toBe('2026-09-01');
  });

  it('should reject invalid date format for slots', () => {
    const invalidInput = {
      slots: [{ date: '01/09/2026', timeSlot: '10:00 AM - 11:00 AM' }],
    };

    expect(() => addBookingSlotsSchema.parse(invalidInput)).toThrow();
  });

  it('should validate consultation slot booking payload', () => {
    const bookingInput = {
      slotId: '650000000000000000000099',
      clientName: 'Alice Green',
      clientPhone: '+919876543210',
      clientEmail: 'alice@example.com',
      userNotes: 'Looking for living room interior design consultation',
    };

    const parsed = bookVendorSlotSchema.parse(bookingInput);
    expect(parsed.clientName).toBe('Alice Green');
    expect(parsed.clientPhone).toBe('+919876543210');
  });

  it('should validate slot status update schema', () => {
    const valid = updateVendorSlotStatusSchema.parse({ status: 'blocked' });
    expect(valid.status).toBe('blocked');

    expect(() => updateVendorSlotStatusSchema.parse({ status: 'invalid_status' })).toThrow();
  });
});
