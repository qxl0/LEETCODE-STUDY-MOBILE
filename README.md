# LeetCode Study Mobile

Expo React Native frontend for iPhone and iPad that reuses the existing `leetcode-study-ui` backend.

## Current MVP

This mobile app is intentionally focused on the backend APIs that are already mobile-friendly:

- browse problems from the existing catalog
- filter by category, difficulty, and search term
- open problem detail pages
- mark problems as `done`, `review`, or `none`
- create, edit, and delete notes
- view study history
- work through the spaced-repetition review queue

This first version does **not** try to mirror the web app's local code runner, workspace editor, LeetCode cookie management, or sync/admin flows.

## Backend requirement

Run the existing Next.js backend first:

```bash
cd ..\leetcode-study-ui
npm run dev
```

The mobile app talks directly to that backend over HTTPS.

## Configure the mobile app

You can provide the backend URL in either of these ways:

1. Set it in the app's **Settings** tab at runtime.
2. Or set an environment variable before starting Expo:

```bash
$env:EXPO_PUBLIC_API_BASE_URL="https://leetcode-study-leetcode.apps-crc.testing"
```

If you are using the deployed CRC route, the verified host in this repo is:

```text
https://leetcode-study-leetcode.apps-crc.testing
```

Examples:

| Target | Example backend URL |
| --- | --- |
| OpenShift CRC route | `https://leetcode-study-leetcode.apps-crc.testing` |
| iOS simulator on the same machine | `http://127.0.0.1:3000` or `http://localhost:3000` |

### If iPad says the internet appears to be offline

That usually means the app cannot reach your backend, not that Expo itself is offline.

Check these first:

1. If you are targeting the deployed CRC backend, use `https://leetcode-study-leetcode.apps-crc.testing`.
2. If you are targeting a local dev server instead, do not use `localhost` on a physical iPad/iPhone. Use your computer's LAN IP instead.
3. Make sure the iPad can resolve the host you entered.
4. If needed, start Next.js so it is reachable on your LAN, for example:

```bash
cd ..\leetcode-study-ui
npx next dev --hostname 0.0.0.0 --port 3000
```

5. Confirm the backend opens from another device on the network by visiting the same base URL in Safari.

### Important: Expo Go on iOS may still reject plain HTTP

The screenshot error `No suitable URL request handler found for http://...` is consistent with iOS/Expo Go refusing the plain `http://` LAN URL.

If that happens on a physical iPad/iPhone, use one of these:

1. **Best immediate workaround:** expose the backend through **HTTPS** and use that URL in Settings.
   - Example tools: `cloudflared tunnel --url http://localhost:3000` or `ngrok http 3000`
2. **Alternative:** use a **custom Expo dev build / standalone build** instead of Expo Go.
   - This repo now includes an iOS `NSAppTransportSecurity` relaxation in `app.json`, but that only applies to your own build, not the shared Expo Go app.

## Run the app

```bash
npm install
npm start
```

Then open it with:

- **Expo Go** on iPhone/iPad
- **iOS simulator** on macOS
- **Android emulator/device** if needed

## Project structure

```text
app/
  (tabs)/
    index.tsx        # home
    problems.tsx     # searchable problem list
    review.tsx       # review queue + ratings
    settings.tsx     # backend URL config
  problem/[slug].tsx # problem detail

src/
  components/        # reusable cards/badges/rows
  lib/               # API client, query client, settings context
  types/             # mobile API/domain types
```

## Validation

```bash
npm run lint
npx tsc --noEmit
```

## Notes

- Native builds can call the backend without browser CORS limitations.
- Expo web may still need CORS if you point it at a separately hosted backend.
- iPad is supported via Expo config and flexible layouts, but this is still a phone-first MVP.
