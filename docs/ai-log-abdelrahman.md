# AI Engineering Log – Abdelrahman Mohamed (235240) – Groups (Claude)

Tool: Claude (Anthropic). I typed the prompts in Egyptian Arabic; below are their English translations. I tested every step on my iPhone before committing.

| # | Prompt | AI output | My changes / decisions | How I checked it | Why AI |
|---|---|---|---|---|---|
| 1 | ("Tell me where to start in my part" / "Let's go") | Draft of the six merged FRs and a PlantUML use case diagram with two actors. | Approved the draft without changes. | Reviewed the rendered diagram against the feedback list. | Fix the Phase 1 feedback quickly and correctly. |
| 2 | ("Let's go" – for the activity diagram) | PlantUML activity diagram with all six FRs, empty diamonds and guards on arrows. | Approved without changes. | Reviewed that all six FRs appear and the diamonds are empty. | The old diagram missed FRs and had conditions inside diamonds. |
| 3 | ("Where do I send it from, where is it?" – about useGroups.ts) | validateGroup.ts, 3 Jest tests, and useGroups.ts changed to call it. | Made a fresh clone of the team repo and my branch, then ran the tests. | npm test: 6 passed. | Tests are required; the logic had to be separated from React first. |
| 4 | Screenshot of "npx expo install expo-location", then: ("Tell me what to do") | services/location.ts; location field in types.ts, AppContext, useGroups and Create Group screen. | Tested on my iPhone, allowed the permission. | Coordinates appeared on Create Group. | First time using expo-location; needed the permission flow. |
| 5 | ("Before that, where will the location appear after I create the group?") | Location row in Group Details and openInMaps() with Linking. | I noticed the location was saved but never shown, so I asked for it. | Tapped "Open in Maps" – Google Maps opened. | The feature was not useful without showing the location. |
| 6 | ("Done" – after creating the Gemini key and .env) | services/gemini.ts and placeName.ts; useGroups asks Gemini for the place name. | Chose Gemini instead of Geocoding because Google Cloud billing needs a card. Created the key and the .env myself. | Place name appeared ("Badr City, Cairo Governorate, Egypt"). | Needed a Google API that works without a bank card. |
| 7 | Screenshot of "Google API error (503)", then: ("I don't understand") | Fallback: try other Gemini models on 503/429. | Found the error myself while testing. | Next try returned the place name. | The free tier is often busy. |
| 8 | ("It worked once, now it shows numbers, not the place name") | Waits 1.5 s between tries, cache for the same spot, "Try again" button, and a "Finding the place name..." message. | Reported the bug and tested with mobile data off. | Offline test showed "No internet connection" with the retry button; online it returned the name. | The first version failed silently when Google was busy. |
| 9 | ("I made it for the whole group, fix anything wrong" / "Keep the old app's behaviour, take only the look") | Fixes to the team's HTML design prototype so it behaves like the real app (validation messages, money in cents, choose members in an equal split, removed extra buttons). | The design came from the team prototype; the team agreed on it. | Ran all 9 screens and 4 states in a browser. | Make the prototype a correct reference before building it. |
| 10 | ("OK, they agreed") | Neo.tsx, new tokens and avatar colours, and the new Home, Create Group and Group Details screens. | Tested every screen and state on my iPhone. | npx tsc --noEmit: no errors. Screenshots in section 3. | Apply the team design to my screens with the same components for everyone. |
| 11 | ("No, I want to do them" – about adding more useful commits) | This log file, the use case diagram in docs/diagrams, and the Gemini key and location setup steps in the README. | I decided to add them as separate commits; the team already had Youssef's log and activity diagram in docs. | Opened the files on GitHub after pushing. | Write the setup steps and the log in the same format as the team. |

## Critical analysis

The AI output was not correct the first time. Problems found while testing:

- The location was saved but not shown anywhere until I asked about it (entry 5).
- The first Gemini version called one model only, so it failed with error 503 when Google was busy (entry 7).
- Sometimes the place name did not appear and no error was shown, because the request was still retrying. A loading message was added (entry 8).
- Offline, the place name still appeared at first because of the cache. I had to reload the app to test the "No internet" error correctly.
- The TypeScript check found two "implicit any" errors in gemini.ts, which were fixed before committing.
- Turning on airplane mode also stopped the phone hotspot, so Expo Go lost the connection to the laptop. This is a testing issue, not an app bug.

## Commits

| Commit | Message | PR |
|---|---|---|
| f6eee61 | Add validateGroup with 3 unit tests | #4 |
| 5b10c6f | Show group location in Group Details and open it in Google Maps | #4 |
| d1284f8 | Add Google Gemini API for place names with retry and error handling | #4 |
| 7fca0f9 | New UI for Home, Create Group and Group Details | #5 |
