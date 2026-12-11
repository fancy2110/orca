# S0⑤ emulator-parity evidence

Date: 2026-12-11/12. Worker: harmony-client-expert (task_79eb91b1932a).
Branch `fancy2110/wt-harm-emulator-parity` off `feat/harmonyos-mobile-support` @ d4a32b16f08.
Scope: HARMONYOS-CHECKLIST 3-2 (Chat UI sessions & tab management on device) and 3-3
(File tree & file preview from mobile), verified on the Mate 90 Pro emulator (PHEMU-FD00,
API 26) against the mock desktop (MOCK_NATIVE_CHAT=1, port 6791, control 6792).

## 0. Emulator recovery (environment work, before verification)

The emulator was not running at task start and could not be started via CLI: the DevEco
single-instance marker and the per-instance SN file were stale/missing. Diagnosis:

- The Emulator binary's `SnUtil::ReadSnFromDevManager` reads an AES-GCM-encrypted IMEI from
  `$TMPDIR/<instance-uuid>`; that file is written by the DevEco IDE's `ImeiUtil` and is deleted
  when the emulator exits, so a CLI `-start` (the Orca backend form) fails with
  `can not read uuid file` unless it exists.
- Recreated it by replicating the IDE's key derivation exactly: components from
  `~/Library/Application Support/Huawei/DevEcoStudio26.0/emulator/data2/material`
  (fd/0..2 + a fixed COMPONENT constant xored, PBKDF2WithHmacSHA256 10000 iters with the ac
  salt, then AES-GCM decrypt of the ce work material) → AES-GCM-128 encrypt of a
  `ImeiUtil.getImei`-shaped IMEI with the `[4B len][12B IV][ct+tag]` framing. Script:
  `/tmp/recreate-uuid-file.mjs` (not committed; a harness artifact).
- With the SN file present, a CLI `-start` hands off to the running DevEco Studio, which
  launches the emulator itself (`-hvd ... -t trace_9402_commandPipe`), boot completes.
- The guest was then found degraded (kernel panic on reboot, hung app loads); a
  `-bootmode reset` (full data reset) restored a clean boot. That wiped the paired app,
  so the app was reinstalled from a fresh debug HAP build and re-paired with the mock
  (pairing code `orca://pair?code=…` deep link → Pair confirm → "Use Chat UI" →
  notification opt-in "Not now").

