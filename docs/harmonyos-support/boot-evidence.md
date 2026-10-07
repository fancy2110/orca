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
| 3 | `AsyncStorage` native module is null (app JS 2.2.0; `@react-native-oh-tpl` adapter targets JS 1.21) | **Resolved — self-built bridge** (below) | — |

## AsyncStorage bridge

The app consumes AsyncStorage from ~24 modules, so the module is implemented natively against the
2.x spec rather than editing call sites or downgrading to the community 1.21 adapter:

- ArkTS `AsyncStorageTurboModule` (an `AnyThreadTurboModule`, so it runs on the RNOH worker
  thread) backs the six spec methods with `@ohos.data.preferences`; `multiMerge` mirrors the
  Android contract (plain objects merge recursively, everything else replaces).
- A C++ `RNCAsyncStorageTurboModule : ArkTSTurboModule` declares the method map by name and is
  registered via `AsyncStoragePackage`. RNOH requires this C++ bridge even for a pure-ArkTS
  module: the worker provider reports `hasModule` and instantiates the ArkTS object, but without
  a C++ delegate the factory throws "linked ... on the CPP side" (`TurboModuleFactory.cpp`).

Result: `RNCAsyncStorage` resolves and the bootstrap `multiGet` succeeds — the app mounts
`RNSScreenStack` and renders into the home route (previously it white-screened resolving the
module). A `react` 19.2.8 vs RNOH `react-native-renderer` 19.1.1 redbox also appears; it is a
warning dismissed for now and closes with the RNOH 0.84/toolkit-v2 bump.

## Blockers surfaced after storage

| # | Blocker | Phase |
|---|---|---|
| 4 | `expo-network` has no shim/native module (`getNetworkStateAsync`, `addNetworkStateListener` in `src/transport/connection-revival-triggers.ts`) | 5 Transport |
| 5 | `Cannot read property 'default' of undefined` inside the screen stack subtree — the UI-stack adapters carry version skew the community adapters do not yet close | UI stack |

UI-stack skew: `react-native-screens` (4.24 vs tpl 3.34), `react-native-gesture-handler`
(2.31 vs tpl 2.15), `react-native-reanimated` (4.3 vs tpl 3.6; v4 worklets architecture),
`react-native-safe-area-context` (5.7; toolkit shim), `react-native-svg` (15.15 vs tpl 15.0).

## Verdict

The PR2 premise is validated and storage is unblocked: the RN 0.83-on-RNOH-0.82 core boots,
`RNCAsyncStorage` resolves and the bootstrap `multiGet` succeeds through Preferences, and the
navigator mounts. Every remaining failure is an enumerated community/native-module gap rather
than a core version incompatibility. The home route content is not yet visible (network +
UI-stack adapters are next); the write/merge paths use the same Preferences `put`/`flush`
primitives and will be exercised once the route renders.
