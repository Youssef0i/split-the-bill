// VIEWMODEL for the Payment History screen.
import { useMemo, useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import { selectGroup } from '@/lib/selectGroup';
import { vibrateError, vibrateSuccess } from '../haptics'; // NEW

export function usePaymentHistory(groupId: string) {
  const { data, status, error, reload, deleteSettlement } = useAppContext();

  // Which payment is waiting for the second tap to confirm delete (null = none).
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const view = useMemo(() => {
    const group = selectGroup(data, groupId);
    // Newest payment first.
    const payments = [...group.settlements].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
    return { ...group, payments, totalPaid };
  }, [data, groupId]);

  // First tap: ask to confirm. Second tap on the same payment: delete it.
  const onDeletePress = async (paymentId: string) => {
    if (confirmingId !== paymentId) {
      setDeleteError(null);
      setConfirmingId(paymentId);
      return;
    }
    try {
      await deleteSettlement(paymentId);
      vibrateSuccess(); // NEW: soft buzz when the payment is deleted
    } catch {
      setDeleteError('Could not delete the payment. Try again.');
      vibrateError(); // NEW
    } finally {
      // NEW: close the pop-up either way, so an error message is not hidden behind it.
      setConfirmingId(null);
    }
  };

  const cancelDelete = () => setConfirmingId(null);

  return { ...view, status, error, reload, confirmingId, deleteError, onDeletePress, cancelDelete };
}