import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';

export type PhotoResult =
  | { status: 'ok'; uri: string; base64: string }
  | { status: 'cancelled' }
  | { status: 'denied'; canAskAgain: boolean };

/**
 * Opens the camera so the user can photograph a receipt.
 * The photo is copied out of the temporary cache into a permanent
 * "receipts" folder, so it is still there after the app restarts.
 */
export async function takeReceiptPhoto(): Promise<PhotoResult> {
  // 1. Ask for camera permission.
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    return { status: 'denied', canAskAgain: permission.canAskAgain };
  }

  // 2. Open the camera. quality 0.5 keeps the file small.
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.5,
    base64: true,
  });

  // 3. Closing the camera without taking a photo is a normal choice, not an error.
  if (result.canceled || result.assets.length === 0) {
    return { status: 'cancelled' };
  }

  const asset = result.assets[0];

  // 4. Copy the photo from the cache into <documents>/receipts/.
  const receiptsDir = new Directory(Paths.document, 'receipts');
  if (!receiptsDir.exists) {
    receiptsDir.create({ intermediates: true });
  }

  const cachedPhoto = new File(asset.uri);
  const savedPhoto = new File(receiptsDir, `receipt-${Date.now()}.jpg`);
  cachedPhoto.copy(savedPhoto);

  // base64 should come back from the picker, but read it from the file if it is missing.
  const base64 = asset.base64 ?? (await savedPhoto.base64());

  return { status: 'ok', uri: savedPhoto.uri, base64 };
}