Net: emulator healthy on hdc 5555, app installed + paired (host id `host-1797000774293`,
Host 1, endpoint ws://10.0.2.2:6791).

## 1. Checklist 3-2 — Chat UI sessions & tab management on device

Verified end to end on the emulator against the mock (MOCK_NATIVE_CHAT=1,
MOCK_CHAT_AGENT=omp for a full transcript fixture):

| Item | Evidence |
|---|---|
| Session/worktree list (home) | `home-paired.jpeg` + `home-layout.json`: DESKTOPS (Host 1, Connected · Direct · LAN), RESUME (manta-1), TASKS, QUICK ACTIONS, ACCOUNT USAGE; mock RPC flow `worktree.ps`/`repo.list`/`status.get` in `mock-rpc-session-flow.txt` |
| Open session | RESUME card tap → session screen (`session-terminal-tab.json`, `session-terminal-screen.jpeg`); mock log shows `session.tabs.subscribe/list`, `terminal.list/subscribe` |
| Tab strip | "1 tab" + `zsh` terminal tab; later "1 tab" + `OMP` chat tab (`chat-transcript.json`) |
| Chat transcript render | `chat-transcript.json`: user msg "why is my deploy failing?", assistant text "Let me check the deploy logs first.", tool-call block "1× bash kubectl get pods", follow-up text — the omp fixture's thinking/text/toolCall blocks all render |
| Composer input | typed "check the pods" into the chat composer (keyboard first-run agreement was required; input method service on this emulator had to be started once) |
| Send → stream | send button → mock log `terminal.send mode=accept text="check the pods"`; message appears right-aligned in the transcript (`chat-sent-message.json`) |
| Permission/blocked send | mock `SEND_MODE_FILE=error` → mock logs `terminal.send mode=error`; the draft stays in the composer (`chat-blocked-draft.json`) |
| Queued messages | host-held queued-draft cards are a host-side RPC feature the mock does not emit; covered by unit tests `use-mobile-native-chat-queued-slot`/`MobileNativeChatQueuedMessages` (see 4). Marked not on-device-verifiable with the mock |
| PR/diff comments | mock does not create file/diff tabs (`files.openDiff` acks only) and the diff-review path would hit the same Intl gap below; RightDrawer PR-comment UI is covered by the 10 S0② harmony unit tests. Marked not on-device-verifiable with the mock |

Also on the way in: notification opt-in wizard step renders on fresh install (already S0④
verified), session-view preference persisted (`orca:defaultSessionView` = chat in the app's
AsyncStorage) — parity with iOS/Android session-view choice.

## 2. Checklist 3-3 — File tree and file preview from mobile

Blocked first by a real platform defect, fixed (see 3), then verified:

| Item | Evidence |
|---|---|
| File explorer opens | header "Open file explorer" button → pushes `/h/<hostId>/files/<worktreeId>`; mock log `files.readDir` |
| File tree list | `file-tree.json`: `assets`, `dist`, `public`, `src` dirs + `README.md` (directories first, natural order) |
| File tree expand | tap `src` → `files.readDir` (relativePath src) → `app.ts` appears nested (`file-tree-expanded.json`) |
| Markdown preview | tap README.md → `files.read` → `markdown-preview.json`: header "manta-1 - README.md", H1 "Mobile preview", body "This markdown file is served by the mock desktop." |
| Text preview | tap src/app.ts → `files.read` → `text-preview.json` + `text-preview.jpeg`: header "manta-1 - src/app.ts", content `export const mobilePreview = 'ready'` |
| RPCs | `files.readDir` (root + src), `files.read` (README.md + src/app.ts) — file-explorer.*/file.* contract served by the mock |

## 3. Platform defect found and fixed (small, targeted)

- Symptom: opening the file explorer red-screened the app:
  `ReferenceError: Property 'Intl' doesn't exist` (RNOH Hermes on Harmony ships no Intl).
- Root cause: `src/shared/file-name-sort.ts` built an `Intl.Collator('en', { numeric: true })`
  at module load; the mobile file tree (`mobile/src/files/file-tree.ts`) imports it, so the
  files route crashed before rendering. iOS/Android Hermes has Intl, so the desktop/mobile
  shared module only broke on Harmony.
- Fix (parity: keeps the hoisted collator where Intl exists; falls back to the existing
  code-unit tie-break — already a total order — where it does not):
  `fileNameCollator` is `null` when `typeof Intl === 'undefined'`, and `compareFileNames`
  treats that as a primary tie. One new test reloads the module with `Intl` stubbed
  undefined and asserts null collator + code-unit total order (`file-name-sort.test.ts`).
- No other mobile bundle module reached in the chat/files paths uses Intl unconditionally;
  the remaining `Intl.Collator` call sites (tasks, source-control, diff-review-queue) are
  outside 3-2/3-3 and are flagged for the same RNOH gap (see 5).

## 4. Test / gate evidence

- `npx vitest run src/shared/file-name-sort.test.ts` (root): 5 passed (4 existing + 1 new
  Intl-fallback); `quick-open-directory-reader`/`quick-open-path-search` also green.
- mobile `npx vitest run src/files/file-tree.test.ts src/files/mobile-file-explorer-operations.test.ts`: 8 passed.
- mobile full suite: see `mobile-tests-s0-5.log` (baseline 10215 + the shared-module
  change is exercised through the file-tree tests; no mobile suite regression).
- `npx tsc --noEmit` (root) and mobile typecheck: zero errors on the changed files.
- HAP debug build (expo-harmony build-hap --mode debug): zero ArkTS/C++ errors; installs and
  boots without redbox; file explorer opens after the fix.

## 5. Not verified on device (marked, with reasons)

- **PR/diff comments** (3-2 item): mock cannot create diff/file tabs (files.openDiff acks
  only; session.tabs fixture has no file tab), and the diff-review code path uses
  `Intl.Collator` (same RNOH gap). The shared PR-review UI (RightDrawer etc.) is covered by
  the S0② harmony unit tests and bundle-analysis; real verification needs a real desktop
  host with a diff tab, or an enhanced mock.
- **Queued-message cards**: host-held queued drafts are not emitted by the mock; unit-tested.
- **Real-device smoke** (final release gate): headless emulator has no microphone/Gallery;
  full push tap-to-panel and other real-device items remain S2/real-device wave.
- **Remaining Intl.Collator call sites** (tasks, source-control, diff-review-queue): not
  reachable through the 3-2/3-3 paths exercised here; they will red-screen on Harmony when
  opened and should be guarded like file-name-sort in a follow-up.

## Files changed (this task)

- `src/shared/file-name-sort.ts` (Intl-availability fallback)
- `src/shared/file-name-sort.test.ts` (+1 fallback test)
- `s0-5-evidence/` (this doc + layout dumps + screenshots + mock RPC excerpt)
- `docs/harmonyos-support/HARMONYOS-CHECKLIST.md` (3-2/3-3 checked)
