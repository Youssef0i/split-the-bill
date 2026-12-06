// Payment validation rules (FR-09). A pure function: no screen, no storage, so it is easy to unit test.

export interface PaymentInput {
  from: string; // id of who paid back
  to: string; // id of who received
  amount: string; // what the user typed
  owed: number; // how much "from" currently owes
  fromName: string; // used in the error message
}

export type PaymentCheck = { valid: true; value: number } | { valid: false; error: string };

export function validatePayment({ from, to, amount, owed, fromName }: PaymentInput): PaymentCheck {
  const value = Number(amount);
  if (!from || !to) return { valid: false, error: 'Choose who paid and who received' };
  if (from === to) return { valid: false, error: 'Payer and receiver must be different' };
  if (!value || value <= 0) return { valid: false, error: 'Amount must be greater than zero' };
  if (owed === 0) return { valid: false, error: `${fromName} doesn't owe anything` };
  if (value > owed + 0.001) {
    return { valid: false, error: `Amount can't be more than the debt (EGP ${owed.toFixed(2)})` };
  }
  return { valid: true, value };
}