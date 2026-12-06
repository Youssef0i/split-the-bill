import { describe, expect, test } from '@jest/globals';
import { splitEqually, validateCustomSplit } from '@/lib/splitCalculator';
import { extractTotal } from '@/features/expenses/lib/extractTotal';

describe('Manage Expense (FR-02)', () => {
  test('splitEqually gives the extra piaster to the first members and loses nothing', () => {
    const shares = splitEqually(200, ['a', 'b', 'c']);
    expect(shares.map((s) => s.amount)).toEqual([66.67, 66.67, 66.66]);
    const sum = shares.reduce((acc, s) => acc + s.amount, 0);
    expect(sum).toBeCloseTo(200, 2);
  });

  test('validateCustomSplit accepts a correct split and rejects wrong or negative shares', () => {
    expect(
      validateCustomSplit(200, [
        { memberId: 'a', amount: 120 },
        { memberId: 'b', amount: 80 },
      ]),
    ).toEqual({ valid: true });

    expect(
      validateCustomSplit(200, [
        { memberId: 'a', amount: 120 },
        { memberId: 'b', amount: 50 },
      ]),
    ).toEqual({ valid: false, error: 'Shares add up to 170 but the total is 200' });

    expect(
      validateCustomSplit(200, [
        { memberId: 'a', amount: 250 },
        { memberId: 'b', amount: -50 },
      ]),
    ).toEqual({ valid: false, error: 'Shares cannot be negative' });
  });
});

describe('Scan Receipt', () => {
  test('extractTotal finds the total in English and Arabic receipts', () => {
    expect(
      extractTotal('Cafe X\nLatte 45.00\nCake 60.00\nSubtotal 105.00\nService 12% 12.60\nTOTAL 117.60'),
    ).toBe(117.6);
    expect(extractTotal('Room 1,250.00\nTax 175.00\nالإجمالي 1,425.00')).toBe(1425);
    expect(extractTotal('الاجمالي ١٢٠')).toBe(120);
    expect(extractTotal('Thank you for visiting')).toBeNull();
  });
});
