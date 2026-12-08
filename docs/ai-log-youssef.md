# AI Engineering Log – Youssef Ghazy (236220) – Expenses (Claude Code)

Tool: Claude Code (VS Code extension). The prompts were copied exactly from my Claude Code history (Cairo time); steps 13 and 14 were not found in the history and are described. Note: most prompts were drafted with Claude (chat) and reviewed by me before sending. Two pieces of code came from the chat directly: the corrected receiptReader.ts and the package.json merge-conflict fix.

| # | Step | AI output | My changes / decisions | How I checked it | Why AI |
|---|---|---|---|---|---|
| 1 | Add receiptUri to the Expense model | Added receiptUri?: string to Expense in src/models/types.ts. | None. | git status showed only types.ts changed; npx tsc --noEmit passed. | One-line change; I wanted the exact place and comment. |
| 2 | Receipt camera service | Installed expo-image-picker and expo-file-system, added the plugin to app.json, created receiptCamera.ts (permission, camera, copy to a receipts folder). | I asked for the photo to be copied out of the cache so it survives a restart. Later extended for the gallery (step 8). | Took a receipt photo on my iPhone; closed and reopened the app and the photo was still shown; denied camera permission and saw the message. | New Expo SDK 58 file-system API. |
| 3 | Gemini receipt reader service | Created receiptReader.ts: sends the photo as inline_data, tries several models with retries, ReceiptReadError with user messages. | I chose Gemini instead of Cloud Vision (free key, no bank card, same as the team). A bad photo returned 400 and the app wrongly said the key was invalid; I added reading the error body (lastError) and the check was changed to separate API_KEY_INVALID from a bad photo. | English and Arabic receipts read correctly; wrong key shows the key message; Airplane Mode shows the no-internet message. | REST call with an image and a retry loop. |
| 4 | extractTotal | Created the pure function extractTotal.ts (Total / الإجمالي / المجموع, fallback to the largest price). | My idea: support Arabic-Indic digits (١٢٠), added in step 7. | Ran 4 example cases; real FULL95 receipt (505) and ACTIV receipt (4,737.70). | Regular expressions for Arabic and English. |
| 5 | Connect scanning to Add Expense (part 1) | Added scan state and scanReceipt() to useAddExpense.ts. The prompt was cut off when pasted, so the rest is in step 6. | Keep the photo even when reading fails. | See step 6. | Many states and error cases in one hook. |
| 6 | Connect scanning (part 2) and validation | Stronger validation in save() (title length, amount format, > 0, max); receiptUri saved with the expense. | I tested every case on the phone. | Empty title, 12.345, 0, no internet, no total, camera denied – screenshots in 16.5. | Same as step 5. |
| 7 | 3 unit tests | Created __tests__/expenses.test.ts (splitEqually, validateCustomSplit, extractTotal). | First run failed: the Arabic-digit support had been lost before the commit; Claude Code added toWesternDigits again. | npm test → 3 passed; on main 13 passed (3 are mine). | Jest set-up with @jest/globals. |
| 8 | Choose the receipt from the gallery | takeReceiptPhoto(source), Camera / Gallery buttons, photosPermission in app.json. | My idea. Claude Code chose not to ask for a gallery permission because the system photo picker gives only the chosen photo. | Gallery receipt read (EGP 4737.7); cancel shows no message; iOS shows Photos: "Private Access". | Service, hook and screen changed together. |
| 9 | Validate decimals in custom shares | Every share checked with the amount regex (AMOUNT_PATTERN). | I found the bug: 51.921 was saved as 51.92 without a message. Claude Code noticed the variable is splitType, not splitMode. | 51.921 → save stopped; npm test 9 passed. | Fast fix in the ViewModel. |
| 10 | One message for invalid shares | "Enter a valid share for <name> (positive, max 2 decimals)". | I chose one message for negative, letters and 3 decimals. | 252.999 → message shown. | Small wording change. |
| 11 | Reject empty or 0 shares | Empty / 0 / 0.00 → "Enter a share for <name>, or untick them". | Claude Code asked if 0 should be allowed; I decided to reject it (suggested by Claude). | Share 0 → message shown. | Small rule change. |
| 12 | Clear the error when a field changes | clearingError(): editing any field hides the old error; the receipt notice stays. | I noticed the red message stayed after fixing the number (382.94, 252.99). | 280.999 → message; 280.99 → it disappeared (16.6). | Touches every setter in the hook. |
| 13 | Redesign the 3 screens from my prototype | Rewrote AddExpenseScreen.tsx, ExpenseDetailsScreen.tsx (View full) and StatisticsScreen.tsx with the Neo components and Ionicons. | Prompt not found in history. Design: my prototype [Youssef: write how the prototype was made]. Icons instead of emojis; @expo/vector-icons was missing and I installed it. | Every screen checked on my iPhone (section 15). | Turning the prototype into React Native + NativeWind code. |
| 14 | Fix the crash when choosing Custom split | Moved the shadow from a conditional className to style (neoShadowSm). | The fix came from Abdelrahman (same crash). Prompt not found in history. | Pressed Custom many times: no crash. | Applying the teammate's fix. |

