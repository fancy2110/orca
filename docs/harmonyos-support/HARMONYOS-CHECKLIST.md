# HarmonyOS mobile support checklist

Status: implementation and validation in progress.

Last updated: 2026-10-10.

A checked item means evidence exists in code, tests, real-device verification, or release
documentation; it does not mean the surrounding phase is complete. The plan this tracks is
[HARMONYOS-PLAN.md](./HARMONYOS-PLAN.md).

## Definition of done

- [ ] The mobile app ships to the Huawei AppGallery as a native HAP for HarmonyOS NEXT.
- [ ] Feature parity with the Android build: worktree monitoring, terminal and chat sessions,
      replies, image/file attachments, dictation, quick commands, source control, PR review,
      account switching, and push notifications.
- [ ] Verified on real HarmonyOS phones and tablets, including folded/multi-window states.
- [ ] Terminal renders with WebGL2 when available and falls back to the DOM renderer under the
      shield security mode without loss of function.
- [ ] iOS and Android builds, and `.github/workflows/mobile.yml`, remain unchanged and green.
- [ ] The remote wire contract stays additive; mixed mobile/desktop versions are covered per
      `docs/reference/remote-wire-compatibility.md`.

## 0. Scope and platform research

- [x] Scope confirmed: HarmonyOS NEXT (pure HAP), phones and tablets; HarmonyOS 4.x excluded as it
      runs the Android APK.
- [x] Device-base and distribution facts captured: no APK support, AppGallery-only distribution.
- [x] RNOH and expo-harmony-toolkit version matrix documented in the plan.
- [x] Existing platform seams, file variants, and the three self-maintained native modules
      inventoried.
- [x] DevEco Studio, HarmonyOS SDK, `ohpm`, `hdc`, and `hvigorw` versions recorded against the
      RNOH 0.82 toolchain requirements ([boot-evidence.md](./boot-evidence.md)).

## 1. Platform scaffolding

- [x] `HostOs` in `mobile/src/platform/host-os.ts` gains `'harmony'`.
- [x] Every exhaustive switch over `HostOs` covers the harmony case — grep finds no exhaustive
      switches or `Record<HostOs>` maps; all call sites are binary comparisons with a safe else
      (the two `Platform.select` calls without `default` are iOS-only shadow styles, harmless
      `undefined` elsewhere).
- [x] Platform-divergence conventions (seam first, `.harmony.*` variant, inline branch last)
      documented and linked from the plan.
- [x] Mobile typecheck and vitest pass with no new failures.

## 2. expo-harmony-toolkit integration

- [x] `expo-harmony-toolkit` pinned; `doctor` run against the project with all findings resolved or
      recorded ([doctor-baseline.md](./doctor-baseline.md)).
- [x] Harmony platform declared in app configuration; config plugins evaluated for harmony
      compatibility — the `mobile/harmony/` sidecar is the declaration (the toolkit uses no
      `platforms` array), and all seven config plugins are pure JS, ios/android-only prebuild
      mods, or backed by shims/gates at runtime
      ([doctor-baseline.md](./doctor-baseline.md)).
- [x] Generated HarmonyOS project and ohpm lockfiles reproducible under `mobile/harmony/`.
- [x] Third-party dependencies classified (plain JS / alias / native / patch / unsupported) and the
      unsupported set resolved or explicitly deferred.
- [x] `hvigorw` assembles a debug HAP on the command line.
- [x] Go/no-go gate: RNOH/Hermes runtime boots, the home route renders, and JS-stack
      navigation works on the emulator; tpl native HARs supply the UI stack while Metro uses
      upstream JS. RN 0.83-on-RNOH-0.82 core behavior accepted
      ([boot-evidence.md](./boot-evidence.md)).

## 3. Terminal and sessions

- [x] ArkWeb WebView host loads the generated xterm bundle — the tpl WebView package's
      missing ArkTS builder registration is supplied app-side by `ArkWebViewPackage`
      ([terminal-session-evidence.md](./terminal-session-evidence.md)).
- [x] Terminal subscription streams output and Live/command-bar input reaches the desktop
      (mock server: `terminal.subscribe` plus five per-keystroke `terminal.send` calls
      echoed back; scrollback and echo screenshotted in the evidence doc).
