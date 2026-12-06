// Google API: sends a text prompt to the Gemini API and returns its text answer.
// Shared by every feature that uses Gemini. The key comes from .env (never committed).
const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
// Models to try in order. If one is busy (503) or over its free limit (429), try the next.
const MODELS: string[] = String(
  process.env.EXPO_PUBLIC_GEMINI_MODEL ?? 'gemini-flash-latest,gemini-flash-lite-latest,gemini-2.5-flash',
)
  .split(',')
  .map((m: string) => m.trim());

const endpoint = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function askGemini(prompt: string): Promise<string> {
  if (!API_KEY) {
    throw new Error('Gemini API key is missing. Add EXPO_PUBLIC_GEMINI_API_KEY to the .env file.');
  }

  let lastStatus = 0;
  // Each model gets 2 tries, with a short wait, because the free tier is often busy.
  const attempts = MODELS.flatMap((model: string) => [model, model]);
  for (let i = 0; i < attempts.length; i++) {
    const model = attempts[i];
    if (i > 0) await wait(1500);
    let response: Response;
    try {
      response = await fetch(endpoint(model), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      });
    } catch {
      throw new Error('No internet connection. Check your network and try again.');
    }

    if (response.ok) {
      const data = await response.json();
      const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Google API returned an empty answer.');
      return text.trim();
    }

    lastStatus = response.status;
    // Busy, over the limit, or model not found: try the next model. Anything else: stop.
    if (![404, 429, 500, 503].includes(response.status)) break;
  }

  if (lastStatus === 400 || lastStatus === 403) {
    throw new Error('The Gemini API key is not valid. Check the key in the .env file.');
  }
  throw new Error(`Google API error (${lastStatus}). Please try again later.`);
}