## Exact prompts

### 1. Add receiptUri to the Expense model

Sent: 06 Dec 2026, 20:02

```text
In src/models/types.ts, inside interface Expense, add this line directly under `category?: string;`:

  receiptUri?: string; // path of the receipt photo saved on the phone (optional)

Only change this one line, nothing else in the file.
Then run `git status` and show me the result.
Do not commit or push.
```

### 2. Receipt camera service

Sent: 06 Dec 2026, 20:09

```text
In our Expo SDK 58 TypeScript app (MVVM, feature folders under src/features), I'm adding a receipt camera for the expenses feature.

1. Install expo-image-picker and expo-file-system using `npx expo install` (not npm install) so the versions match SDK 58.
2. In app.json, inside "expo", add the expo-image-picker plugin with cameraPermission: "Split the Bill uses the camera to take a photo of your receipt." If "plugins" already exists, add it to the same array. Don't change anything else in app.json.
3. Create src/features/expenses/services/receiptCamera.ts that exports takeReceiptPhoto(): Promise<PhotoResult>, where PhotoResult is
   { status: 'ok'; uri: string; base64: string } | { status: 'cancelled' } | { status: 'denied'; canAskAgain: boolean }.
   - Ask camera permission with ImagePicker.requestCameraPermissionsAsync; return 'denied' with canAskAgain if not granted.
   - Launch the camera with quality 0.5 and base64: true.
   - Copy the photo from the cache to a "receipts" folder in the document directory using the new expo-file-system API (Directory, File, Paths), and return the saved uri.
   - User closing the camera = 'cancelled', not an error.
4. Run npx tsc --noEmit and fix any type errors in this file only.

Explain each part briefly so I can understand it for my discussion. Don't touch other files, don't commit.
```

### 3. Gemini receipt reader service

Sent: 06 Dec 2026, 20:38

```text
In our Expo SDK 58 TypeScript app (MVVM, feature folders), create src/features/expenses/services/receiptReader.ts that sends a receipt photo to the Gemini API and returns ALL the text on the receipt (OCR), not the total. Another pure function (extractTotal) will find the total later.

Requirements:
- Read the key from process.env.EXPO_PUBLIC_GEMINI_API_KEY (same as src/services/gemini.ts).
- Export class ReceiptReadError extends Error, so the hook can show its message to the user as is.
- Export async function readReceiptText(base64: string): Promise<string>.
- Send the image as inline_data (mime_type image/jpeg) with a text instruction: transcribe every line of the receipt exactly as printed, numbers included, and return only the text.
- Follow the same model list + retry pattern as src/services/gemini.ts (retry on 429/503/500/404, try the next model), but DO NOT modify or import from gemini.ts, it is a shared file owned by a teammate.
- Throw ReceiptReadError with these user-friendly messages:
  - key missing: "Google API key is missing. Check the .env file."
  - empty base64: "The photo could not be read. Try again."
  - fetch throws (no network): "No internet connection. You can type the amount yourself."
  - 400/403: "The Gemini API key is not valid. Check the .env file."
  - other failures: "Could not read the receipt (error <status>). Try again."
- If Gemini returns no text, return an empty string (not an error).
- Run npx tsc --noEmit and make sure this file has no errors.

Explain each part briefly for my discussion. Don't touch other files, don't commit.
```

### 4. extractTotal

Sent: 06 Dec 2026, 20:49

