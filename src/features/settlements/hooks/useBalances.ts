// VIEWMODEL for the Balances screen: who owes whom, the suggested payments,
// and an AI (Gemini) summary of the payments.
import { useMemo, useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import { selectGroup } from '@/lib/selectGroup';
import { suggestTransfers } from '@/lib/splitCalculator';
import { getSettleSummary } from '../settleSummary';

export function useBalances(groupId: string) {
  const { data, status, error, reload } = useAppContext();

  const view = useMemo(() => {
    const group = selectGroup(data, groupId);
    const transfers = suggestTransfers(group.balances);
    const allSettled = transfers.length === 0;
    return { ...group, transfers, allSettled };
  }, [data, groupId]);

  // Gemini summary state: the text, whether it is loading, and any error message.
  const [summary, setSummary] = useState<string | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const requestSummary = async () => {
    if (!view.group) return;
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      setSummary(await getSettleSummary(view.group.name, view.transfers, view.memberName));
    } catch (e) {
      setSummary(null);
      setSummaryError(e instanceof Error ? e.message : 'Could not get the summary. Try again.');
    } finally {
      setSummaryLoading(false);
    }
  };

  return {
    ...view,
    status,
    error,
    reload,
    summary,
    summaryLoading,
    summaryError,
    requestSummary,
  };
}