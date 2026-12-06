// VIEWMODEL for the Record Payment screen: form state, validation and saving a payment.
// Works in two modes: new payment (from "Mark paid") or edit (when a paymentId is given).
import { useMemo, useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import { selectGroup } from '@/lib/selectGroup';
import { calculateBalances } from '@/lib/splitCalculator';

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
    const value = Number(amount);
    if (!from || !to) return setError('Choose who paid and who received'), false;
    if (from === to) return setError('Payer and receiver must be different'), false;
    if (!value || value <= 0) return setError('Amount must be greater than zero'), false;
    if (owed === 0) return setError(`${view.memberName(from)} doesn't owe anything`), false;
    if (value > owed + 0.001) {
      return setError(`Amount can't be more than the debt (EGP ${owed.toFixed(2)})`), false;
    }

    setError(null);
    setSaving(true);
    try {
      const payment = { groupId, from, to, amount: value, note };
      if (editing) await updateSettlement(editing.id, payment);
      else await addSettlement(payment);
      return true;
    } catch {
      setError('Could not save the payment. Try again.');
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