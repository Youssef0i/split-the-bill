// Unit tests for the payment validation rules (Manage Payment, FR-09).
import { describe, expect, test } from '@jest/globals';
import { validatePayment } from '@/features/settlements/validatePayment';

// A valid payment: Youssef (y) pays Ahmed (a) 100, and Youssef owes 300.
const base = { from: 'y', to: 'a', amount: '100', owed: 300, fromName: 'Youssef' };

describe('validatePayment (Manage Payment, FR-09)', () => {
  test('accepts a payment that is not more than the debt', () => {
    expect(validatePayment(base)).toEqual({ valid: true, value: 100 });
    // Paying the full debt exactly is also allowed.
    expect(validatePayment({ ...base, amount: '300' })).toEqual({ valid: true, value: 300 });
  });

  test('rejects a zero, negative or empty amount', () => {
    for (const amount of ['0', '-50', '', 'abc']) {
      expect(validatePayment({ ...base, amount })).toEqual({
        valid: false,
        error: 'Amount must be greater than zero',
      });
    }
  });

  test('rejects paying more than the debt', () => {
    const result = validatePayment({ ...base, amount: '350' });
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.error).toMatch(/more than the debt/);
  });

  test('rejects paying yourself or a member who owes nothing', () => {
    expect(validatePayment({ ...base, to: 'y' })).toEqual({
      valid: false,
      error: 'Payer and receiver must be different',
    });
    expect(validatePayment({ ...base, owed: 0 })).toEqual({
      valid: false,
      error: "Youssef doesn't owe anything",
    });
  });
});
