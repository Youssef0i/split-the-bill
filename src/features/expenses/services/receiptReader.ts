// Sends a receipt photo to the Gemini API and returns ALL the text printed on it (OCR).
// It does not look for the total: extractTotal does that later from this text.
// Same model list + retry pattern as src/services/gemini.ts, kept separate on purpose
// because that file is shared and only sends text, not images.

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;

// Models to try in order. If one is busy or over its free limit, try the next.
const MODELS = (process.env.EXPO_PUBLIC_GEMINI_MODEL ?? 'gemini-flash-latest,gemini-flash-lite-latest,gemini-2.5-flash')
  .split(',')
  .map((m: string) => m.trim());

const endpoint = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const PROMPT =
  'Transcribe every line of this receipt exactly as printed, including all numbers. ' +
  'Keep the original line order. Return only the text, with no comments or formatting.';

// Statuses that mean "busy, over the limit, or model not found": worth trying again.
const RETRY_STATUSES = [404, 429, 500, 503];

/** Error whose message is written for the user, so the hook can show it as is. */
export class ReceiptReadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ReceiptReadError';
    // Keeps `instanceof ReceiptReadError` working after the code is compiled.
    Object.setPrototypeOf(this, ReceiptReadError.prototype);
  }
}

export async function readReceiptText(base64: string): Promise<string> {
  if (!API_KEY) {
    throw new ReceiptReadError('Google API key is missing. Check the .env file.');
  }
  if (!base64 || base64.trim() === '') {
    throw new ReceiptReadError('The photo could not be read. Try again.');
  }

  const body = JSON.stringify({
    contents: [
      {
        parts: [
          { inline_data: { mime_type: 'image/jpeg', data: base64 } },
          { text: PROMPT },
        ],
      },
    ],
  });

  let lastStatus = 0;
  let lastError = ''; // body of the last failed response, to tell a bad key from a bad photo
  // Each model gets 2 tries, with a short wait, because the free tier is often busy.
  const attempts = MODELS.flatMap((model: string) => [model, model]);
  for (let i = 0; i < attempts.length; i++) {
    if (i > 0) await wait(1500);

    let response: Response;
    try {
      response = await fetch(endpoint(attempts[i]), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
        body,
      });
    } catch {
      throw new ReceiptReadError('No internet connection. You can type the amount yourself.');
    }

    if (response.ok) {
      const data = await response.json();
      const parts: { text?: string }[] = data?.candidates?.[0]?.content?.parts ?? [];
      // A blank receipt is not an error: return '' and let the user type the amount.
      return parts
        .map((p) => p.text ?? '')
        .join('')
        .trim();
    }

    lastStatus = response.status;
    lastError = await response.text();
    // Anything other than busy/limit/not-found will not get better by retrying: stop.
    if (!RETRY_STATUSES.includes(response.status)) break;
  }

  // Google returns 400 with API_KEY_INVALID for a wrong key, but a 400 can also mean a bad photo.
  if (lastStatus === 403 || lastError.includes('API_KEY_INVALID')) {
    throw new ReceiptReadError('The Gemini API key is not valid. Check the .env file.');
  }
  if (lastStatus === 400) {
    throw new ReceiptReadError('This photo could not be processed. Try a clearer one.');
  }
  throw new ReceiptReadError(`Could not read the receipt (error ${lastStatus}). Try again.`);
}