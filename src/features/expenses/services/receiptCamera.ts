import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';

export type PhotoResult =
  | { status: 'ok'; uri: string; base64: string }
  | { status: 'cancelled' }
  | { status: 'denied'; canAskAgain: boolean };

export type PhotoSource = 'camera' | 'library';

// Same options for both sources. quality 0.5 keeps the file small.
const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.5,
  base64: true,
};

/**
 * Gets a receipt photo from the camera or from the photo gallery.
 * The photo is copied out of the temporary cache into a permanent
 * "receipts" folder, so it is still there after the app restarts.
 */
export async function takeReceiptPhoto(source: PhotoSource = 'camera'): Promise<PhotoResult> {
  let result: ImagePicker.ImagePickerResult;

  if (source === 'camera') {
    // The camera always needs permission.
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return { status: 'denied', canAskAgain: permission.canAskAgain };
    }
    result = await ImagePicker.launchCameraAsync(PICKER_OPTIONS);
  } else {
    // No permission request here: on the iOS and Android versions Expo SDK 58 supports,
    // the gallery opens in the system photo picker, which runs outside our app. The user
    // chooses one photo there and only that photo is given to us, so no permission is needed.
    result = await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
  }

  // Closing the camera/gallery without choosing a photo is a normal choice, not an error.
  if (result.canceled || result.assets.length === 0) {
    return { status: 'cancelled' };
  }

  return saveToReceipts(result.assets[0]);
}

/** Copies a picked photo from the cache into <documents>/receipts/ and returns its new uri. */
async function saveToReceipts(asset: ImagePicker.ImagePickerAsset): Promise<PhotoResult> {
  const receiptsDir = new Directory(Paths.document, 'receipts');
  if (!receiptsDir.exists) {
    receiptsDir.create({ intermediates: true });
  }

  const pickedPhoto = new File(asset.uri);
  const savedPhoto = new File(receiptsDir, `receipt-${Date.now()}.jpg`);
  pickedPhoto.copy(savedPhoto);

  // base64 should come back from the picker, but read it from the file if it is missing.
  const base64 = asset.base64 ?? (await savedPhoto.base64());

  return { status: 'ok', uri: savedPhoto.uri, base64 };
}
