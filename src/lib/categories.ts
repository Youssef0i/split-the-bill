// Expense categories and the emoji shown for each (emoji are used instead of an icon library).
export const CATEGORIES = ['Food', 'Transport', 'Stay', 'Shopping', 'Other'] as const;

export const categoryEmoji: Record<string, string> = {
  Food: '🍕',
  Transport: '🚕',
  Stay: '🏨',
  Shopping: '🛍️',
  Other: '💸',
};

// Soft background + border for each category's icon box (new design).
export const categoryTint: Record<string, string> = {
  Food: 'bg-orange-100 border-orange-200',
  Transport: 'bg-sky-100 border-sky-200',
  Stay: 'bg-violet-100 border-violet-200',
  Shopping: 'bg-pink-100 border-pink-200',
  Other: 'bg-slate-200 border-slate-300',
};

// A friendly emoji for each group card, picked by its position in the list.
export const groupEmojis = ['🏖️', '🍕', '🏠', '🎉', '✈️', '⚽'];
