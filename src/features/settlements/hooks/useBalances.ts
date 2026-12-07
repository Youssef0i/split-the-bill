// VIEWMODEL for the Balances screen: who owes whom, the suggested payments,
// an AI (Gemini) summary of the payments, reading it aloud (expo-speech) and sharing it.
import { useEffect, useMemo, useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import { selectGroup } from '@/lib/selectGroup';
import { suggestTransfers } from '@/lib/splitCalculator';
import { getSettleSummary } from '../settleSummary';
import { speak, stopSpeaking } from '../speakPayment';
import { buildShareText, shareText } from '../shareSettlement';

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

  // True while the phone is reading the summary out loud.
  const [speaking, setSpeaking] = useState(false);

  // Error message if sharing fails.
  const [shareError, setShareError] = useState<string | null>(null);

  // Stop reading when the user leaves the screen.
  useEffect(() => () => stopSpeaking(), []);

  // NEW: the AI summary was written for one set of payments. When the payments change
  // (a payment is recorded, edited or deleted), the old summary has wrong numbers,
  // so we clear it. Then it can't be read aloud or shared by mistake.
  const transfersKey = view.transfers.map((t) => `${t.from}>${t.to}:${t.amount}`).join('|');
  useEffect(() => {
    stopSpeaking();
    setSpeaking(false);
    setSummary(null);
    setSummaryError(null);
    setShareError(null);
  }, [transfersKey]);

  const requestSummary = async () => {
    if (!view.group) return;
    stopSpeaking(); // don't read an old summary while getting a new one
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

  // First tap reads the summary, second tap stops it.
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

  // Share the AI summary if there is one, otherwise the plain list of payments.
  const onShare = async () => {
    if (!view.group) return;
    setShareError(null);
    if (view.allSettled) {
      setShareError('Everyone is settled, nothing to share.');
      return;
    }
    const message =
      summary ?? buildShareText(view.group.name, view.transfers, view.memberName, view.total);
    const ok = await shareText(message);
    if (!ok) setShareError('Could not share. Try again.');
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
    speaking,
    toggleSpeak,
    shareError,
    onShare,
  };
}