```text
Create src/features/expenses/lib/extractTotal.ts in our Expo TypeScript app.

Export a pure function extractTotal(text: string): number | null (no React, no network) that finds the total amount in the OCR text of a receipt:
1. Split into trimmed, non-empty lines and read from the BOTTOM up, because the total is usually the last "Total" line.
2. Skip any "Subtotal" / "Sub total" / "Sub-total" line.
3. A total line matches (case-insensitive): grand total, total, amount due, net, or Arabic: الإجمالي, اجمالي, المجموع, الصافي.
4. From that line, take the LAST positive number. Support thousands commas (1,425.00 -> 1425) and up to 2 decimals.
5. If no total line is found, fall back to the largest price that looks like 00.00 anywhere in the text.
6. If nothing is found, return null.

It must give these results:
- "Latte 45.00\nSubtotal 105.00\nService 12% 12.60\nTOTAL 117.60" -> 117.6
- "Room 1,250.00\nTax 175.00\nالإجمالي 1,425.00" -> 1425
- "Tea 20.00\nWater 10.50" -> 20
- "Thank you for visiting" -> null

Check those 4 cases by running them (e.g. a quick node/tsx script or a temporary test you delete afterwards), and show me the outputs.
Run npx tsc --noEmit and make sure this file has no errors.
Explain the regexes simply for my discussion. Don't touch other files, don't commit.
```

### 5. Connect scanning to Add Expense (part 1)

Sent: 06 Dec 2026, 20:57

```text
Update src/features/expenses/hooks/useAddExpense.ts (the ViewModel for Add/Edit Expense in our MVVM app) to support scanning a receipt. Only edit this one file.

1. Imports: takeReceiptPhoto from '../services/receiptCamera', readReceiptText and ReceiptReadError from '../services/receiptReader', extractTotal from '../lib/extractTotal'.

2. New state under `saving`:
   - receiptUri (string | undefined), starting from existing?.receiptUri so edit mode shows the old photo
   - scanning (boolean)
   - notice (string | null) — info message, not an error
   - cameraBlocked (boolean) — true when permission was denied and canAskAgain is false

3. Add async scanReceipt() before save:
   - clear error and notice, set scanning true
   - takeReceiptPhoto(): if 'cancelled' just return (not an error); if 'denied' set cameraBlocked = !canAskAgain and error 'Camera permission is needed to scan a receipt.' and return
   - on 'ok': setReceiptUri(photo.uri) FIRST (keep the photo even if reading fails), then readReceiptText(photo.base64), then extractTotal(text)
   - total null -> notice 'No total found on the receipt. Please type the amount.'
   - total found -> setAmount(String(total)) and notice `EGP ${total} was read from the receipt. Check it before saving.`
   - catch: ReceiptReadError -> show e.message; anything else -> 'Something went wrong while scanning. Try again.'
   - finally: scanning false
   Also add removeReceipt() that clears receiptUri.

4. Stronger validation at the start of save (replace the current first
```

### 6. Connect scanning (part 2) and validation

Sent: 06 Dec 2026, 20:58

```text
Continue with the rest:

4. Stronger validation at the start of save. Replace the current title and amount checks with:
   - const cleanTitle = title.trim(); empty -> 'Enter a title'; longer than 40 -> 'Title must be 40 characters or less'
   - amount.trim() must match /^\d+(\.\d{1,2})?$/ -> else 'Enter a valid amount, for example 150 or 150.50'
   - total <= 0 -> 'Amount must be greater than zero'
   - total > 1_000_000 -> 'Amount is too large'
   - keep the paidBy and selected checks exactly as they are.
   Use cleanTitle when saving the title.

5. Yes, save receiptUri with the expense: add it to `fields` under category.

6. Make sure the return object includes: receiptUri, scanning, notice, cameraBlocked, scanReceipt, removeReceipt.

Keep everything else as it is. Run npx tsc --noEmit (ignore the existing errors in gemini.ts and validateGroup.test.ts). Don't commit.
```

### 7. 3 unit tests

Sent: 06 Dec 2026, 22:15

```text
Create __tests__/expenses.test.ts with exactly 3 unit tests for the expenses feature. Don't touch any other test file.

Import describe, expect, test from '@jest/globals' (so tsc doesn't need global Jest types), splitEqually and validateCustomSplit from '@/lib/splitCalculator', and extractTotal from '@/features/expenses/lib/extractTotal'.

describe('Manage Expense (FR-02)'):
  Test 1: splitEqually(200, ['a','b','c']) gives amounts [66.67, 66.67, 66.66] and the sum is close to 200 (no piaster lost).
  Test 2: validateCustomSplit(200, ...):
    - 120 + 80 -> { valid: true }
    - 120 + 50 -> error 'Shares add up to 170 but the total is 200'
    - 250 + (-50) -> error 'Shares cannot be negative'
    First read src/lib/splitCalculator.ts and use the EXACT error messages it returns; tell me if they differ from mine.

describe('Scan Receipt'):
  Test 3: extractTotal:
    - 'Cafe X\nLatte 45.00\nCake 60.00\nSubtotal 105.00\nService 12% 12.60\nTOTAL 117.60' -> 117.6
    - 'Room 1,250.00\nTax 175.00\nالإجمالي 1,425.00' -> 1425
    - 'الاجمالي ١٢٠' -> 120 (Arabic-Indic digits)
    - 'Thank you for visiting' -> null

Run: npm test -- __tests__/expenses.test.ts and show me the output. It must say 3 passed.
Then run npx tsc --noEmit and confirm the new test file has no type errors. Don't commit.
```

