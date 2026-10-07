# HarmonyOS boot evidence

Date: 2026-10-07.

## Target

- Emulator "Mate 90 Pro", HarmonyOS 7.0.0, API 26, `arm64-v8a`, started headless (`-noWindow`).
- DevEco Studio 26.0.0.851; HarmonyOS SDK API 26; `ohpm` 26.0.0.630; bundled Node 24.14.1.
- expo-harmony-toolkit 1.11.4, matrix `expo55-rnoh082-ui-stack`, RNOH 0.82.29, Hermes.

## What works

1. `expo-harmony bundle` produces a production (`--dev false`) bundle of the full Orca app.
2. `hvigorw assembleHap` builds a debug HAP (~48 MB); arm64 native libs (`librnoh_core`,
   `libhermesvm`, `libreactnative`, …) compile against the extracted RNOH source.
3. The unsigned debug HAP installs on the emulator and `EntryAbility` starts the process.
4. The RNOH/Hermes runtime initializes and expo-router begins loading routes.

## Ordered startup blockers

Each crash is a specific JS library with no linked Harmony native module — not a core RN
incompatibility. The first two are gated in this change and return with the Push Kit phase.

| # | Blocker | Handling here | Later phase |
|---|---|---|---|
| 1 | `expo-task-manager` shim throws at import (`defineTask` runs at module scope) | `.harmony.ts` no-op variant | 7 Push Kit |
| 2 | `expo-notifications` shim throws on access; layout called `setNotificationHandler` at module scope and registered a response listener | Gated behind `hostOs() !== 'harmony'` | 7 Push Kit |
| 3 | `AsyncStorage` native module is null (app JS 2.2.0; `@react-native-oh-tpl` adapter targets JS 1.21) | Not yet gated | 4 Storage |

After storage, rendering expo-router needs the UI-stack adapters, all with version skew the
community adapters do not yet close: `react-native-screens` (4.24 vs tpl 3.34),
`react-native-gesture-handler` (2.31 vs tpl 2.15), `react-native-reanimated` (4.3 vs tpl 3.6;
v4 worklets architecture), `react-native-safe-area-context` (5.7; toolkit shim), `react-native-svg`
(15.15 vs tpl 15.0).

## Verdict

The PR2 premise is validated: the RN 0.83-on-RNOH-0.82 core boots, and every failure is an
enumerated community/native-module gap rather than a core version incompatibility. The home
screen is not rendered yet (storage + UI-stack adapters are the next work). Proceed to the
per-module phases.
