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

| #   | Blocker                                                                                                                               | Handling here                            | Later phase |
| --- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ----------- |
| 1   | `expo-task-manager` shim throws at import (`defineTask` runs at module scope)                                                         | `.harmony.ts` no-op variant              | 7 Push Kit  |
| 2   | `expo-notifications` shim throws on access; layout called `setNotificationHandler` at module scope and registered a response listener | Gated behind `hostOs() !== 'harmony'`    | 7 Push Kit  |
| 3   | `AsyncStorage` native module is null (app JS 2.2.0; `@react-native-oh-tpl` adapter targets JS 1.21)                                   | **Resolved — self-built bridge** (below) | —           |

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

| #   | Blocker                                                                                                                                                                                             | Phase       |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 4   | `expo-network` has no shim/native module (`getNetworkStateAsync`, `addNetworkStateListener` in `src/transport/connection-revival-triggers.ts`) — interim harmony variant keeps the app-resume nudge | 5 Transport |
| 5   | ~~`Cannot read property 'default' of undefined` inside the screen stack subtree~~ Resolved 2026-10-08: ungated native `ScreenStack` + UI-stack JS/fork split (see update)                           | —           |

UI-stack skew: `react-native-screens` (4.24 vs tpl 3.34), `react-native-gesture-handler`
(2.31 vs tpl 2.15), `react-native-reanimated` (4.3 vs tpl 3.6; v4 worklets architecture),
`react-native-safe-area-context` (5.7; toolkit shim), `react-native-svg` (15.15 vs tpl 15.0).

## Update 2026-10-08: home renders, storage round-trip verified

Same emulator target, build `bngwi9e5x`.

### UI stack: tpl native HARs, upstream JS

- The `@react-native-oh-tpl` gesture-handler, screens, and svg packages are linked as native
  HARs (autolinking factories + `oh-package.json5`), while Metro resolves the module names to
  the upstream JS packages. The tpl JS forks target older upstream releases and double-register
  native components; a small patch to tpl screens 4.8.1-rc.3 removes the RN0.83/RNOH0.82 skew
  crashes (viewConfig mutation, native animated events).
- Blocker #5 root cause: upstream `react-native-screens` 4.24.0 gates `Screen`/`ScreenContainer`
  on `isNativePlatformSupported`, but **`ScreenStack` renders the native RNSScreenStack
  unconditionally** — the ArkUI Navigation host and a blank NavDestination were that native
  stack, not the JS fallback. Patched `ScreenStack` to render the JS subtree (View container in
  the existing gesture-detector wrapper) when the native platform is unsupported, plus a
  `ScreenContentWrapper.harmony` View shim.
- Reanimated 4 / react-native-worklets has no Harmony native part (`WorkletsError: Native part
  of Worklets doesn't seem to be initialized`). Two interims: a harmony `MountedBottomDrawer`
  on RN-core `Animated` (same props/lifecycle, reuses fill-height, keyboard inset, styles, and
  back-claim modules), and paste-code-first pairing because the expo-camera shim has no
  `useCameraPermissions` hook. Both are automatic via the harmony `sourceExts`; no call sites
  changed. Screens that import Reanimated directly (Terminal settings) still redbox until the
  RNOH 0.84/Reanimated alignment phase.

### Verified on device

1. Home route renders the complete dark home screen; layout dumps contain no native Navigation
   node. Navigation to Pair Desktop, Settings, Notifications, and Browser works on the JS stack.
2. Bottom drawer opens/closes; text input with Celia Keyboard works end to end.
3. **AsyncStorage persistence round-trip**: Settings → Browser → "Phone browser" creates
   `…/haps/entry/preferences/asyncStorage` containing
   `<string key="orca:terminalLinkOpenMode">phone-browser</string>`. After `aa force-stop` and
   relaunch, the Browser screen reads the value back from the file. Put/flush and read paths of
   the Preferences bridge are therefore physically exercised, not just resolved.

### Remaining carried noise (non-fatal)

SVG `propsConversions` warnings, `fullScreenSwipeEnabled`, accelerometer/`ACCELEROMETER`
warning, missing turbomodule notices, and the react 19.2.8 vs renderer 19.1.1 redbox (closes
with RNOH 0.84/toolkit v2).

## Verdict

The PR2 premise is validated and storage is unblocked: the RN 0.83-on-RNOH-0.82 core boots,
`RNCAsyncStorage` resolves, the bootstrap `multiGet` succeeds through Preferences, and writes
round-trip to a physical Preferences file across an app restart. The home route renders and
JS-stack navigation works. Every remaining failure is an enumerated community/native-module
gap (notably Reanimated-dependent screens, camera, and real transport networking) rather than
a core version incompatibility.
