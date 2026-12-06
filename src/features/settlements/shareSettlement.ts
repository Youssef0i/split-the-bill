// Share the settle-up plan to WhatsApp (or any app) with React Native's built-in Share menu.
import { Share } from 'react-native';
import type { Transfer } from '@/models/types';
import { formatMoney } from '@/theme/tokens';

/** The plain text we share when there is no AI summary. Pure function, so it is easy to test. */
export function buildShareText(
  groupName: string,
  transfers: Transfer[],
  memberName: (id: string) => string,
  total: number,
): string {
  const title = `Split the Bill – ${groupName} 🧾`;
  if (transfers.length === 0) return `${title}\nEveryone is settled up 🎉`;
  const lines = transfers.map(
    (t) => `${memberName(t.from)} → ${memberName(t.to)}: ${formatMoney(t.amount)}`,
  );
  return [title, ...lines, `Total spent: ${formatMoney(total)}`].join('\n');
}

/** Opens the phone's share menu. Returns false if sharing failed. */
export async function shareText(message: string): Promise<boolean> {
  try {
    await Share.share({ message });
    return true;
  } catch {
    return false;
  }
}