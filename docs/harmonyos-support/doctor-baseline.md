# HarmonyOS doctor baseline

Date: 2026-10-07.

## Scope

Initial `expo-harmony doctor` run against the mobile project before any Harmony sidecar files
exist, using `expo-harmony-toolkit` 1.11.4 against the `expo55-rnoh082-ui-stack` matrix
(RNOH 0.82.29, Expo SDK 55). Raw JSON report archived outside git during the session.

## Environment

`expo-harmony env` reports `ready`: DevEco Studio, SDK, `ohpm`, `hvigor`, and `hdc` all resolved.
No Harmony project and no signing configured yet.

## Verdict

`eligibility: ineligible` against the `verified` tier. This is conservative: the doctor flags
every dependency outside the public catalog, including build tooling and JavaScript-only packages
that never enter the app bundle.

Dependency classification (64 total):

| Support tier | Count |
|---|---|
| verified | 12 |
| preview | 6 |
| experimental | 10 |
| unknown / unsupported | 36 |

Processing status: 12 supported, 16 manual, 36 unknown.

## Dependencies needing real native attention

- `@orca/expo-two-way-audio` (self-maintained) — native port required; tracked in the dictation
  phase of the checklist.
- Expo modules the catalog marks `native-risk`: `expo-crypto`, `expo-keep-awake`, `expo-network`,
  `expo-task-manager`, plus `expo-modules-core` itself.
- `react-native-uitextview` (iOS-specific; skipped on Harmony) and `react-native-worklets`
  (pairs with the Reanimated 4 adapter).
- Catalog-managed adapters exist but stay preview/experimental: AsyncStorage, Screens,
  safe-area-context, gesture-handler, WebView, image-picker, document-picker, file-system,
  secure-store, clipboard, haptics, notifications, camera, image-manipulator, splash.

## Not blocking (no native surface)

- Build/test tooling: typescript, vite, vitest, esbuild, oxlint, oxfmt, tsx, acorn, happy-dom,
  `@types/*`.
- JavaScript-only runtime packages: `@noble/hashes`, tweetnacl, fflate, buffer, ws, zod, lowlight.
- WebView-only packages that run inside ArkWeb rather than through the RN bridge: `@xterm/*`,
  mermaid.

## Next action

Run `expo-harmony init` to generate the Harmony sidecar project and package scripts, then verify a
debug HAP assembles via `hvigorw` before the deeper per-module porting begins.
