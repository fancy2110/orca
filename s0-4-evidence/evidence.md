# S0④ push-local evidence

Date: 2026-12-11. Worker: harmony-client-expert (task_8583ab2ff3b2).
Branch `fancy2110/wt-harm-push-local` off `feat/harmonyos-mobile-support` @ abc2bd51efa.

## Scope

Checklist 7-3 item 7b (socket→local notification + Want tap routing), 7-4 foreground/socket
dismiss path, and the notification opt-in gate un-gate. Parity baseline: iOS/Android
`android-foreground-push.ts` + shared `notification-routing.ts` + opt-in gate.

## What was verified on the emulator (Mate 90 Pro, PHEMU-FD00, API 26)

### 1. Opt-in gate un-gated (item 2 of the task)

- Fresh install shows the onboarding wizard's **notifications step** on Harmony for the first
  time ("Don't miss when an agent needs you … Enable notifications / Not now"), which the
  harmony short-circuit previously hid.
- Tapping Enable raises the native system permission dialog
  ("Allow Orca to send you notifications? / Deny / Allow") through the TM's
  `requestEnableNotification`; Allow completes the flow to home and persists
  `savePushNotificationsEnabled(true)`.

### 2. Socket→local notification (7b presentation lane)

Full on-device chain captured in `closed-loop-hilog.txt` and the shade dump
`shade-notification.json`:

- The mock's `notifications.subscribe` stream delivers a `notification` frame (mock control
  endpoint `POST /notification`, `MOCK_CONTROL_PORT=6792`).
- The harmony orchestrator (`mobile-notifications.harmony.ts`, parity with
  `android-foreground-push.ts`) resolves the host fingerprint from the host catalog, gates on
  the shared `canPresentForegroundPush` (consent / host / viewing / dismissal watermarks),
  then calls `scheduleNotificationAsync` with the `{ orca: {…} }` payload so dismissal
  reconciliation and tap routing both work.
- The native `ExpoHarmonyNotificationsTurboModule.present()` publishes the banner **with a
  WantAgent** (`[notifications] published … with wantAgent true`); the shade shows the
  notification with the correct title/body.
- A direct host-side WS client test proved the mock's frame delivery over a live E2EE
  subscription (subscribe → ready → broadcast frame received).

### 3. Want tap routing chain (7b)

- Tapping the banner executes the WantAgent (system `afterStartWantAgent` / `removeNtfByClick`
  logs; the notification is consumed from the shade).
- The tap Want reaches `EntryAbility.onNewWant` → `NotificationTapStore.payloadFromWant` →
  store; the turbo module's registered emitter fires `emitDeviceEvent('onNotificationResponse')`
  → shim `addNotificationResponseReceivedListener` → `_layout`'s shared
  `handleNotificationResponse` → **`getNavigationTarget` resolves the session target**
  (`{"hostId":…,"sessionTarget":{"name":"[hostId]/session/[worktreeId]",…}}`) — the complete
  routing computation is proven on-device (closed-loop-hilog.txt).
- `getLastNotificationResponse` (cold-start preload) verified: the shim queries the native
  store once at module init and the sync expo getter answers from the cache; the native store
  is populated by `EntryAbility.onCreate` for a cold-start tap.

### 4. Unit-test / gate evidence (all local)

- mobile vitest full suite: **10215 passed / 6 skipped** (baseline 10203 + 12 new:
  7 socket-present, 4 shim response-routing, 1 opt-in).
- `pnpm typecheck` (mobile): exit 0. `pnpm run check:tests-typecheck` ratchet: OK.
- `ORCA_CODE_QUALITY_BASE=abc2bd51efa pnpm run check:code-quality:changed`: 0 findings.
- oxlint / oxfmt on the changed files: clean.
- HAP debug build: zero ArkTS/C++ errors, installs and boots without redbox.

## Not verified on-device (marked, with reasons)

- **Tap → visible session-screen navigation**: the chain up to `getNavigationTarget` is
  proven, but the final host-stack navigation cannot render on this emulator session — the
  home screen's host card / RESUME card taps also fail to open the `/h/<hostId>` screen
  (pre-existing app/emulator condition; checklist 3-2 "Chat UI sessions … verified on device"
  is still unchecked). The WantAgent tap's parameters/uri delivery is also flaky on this
  emulator (S0③ documented the same "drops want.uri" caveat); a direct `--ps` Want proved the
  whole ability→shim→routing chain when the data arrives.
- **Background/closed delivery and dismissal receipts** (7c): Push Kit + AGC + real device.
  The `push-background-dismissal.harmony.ts` no-op is unchanged; the socket-dismiss ledger
  path (TM `getPresented`/`dismiss` + watermarks) is shared code covered by the existing
  suite and its on-device walk-through is 7c/real-device.
- **Real-device smoke** for the full tap loop (real devices deliver the full Want).

## Files changed (this task)

- `mobile/harmony/entry/src/main/ets/expoHarmony/NotificationTapStore.ts` (new)
- `mobile/harmony/entry/src/main/ets/expoHarmony/ExpoHarmonyNotificationsTurboModule.ts`
  (WantAgent in present; getLastNotificationResponse/clearLastNotificationResponse;
  response emitter)
- `mobile/harmony/entry/src/main/cpp/expoHarmony/ExpoHarmonyPackage.h` (C++ method map)
- `mobile/harmony/entry/src/main/ets/entryability/EntryAbility.ets` (onCreate/onNewWant → store)
- `mobile/.expo-harmony/shims/expo-notifications/index.js` + `index.d.ts` (real response
  listener / last-response getter / clear)
- `mobile/src/notifications/mobile-notifications.harmony.ts` (new: socket→present orchestrator)
- `mobile/src/notifications/notification-opt-in-gate.ts` (harmony short-circuit removed)
- `mobile/src/notifications/push-socket-dismissal.ts` (export resolveHostPushFingerprint)
- `mobile/src/transport/rpc-subscription-inventory.ts` (harmony variant entry)
- `mobile/app/_layout.tsx` (harmony tap-routing gate removed; handler comment updated)
- `mobile/scripts/mock-server.ts` + `mock-server-notification-rpc.ts` (new) +
  `mock-server-rpc-handlers.ts` (notifications.subscribe / getMissedSince / unsubscribe +
  HTTP control endpoints /notification /dismiss)
- tests: `mobile-notifications.harmony.test.ts` (new), `harmony-notifications-shim.test.ts`,
  `notification-opt-in-gate.test.ts`
- `s0-4-evidence/` (this doc, hilog extract, shade layout, banner screenshot)
