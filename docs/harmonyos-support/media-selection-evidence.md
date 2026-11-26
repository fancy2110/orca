# HarmonyOS media selection evidence

Date: 2026-11-25.

## Target

- Emulator "Mate 90 Pro", HarmonyOS 7.0.0, API 26, `arm64-v8a`, headless
  (`hdc` target `127.0.0.1:10000`).
- RNOH 0.82.29, Hermes; expo-harmony-toolkit 1.11.4; RN 0.83 / React 19.2.8.
- Desktop side: the maintained `pnpm mock-server` (`MOCK_NATIVE_CHAT=1`),
  paired over LAN with a persistent E2EE keypair.
- Debug HAP built from this change set: `expo-harmony build-hap --mode debug`
  completes with zero ArkTS/C++ errors; the unsigned HAP is ~59 MB.

## What was added

The phase-5 media gap was four missing or stubbed native surfaces. Each now
has an ArkTS TurboModule, an ESM JS shim, and (per the RNOH rule already noted
in boot-evidence.md) a C++ `ArkTSTurboModule` delegate — a pure-ArkTS module
without the C++ method map throws "Couldn't find Turbo Module on the ArkTS
side" at first call.

1. **Document picker** (`ExpoHarmonyDocumentPicker`, UI module): wraps
   `@ohos.file.picker` `DocumentViewPicker`; maps cancel (the picker's generic
   `13900042` rejection, which has no dedicated cancel code) to the expo
   canceled shape, and infers name/size/MIME from the returned URIs. Backs a
   new `expo-document-picker` shim consumed unchanged by
   `mobile-image-source-picker.ts`.
2. **Image manipulation** (`ExpoHarmonyImageManipulator`, worker module):
   `ImageSource.createPixelMap({ desiredSize })` decodes straight into the
   target size and `ImagePacker` re-encodes PNG, replacing the
   `expo-image-manipulator` dependency behind a shim that keeps the
   `manipulate → resize → renderAsync → saveAsync` call shape the clipboard
   downscale uses.
3. **System clipboard** (`ExpoHarmonyClipboard`, worker module): replaces the
   in-memory JS stub with `@ohos.pasteboard` text and PixelMap records
   (`getMimeTypes().includes()` is the API-20 probe; `PasteData.hasDataType`
   exists only on `SystemPasteboard`). Images cross as base64 PNG with their
   decoded dimensions, matching the `expo-clipboard` contract.
4. **File system next API** (`ExpoHarmonyFileSystem` extended): sync
   stat/mkdir/delete/move/list plus sandbox and picker-URI base64 primitives
   back a new `File`/`Directory`/`Paths` implementation in the
   `expo-file-system` shim, including `bytesSync()`, the chunked `open()`
   handle and outside-sandbox read-only access for picker URIs. The legacy
   async API is unchanged.

Shim tests live in `src/platform/harmony-shims/` (35 tests): module
resolution, canceled/error normalization, the resize contract, pasteboard
delegation, and the File/Directory path, stat-routing and base64 behavior.

## Verified on the emulator

1. **C++ bridge gap caught and fixed on device**: the first build redboxed on
   entering a session — `HostObject::get for prop 'ExpoHarmonyClipboard':
   Couldn't find Turbo Module on the ArkTS side`. Adding the three C++
   delegates (and the FS sync method entries) and rebuilding made the screen
   mount cleanly; the clipboard probe that runs at mount no longer throws.
2. **Pairing survives upgrade and reboot**: `install -r` over the previous
   build, then an emulator stop/start, both reconnect to the mock with no
   re-pairing (HUKS key and AsyncStorage intact; `worktree.ps`/`status.get`
   RPCs resume).
3. **Image library picker (PhotoViewPicker)**: the chat attach button asks
   for `READ_IMAGEVIDEO` through the system permission dialog ("Allow Orca to
   read your images and videos?"), and granting it opens the Gallery picker
   with All photos/All albums, the 20-item multi-select counter, and the
   limited-access banner.
4. **Document picker (DocumentViewPicker)**: in terminal view, long-pressing
   the attach control (the input bar advertises "Long press to attach a
   file") opens the system document picker with Recent/Browse tabs, the
   "Limited access to files" dialog, `0 selected` and a Done bar — the
   `expo-document-picker` → shim → ArkTS → system picker chain end to end.
5. Both pickers correctly report an empty library on the emulator ("No
   photos or videos" / "No content") rather than failing.

## Scope not covered here

- No asset could actually be selected: the emulator Gallery and document
  Recent list are empty and cannot be seeded without the system media provider
  flow, so read-back, `bytesSync`, staging, and the chunked upload commit are
  exercised only in JS-level tests until a real device with media on it.
- Clipboard image paste and the ImageManipulator downscale need an image
  already on the system pasteboard; nothing on the headless emulator puts one
  there. Text pasteboard behavior is implemented to the same contract but was
  not UI-driven in this run.
- Long emulator sessions accumulate GPU compositor artifacts (green/gray
  triangles over the framebuffer). They are display-only: layout, touch
  injection, pickers and RPC keep working, and a reboot clears them. `hdc file
  recv` also stalls after heavy use; `hdc shell cat <path>` still pulls files.
