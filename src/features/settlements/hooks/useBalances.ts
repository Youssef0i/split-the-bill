// VIEWMODEL for the Balances screen: who owes whom, the suggested payments,
// an AI (Gemini) summary of the payments, and reading it aloud (expo-speech).
import { useEffect, useMemo, useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import { selectGroup } from '@/lib/selectGroup';
import { suggestTransfers } from '@/lib/splitCalculator';
import { getSettleSummary } from '../settleSummary';
import { speak, stopSpeaking } from '../speakPayment'; // NEW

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

  // NEW: true while the phone is reading the summary out loud.
  const [speaking, setSpeaking] = useState(false);

  // NEW: stop reading when the user leaves the screen.
  useEffect(() => () => stopSpeaking(), []);

  const requestSummary = async () => {
    if (!view.group) return;
    stopSpeaking(); // NEW: don't read an old summary while getting a new one
    setSpeaking(false);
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

  // NEW: first tap reads the summary, second tap stops it.
  const toggleSpeak = () => {
    if (!summary) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speak(summary, () => setSpeaking(false));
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
    speaking, // NEW
    toggleSpeak, // NEW
  };
}