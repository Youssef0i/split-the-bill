// Device feature: reads the phone's current GPS position (expo-location).
// Throws an Error with a user-friendly message when something goes wrong,
// so the screen can show it in its error box.
import * as Location from 'expo-location';
import { Linking } from 'react-native';

// A place on the map: two numbers.
export interface Coords {
  latitude: number;
  longitude: number;
}

/** Opens the place in Google Maps (app or website). */
export async function openInMaps({ latitude, longitude }: Coords): Promise<void> {
  // Google Maps link with the coordinates.
  const url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
  try {
    // Opens the Maps app, or the website if the app is missing.
    await Linking.openURL(url);
  } catch {
    throw new Error('Could not open Maps on this phone.');
  }
}

export async function getCurrentCoords(): Promise<Coords> {
  // 1. Ask the user for permission (only the first time).
  const { status } = await Location.requestForegroundPermissionsAsync();
  // The user said no -> stop with a message.
  if (status !== 'granted') {
    throw new Error('Location permission was denied. Allow it in Settings to use your location.');
  }

  // 2. Make sure location services (GPS) are switched on.
  const enabled = await Location.hasServicesEnabledAsync();
  // GPS is off -> stop with a message.
  if (!enabled) {
    throw new Error('Location is turned off. Turn it on and try again.');
  }

  // 3. Read the position.
  try {
    const position = await Location.getCurrentPositionAsync({
      // Balanced = faster and uses less battery.
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };
  } catch {
    throw new Error('Could not get your location. Please try again.');
  }
}
