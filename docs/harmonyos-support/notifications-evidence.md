# HarmonyOS local notification engine evidence

Date: 2026-11-25. Phase 7 first increment — replace the always-throwing
`expo-notifications` Harmony shim with a real local notification engine. Push
Kit token delivery and the cloud Huawei provider remain separate work (see
roadmap phase 7c) because they require an AGC project and server changes that
cannot be closed on the headless emulator.

## Target

- Emulator "Mate 90 Pro", HarmonyOS 7.0.0, API 26, headless.
- RNOH 0.82.29, Hermes; expo-harmony-toolkit 1.11.4.
- Debug HAP built with zero ArkTS/C++ errors and installed in place.

## What was added

### Native `ExpoHarmonyNotificationsTurboModule` (UI module)

Backed by `@ohos.notificationManager`:

- `getPermissionStatus` / `requestPermission` over `isNotificationEnabled()`
  and `requestEnableNotification(context)`, mapped to the expo
  `{status, granted, canAskAgain}` shape. A declined dialog rejects the
  promise, so the rejection is caught and re-read rather than thrown.
- `present(identifier, title, body, dataJson, sound)` publishes a basic-text
  `NotificationRequest`. Two details were not obvious from the app-facing
  contract:
  - The request's `slotType` field is typed against `@ohos.notification`'s
    `SlotType`, a **different enum** from the same-named one exported by
    `@ohos.notificationManager`; assigning the manager's members fails
    ArkTS compilation even though the member names match. Branch-assigning
    `notification.SlotType` (SOCIAL_COMMUNICATION for sound,
    SERVICE_INFORMATION for silent) resolves it — an enum ternary also widens
    to a union ArkTS refuses, so it must be an if/else.
  - String identifiers round-trip via `label` (preserved whole) plus a stable
    FNV-1a numeric `id`; the OS keys cancellation on numeric id + label, and
    `getActiveNotifications` returns both. Orca payload is carried in
    `extraInfo`, which the ledger reads back into `content.data`.
- `getPresented` maps `getActiveNotifications()` to the expo
  `notification.request.{identifier,content}` shape with a null (local)
  trigger, which is exactly what the dismissal reconciliation and
  `readNativeNotificationData` consume.
- `dismiss(id)` / `dismissAll()` over `cancel(id, label)` / `cancelAll()`.
- `getPushToken()` answers null deliberately: faking a Push Kit token would
  make the gateway register a route it cannot deliver to. The JS shim turns
  the token call into a coded rejection that `getDevicePushToken` already
  converts to null.

### C++ delegate and JS shim

- `ExpoHarmonyNotificationsTurboModule` C++ method map in
  `cpp/expoHarmony/ExpoHarmonyPackage.h` (all async, registered in the factory
  delegate) — the same mandatory third layer as every other module.
- `expo-notifications` shim rewritten from a throwing Proxy into an ESM
  binding: permissions, scheduling (stringified data → native present),
  presented/dismiss ledger, no-op Android channel management, push-token
  rejection, and the listener/handler surface. A sibling `index.d.ts` types
  the direct shim imports used by tests.
- 10 new vitest cases (57 harmony-shim tests total): permission mapping,
  present argument marshaling including the silent/sound decision and
  generated identifiers, ledger round-trip, dismissal, channel no-ops, push
  unavailability, listener lifecycle, and the expo constants.

## Verified on the emulator

1. App boots with zero "Couldn't find Turbo Module" / redbox errors after the
   module was added to both the ArkTS factory and C++ delegate.
2. Notifications settings screen rendered the correct initial state:
   "Notifications are disabled in system settings" with an **Open Settings**
   action, proving the shim's `getPermissionsAsync` → native
   `isNotificationEnabled` path returns denied before consent.
3. Open Settings launched the system app details page; entering
   **Notifications** and toggling **Allow notifications** on succeeded
   (lock-screen and badge channels enabled by the OS). The microphone
   permission granted in phase 6 was still on, confirming permissions persist
   across the in-place upgrade.
4. Returning to Orca, the "disabled in system settings" warning was gone and
   the screen showed the normal description instead — the shim now reads
   granted through the same native call, so the permission round trip works
   end to end.

## Scope not covered here

- No notification banner is shown yet: nothing in the app calls
  `scheduleNotificationAsync` on Harmony until the socket→local presentation
  path is wired (the existing foreground presenter is Android-gated and the
  opt-in gate returns false for harmony). That is the next increment, after
  which `present`/`getPresented`/`dismiss` can be exercised against a real
  published banner on this emulator.
- Push Kit token, background/closed delivery, and Want-based tap routing
  depend on AGC configuration and the cloud Huawei provider; they are tracked
  separately in the roadmap.
