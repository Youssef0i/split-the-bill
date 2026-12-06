// VIEWMODEL for the Record Payment screen: form state, validation and saving a payment.
// Works in two modes: new payment (from "Mark paid") or edit (when a paymentId is given).
import { useMemo, useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import { selectGroup } from '@/lib/selectGroup';
import { calculateBalances } from '@/lib/splitCalculator';
import { validatePayment } from '../validatePayment';
import { vibrateError, vibrateSuccess } from '../haptics'; // NEW

export const PAYMENT_METHODS = ['Cash', 'InstaPay', 'Vodafone Cash', 'Bank transfer'];

export function useSettleUp(
  groupId: string,
  initial: { from?: string; to?: string; amount?: number; paymentId?: string },
) {
  const { data, addSettlement, updateSettlement } = useAppContext();
  const view = useMemo(() => selectGroup(data, groupId), [data, groupId]);

  // Edit mode: find the payment we are editing (undefined when recording a new one).
  const editing = initial.paymentId
    ? view.settlements.find((s) => s.id === initial.paymentId)
    : undefined;
  const isEdit = Boolean(initial.paymentId);

  // Balances WITHOUT the payment being edited, so its old amount doesn't block the new one.
  const balances = useMemo(() => {
    if (!editing) return view.balances;
    const others = view.settlements.filter((s) => s.id !== editing.id);
    return calculateBalances(view.members.map((m) => m.id), view.expenses, others);
  }, [editing, view]);

  // Start the form with the old payment (edit) or with the suggested values (new).
  const [from, setFrom] = useState(editing?.from ?? initial.from ?? '');
  const [to, setTo] = useState(editing?.to ?? initial.to ?? '');
  const startAmount = editing?.amount ?? initial.amount;
  const [amount, setAmount] = useState(startAmount ? String(startAmount) : '');
  const [note, setNote] = useState(editing?.note ?? PAYMENT_METHODS[0]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // How much "from" still owes (a negative balance means they owe money).
  const owed = from ? Math.max(0, -(balances[from] ?? 0)) : 0;

  /** Returns true when the payment was saved. */
  const save = async () => {
    // The rules live in validatePayment.ts (one place, unit tested).
    const check = validatePayment({ from, to, amount, owed, fromName: view.memberName(from) });
    if (!check.valid) {
      setError(check.error);
      vibrateError(); // NEW: strong buzz on a validation error
      return false;
    }

    setError(null);
    setSaving(true);
    try {
      const payment = { groupId, from, to, amount: check.value, note };
      if (editing) await updateSettlement(editing.id, payment);
      else await addSettlement(payment);
      vibrateSuccess(); // NEW: soft buzz when the payment is saved
      return true;
    } catch {
      setError('Could not save the payment. Try again.');
      vibrateError(); // NEW
      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    group: view.group,
    members: view.members,
    memberName: view.memberName,
    memberIndex: view.memberIndex,
    isEdit,
    paymentMissing: isEdit && !editing, // edit link to a payment that was deleted
    from, setFrom,
    to, setTo,
    amount, setAmount,
    note, setNote,
    owed,
    error,
    saving,
    save,
  };
}