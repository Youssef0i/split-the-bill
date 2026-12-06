// Finds the total amount in the OCR text of a receipt.
// Pure function: no React, no network, so it is easy to unit-test.

// "Subtotal", "Sub total", "Sub-total": these are NOT the final total.
const SUBTOTAL = /sub[\s-]?total/i;

// Words that mark the total line. \b = word edge, so "net" does not match "internet".
// Arabic words have no \b because JavaScript's \b only understands English letters.
const TOTAL_LINE = /grand\s*total|\btotal\b|amount\s+due|\bnet\b|الإجمالي|اجمالي|المجموع|الصافي/i;

// Any number: with thousands commas (1,425.00) or without (117.60), up to 2 decimals.
// An optional "-" in front lets us notice negative numbers and skip them.
const NUMBER = /-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?(?!\d)/g;

// A price that looks like 00.00: exactly 2 decimals.
const PRICE = /(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}(?!\d)/g;

// "1,425.00" -> 1425
const toNumber = (s: string) => Number(s.replace(/,/g, ''));

// Arabic receipts often print Arabic-Indic digits: "١٢٠" -> "120".
// ٠-٩ (Arabic) and ۰-۹ (Persian) become 0-9; ٫ (Arabic decimal) -> "." and ٬ (Arabic thousands) -> ",".
const toWesternDigits = (s: string) =>
  s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.')
    .replace(/٬/g, ',');

export function extractTotal(input: string): number | null {
  const text = toWesternDigits(input);
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  // 1. Read from the bottom up: the real total is usually the last "Total" line.
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    if (SUBTOTAL.test(line) || !TOTAL_LINE.test(line)) continue;

    // Take the LAST positive number on the line ("Total 3 items 117.60" -> 117.60).
    const numbers = (line.match(NUMBER) ?? []).map(toNumber).filter((n) => n > 0);
    if (numbers.length > 0) return numbers[numbers.length - 1];
  }

  // 2. No total line: fall back to the largest price anywhere in the text.
  const prices = (text.match(PRICE) ?? []).map(toNumber).filter((n) => n > 0);
  return prices.length > 0 ? Math.max(...prices) : null;
}
