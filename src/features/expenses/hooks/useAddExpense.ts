// VIEWMODEL for the Add / Edit Expense screen: form state, validation and saving.
// With an expenseId the form starts filled in and saving updates that expense.
import { useMemo, useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import { SplitType } from '@/models/types';
import { splitEqually, validateCustomSplit } from '@/lib/splitCalculator';
import { takeReceiptPhoto } from '../services/receiptCamera';
import { readReceiptText, ReceiptReadError } from '../services/receiptReader';
import { extractTotal } from '../lib/extractTotal';

export { CATEGORIES } from '@/lib/categories';

// Digits, optionally a dot and 1-2 decimals: "150" or "150.50". Rejects "abc", "1e5", "-5", "1.234".
// Used for the total and for every custom share.
const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;

export function useAddExpense(groupId: string, expenseId?: string) {
  const { data, addExpense, updateExpense } = useAppContext();
  const group = data.groups.find((g) => g.id === groupId);
  const members = group?.members ?? [];
  const existing = expenseId ? data.expenses.find((e) => e.id === expenseId) : undefined;
  const isEdit = Boolean(existing);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [amount, setAmount] = useState(existing ? String(existing.amount) : '');
  const [paidBy, setPaidBy] = useState(existing?.paidBy ?? members[0]?.id ?? '');
  const [category, setCategory] = useState<string>(existing?.category ?? 'Food');
  const [splitType, setSplitType] = useState<SplitType>(existing?.splitType ?? 'equal');
  const [selected, setSelected] = useState<string[]>(
    existing ? existing.shares.map((s) => s.memberId) : members.map((m) => m.id),
  );
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>(
    existing && existing.splitType === 'custom'
      ? Object.fromEntries(existing.shares.map((s) => [s.memberId, String(s.amount)]))
      : {},
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Receipt scanning. receiptUri starts from the saved expense so edit mode shows the old photo.
  const [receiptUri, setReceiptUri] = useState<string | undefined>(existing?.receiptUri);
  const [scanning, setScanning] = useState(false);
  const [notice, setNotice] = useState<string | null>(null); // info message, not an error
  const [cameraBlocked, setCameraBlocked] = useState(false); // denied with "don't ask again"

  const total = Number(amount) || 0;

  // When the user edits any field, the old error no longer applies, so hide it.
  // The receipt notice is left alone. The screen gets these wrapped setters; inside
  // the hook (e.g. scanReceipt) the raw setters are still used.
  const clearingError =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      setError(null);
      set(value);
    };
  const editTitle = clearingError(setTitle);
  const editAmount = clearingError(setAmount);
  const editPaidBy = clearingError(setPaidBy);
  const editCategory = clearingError(setCategory);
  const editSplitType = clearingError(setSplitType);

  const toggleMember = (id: string) => {
    setError(null);
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const setCustomAmount = (id: string, value: string) => {
    setError(null);
    setCustomAmounts((prev) => ({ ...prev, [id]: value }));
  };

  // Preview of each member's share, shown under the checkboxes.
  const preview = useMemo(() => {
    if (splitType === 'equal') {
      if (total <= 0 || selected.length === 0) return {};
      const shares = splitEqually(total, selected);
      return Object.fromEntries(shares.map((s) => [s.memberId, s.amount]));
    }
    return Object.fromEntries(selected.map((id) => [id, Number(customAmounts[id]) || 0]));
  }, [splitType, total, selected, customAmounts]);

  /** Gets a receipt photo (camera or gallery), reads its text with Gemini and fills in the amount. */
  const scanReceipt = async (source: 'camera' | 'library' = 'camera') => {
    setError(null);
    setNotice(null);
    setScanning(true);
    try {
      const photo = await takeReceiptPhoto(source);
      if (photo.status === 'cancelled') return; // closing the camera/gallery is not an error
      if (photo.status === 'denied') {
        setCameraBlocked(!photo.canAskAgain);
        setError(
          source === 'camera'
            ? 'Camera permission is needed to scan a receipt.'
            : 'Photo library permission is needed to choose a receipt.',
        );
        return;
      }

      // Keep the photo first, so it is attached even if reading the text fails.
      setReceiptUri(photo.uri);
      const text = await readReceiptText(photo.base64);
      const found = extractTotal(text);

      if (found === null) {
        setNotice('No total found on the receipt. Please type the amount.');
      } else {
        setAmount(String(found));
        setNotice(`EGP ${found} was read from the receipt. Check it before saving.`);
      }
    } catch (e) {
      setError(
        e instanceof ReceiptReadError ? e.message : 'Something went wrong while scanning. Try again.',
      );
    } finally {
      setScanning(false);
    }
  };

  const removeReceipt = () => setReceiptUri(undefined);

  /** Returns true when saved, false when validation failed. */
  const save = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) return setError('Enter a title'), false;
    if (cleanTitle.length > 40) return setError('Title must be 40 characters or less'), false;
    if (!AMOUNT_PATTERN.test(amount.trim()))
      return setError('Enter a valid amount, for example 150 or 150.50'), false;
    if (total <= 0) return setError('Amount must be greater than zero'), false;
    if (total > 1_000_000) return setError('Amount is too large'), false;
    if (!paidBy) return setError('Choose who paid'), false;
    if (selected.length === 0) return setError('Choose at least one member'), false;

    const shares =
      splitType === 'equal'
        ? splitEqually(total, selected)
        : selected.map((id) => ({ memberId: id, amount: Number(customAmounts[id]) || 0 }));

    if (splitType === 'custom') {
      // Every ticked member needs a share above 0, written like the total (max 2 decimals).
      for (const id of selected) {
        const share = (customAmounts[id] ?? '').trim();
        const name = members.find((m) => m.id === id)?.name ?? 'this member';
        // Empty or 0 (also "0.00"): the user probably forgot this member.
        if (share === '' || (AMOUNT_PATTERN.test(share) && Number(share) === 0)) {
          return setError(`Enter a share for ${name}, or untick them`), false;
        }
        if (!AMOUNT_PATTERN.test(share)) {
          return setError(`Enter a valid share for ${name} (positive, max 2 decimals)`), false;
        }
      }

      const check = validateCustomSplit(total, shares);
      if (!check.valid) return setError(check.error ?? 'Invalid split'), false;
    }

    setError(null);
    setSaving(true);
    try {
      const fields = {
        groupId,
        title: cleanTitle,
        amount: total,
        paidBy,
        splitType,
        shares,
        category,
        receiptUri,
      };
      if (existing) await updateExpense(existing.id, fields);
      else await addExpense(fields);
      return true;
    } catch {
      setError('Could not save the expense. Try again.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    group,
    members,
    isEdit,
    title, setTitle: editTitle,
    amount, setAmount: editAmount,
    paidBy, setPaidBy: editPaidBy,
    category, setCategory: editCategory,
    splitType, setSplitType: editSplitType,
    selected, toggleMember,
    customAmounts, setCustomAmount,
    preview,
    error,
    saving,
    receiptUri, removeReceipt,
    scanning, scanReceipt,
    notice,
    cameraBlocked,
    save,
  };
}
