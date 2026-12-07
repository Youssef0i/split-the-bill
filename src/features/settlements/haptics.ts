// Device feature (expo-haptics): short vibrations as feedback on payments.
import * as Haptics from 'expo-haptics';

/** Soft "done" vibration, e.g. a payment was saved or deleted. */
export function vibrateSuccess() {
  // Some phones/emulators have no vibration motor: ignore errors so the app never crashes.
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

/** Stronger "something is wrong" vibration, e.g. a validation error. */
export function vibrateError() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
}