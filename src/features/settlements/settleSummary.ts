// Google API (Gemini) for settlements: turns the suggested payments into a short, friendly message.
import { askGemini } from '@/services/gemini';
import type { Transfer } from '@/models/types';

/** Builds the text we send to Gemini. Pure function, so it is easy to test. */
export function buildSummaryPrompt(
  groupName: string,
  transfers: Transfer[],
  memberName: (id: string) => string,
): string {
  const lines = transfers
    .map((t) => `- ${memberName(t.from)} pays ${memberName(t.to)} EGP ${t.amount.toFixed(2)}`)
    .join('\n');

  return [
    `You help friends split bills. Group: "${groupName}".`,
    'These are the payments needed so everyone is settled:',
    lines,
    'Write ONE short, friendly message (max 3 sentences) that the group can send on WhatsApp.',
    'Mention every payment with the exact names and amounts above. Do not invent anything. Plain text only.',
  ].join('\n');
}

/** Asks Gemini for the summary. Throws an Error with a clear message if the API fails. */
export async function getSettleSummary(
  groupName: string,
  transfers: Transfer[],
  memberName: (id: string) => string,
): Promise<string> {
  if (transfers.length === 0) return 'Everyone is settled up. Nobody owes anything 🎉';
  return askGemini(buildSummaryPrompt(groupName, transfers, memberName));
}