- [ ] WebGL2 addon attaches; context loss routes through the existing recovery path.
- [x] DOM renderer with no WebGL stays fully usable — ArkWeb on the emulator returns `null`
      for both GL contexts, so the whole subscribe/render/input chain above was exercised on
      the DOM renderer. The explicit `disableWebGL` / shield *toggle* still needs a GPU
      device to test ([terminal-session-evidence.md](./terminal-session-evidence.md)).
- [x] Quick commands verified on device — the sheet reads `settings.getTerminalQuickCommands`,
      and launching one sends `session.tabs.createTerminal` with `command` +
      `startupCommandDelivery: 'shell-ready'`; the mock's rendered output shows `ls -la` and its
      file listing ([terminal-session-evidence.md](./terminal-session-evidence.md)).
- [ ] Chat UI sessions and tab management verified on device.
- [ ] File tree and file preview open from mobile.

## 4. Secure storage and transport

- [x] Pairing credentials persist via a HUKS-backed secure store (OrcaKeychain TurboModule,
      AES-256-GCM key in HUKS + ciphertext in Preferences); the Android generation-rotation
      logic is not ported — HUKS key material never hits the JS layer, so alias rotation has no
      failure mode to recover from.
- [x] AsyncStorage HarmonyOS port: self-built `RNCAsyncStorage` bridge over `@ohos.data.preferences`
      (ArkTS AnyThread module + required C++ `ArkTSTurboModule`); bootstrap `multiGet` verified on
      device, and a setItem write round-trips to the physical Preferences file across an app
      restart ([boot-evidence.md](./boot-evidence.md)).
- [ ] LAN pairing, relay pairing, reconnection, and credential cleanup verified on real networks.
- [ ] E2EE session over WebSocket verified against desktop.

## 5. Media selection

- [ ] Image picker (single and multiple), document picker, and clipboard image verified.
- [ ] Image manipulation (resize/compress) ported for clipboard and attachment paths.
- [ ] Chunked image upload verified against the desktop RPC.

## 6. Dictation

- [ ] `expo-two-way-audio` gains a HarmonyOS implementation (OHAudio, 16 kHz PCM capture and
      playback) with the existing JS contract unchanged.
- [ ] Microphone permission and keep-awake behavior verified.
- [ ] End-to-end dictation: device capture → desktop recognition → transcript inserted in chat and
      Live modes.

## 7. Push notifications

- [ ] HarmonyOS app obtains a Push Kit token and registers it through the existing RPC.
- [ ] `expo-notifications` call sites split to Push Kit behavior on harmony; notification permission
      flow implemented.
- [ ] `cloud/apps/push` gains a Push Kit provider (server REST, 4096-byte payload budget).
- [ ] Agent-finished and attention notifications arrive end to end; taps route to the right panel.
- [ ] Dismissal behavior matches the iOS ledger semantics using HarmonyOS-appropriate storage.

## 8. mobile-web-shell container

- [ ] `orca-mobile-web-shell` reimplemented with ArkTS + ArkWeb: per-session private origin,
      bidirectional bridge, CSP enforcement, external-navigation interception.
- [ ] Keyboard accessory and inset behavior match iOS/Android.
- [ ] Bridge audio and media verbs route to the HarmonyOS native implementations.
- [ ] Web-shell build passes the same functional checks as native.

## 9. CI, release, and documentation

- [ ] Self-hosted runner with DevEco command line builds and tests the HAP in CI.
- [ ] AppGallery Connect application, signing, and release materials prepared.
- [ ] Release submitted and approved on the Huawei AppGallery.
- [ ] User-facing documentation covers HarmonyOS install and pairing.
- [ ] `AGENTS.md` indexes the permanent HarmonyOS reference notes; findings documented in the
      `docs/harmonyos-support/` evidence trail.

## First-release gate

- [ ] Definition-of-done items above are all checked.
- [ ] Full mobile suite (typecheck, vitest, existing Android/iOS release checks) green on the
      merge commit.
- [ ] Real-device smoke pass on at least one current HarmonyOS phone and one tablet on the release
      build.
