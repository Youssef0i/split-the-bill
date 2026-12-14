// Turns GPS coordinates into a short, readable place name using the Gemini API.
import { askGemini } from './gemini';
import type { Coords } from './location';

// Remembers names already found, so the same spot does not call the API again.
const cache = new Map<string, string>();

export async function getPlaceName({ latitude, longitude }: Coords): Promise<string> {
  // Round to 3 decimals (about 100 m), so nearby spots share one name.
  const key = `${latitude.toFixed(3)},${longitude.toFixed(3)}`;
  const saved = cache.get(key);
  // Found in the cache -> no API call.
  if (saved) return saved;

  // Ask Gemini for a short answer only.
  const prompt =
    `What place is at latitude ${latitude.toFixed(5)}, longitude ${longitude.toFixed(5)}? ` +
    'Reply with only the area, city and country in English, separated by commas, ' +
    'in at most 6 words. No other text.';

  const answer = await askGemini(prompt);
  // Keep only the first line, without quotes or a trailing dot.
  const name = answer.split('\n')[0].replace(/["'.]/g, '').trim();
  // Save it in the cache for next time.
  cache.set(key, name);
  return name;
}