### 8. Choose the receipt from the gallery

Sent: 07 Dec 2026, 01:13

```text
Add a "choose receipt from gallery" option next to the camera, in our Expo SDK 58 app (MVVM).

1. src/features/expenses/services/receiptCamera.ts:
   - Change takeReceiptPhoto to takeReceiptPhoto(source: 'camera' | 'library' = 'camera').
   - For 'camera': keep the current behaviour (camera permission + launchCameraAsync).
   - For 'library': use ImagePicker.launchImageLibraryAsync with the same options (mediaTypes ['images'], quality 0.5, base64 true). Request media library permission with requestMediaLibraryPermissionsAsync only if it is needed on this platform; if denied, return { status: 'denied', canAskAgain }.
   - Both sources must copy the photo into the receipts folder exactly like now (reuse one helper, don't duplicate the copy code).
   - Keep the PhotoResult type the same.

2. src/features/expenses/hooks/useAddExpense.ts:
   - scanReceipt takes (source: 'camera' | 'library' = 'camera') and passes it to takeReceiptPhoto.
   - The denied message depends on the source: 'Camera permission is needed to scan a receipt.' or 'Photo library permission is needed to choose a receipt.'
   - Everything else in scanReceipt stays the same.

3. app.json: in the existing expo-image-picker plugin add photosPermission: "Split the Bill uses your photos to read a receipt you already have." Don't change anything else.

4. src/features/expenses/screens/AddExpenseScreen.tsx, inside the Receipt card only:
   - Replace the single dashed "Scan receipt" Pressable with TWO dashed buttons side by side (flex-row gap-2, each flex-1, same style as now, min-h-[56px]):
     - left: Ionicons "camera" + "Camera" -> vm.scanReceipt('camera')
     - right: Ionicons "images" + "Gallery" -> vm.scanReceipt('library')
   - While vm.scanning, show ONE full-width disabled box with ActivityIndicator + "Reading receipt..." instead of the two buttons.
   - Each button needs accessibilityRole="button" and an accessibilityLabel.
   - Don't change any other card.

Run npx tsc --noEmit (ignore the existing errors in validateGroup.test.ts). Explain the changes briefly. Don't commit.
```

### 9. Validate decimals in custom shares

Sent: 07 Dec 2026, 01:54

```text
In useAddExpense.ts, in save(), when splitMode is 'custom', check every selected member's share
with the same regex used for the amount (/^\d+(\.\d{1,2})?$/). If a share fails, set the error
"Share for <member name> can have at most 2 decimals" and stop. Do this check before
validateCustomSplit. Don't change validateCustomSplit or the tests.
```

### 10. One message for invalid shares

Sent: 07 Dec 2026, 01:59

```text
Yes, change the share error to: "Enter a valid share for <name> (positive, max 2 decimals)".
```

### 11. Reject empty or 0 shares

Sent: 07 Dec 2026, 02:02

```text
Yes, reject 0 and empty shares for selected members too. Use the message:
"Enter a share for <name>, or untick them". Keep the decimals message for invalid numbers.
```



## Critical analysis

- Most of the code in my part was written by AI. My part was choosing the approach, testing every case on my iPhone, finding bugs and deciding the fixes.
- The AI did not catch that custom shares accepted 3 decimals (51.921 saved as 51.92). I found it by testing.
- The red error message stayed on screen after the input was fixed; I found it from my own screenshots.
- The first receipt reader showed "API key not valid" for every 400 error, even for a bad photo.
- The screen code used a conditional shadow class that crashed the app (NativeWind); the fix came from a teammate.
- The Arabic-digit support was lost before a commit; the failing unit test showed it.
- A prompt used the wrong variable name (splitMode); Claude Code checked the file and used splitType.
