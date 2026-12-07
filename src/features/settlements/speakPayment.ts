// Device feature (expo-speech): the phone reads payments and the AI summary out loud.
import * as Speech from 'expo-speech';

/** The sentence spoken after a payment is saved. Pure function, so it is easy to test. */
export function paymentSentence(fromName: string, toName: string, amount: number): string {
  const pounds = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return `${fromName} paid ${toName} ${pounds} pounds.`;
}

/**
 * Reads any text aloud in English. Stops anything already being read first,
 * so two messages never talk over each other. onDone runs when it finishes or fails.
 */
export function speak(text: string, onDone?: () => void) {
  Speech.stop();
  Speech.speak(text, {
    language: 'en-US',
    rate: 0.95,
    onDone,
    onStopped: onDone,
    onError: () => onDone?.(),
  });
}

/** Stops reading (for example when the user taps the button again or leaves the screen). */
export function stopSpeaking() {
  Speech.stop();
}