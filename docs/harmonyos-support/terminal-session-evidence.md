# HarmonyOS terminal and session evidence

Date: 2026-10-09 (initial run); re-verified 2026-10-10 on a clean rebuild + reinstall.

## Target

- Emulator "Mate 90 Pro", HarmonyOS 7.0.0, API 26, `arm64-v8a` (`hdc` target
  `127.0.0.1:10000` for the 2026-10-10 run; the port re-enumerates per boot).
- RNOH 0.82.29, Hermes; expo-harmony-toolkit 1.11.4; RN 0.83 / React 19.2.8.
- Desktop side: local mock server speaking the Orca binary stream (port 8791), serving one
  worktree `orca-demo` with a single `zsh` tab.

## The fix: register the tpl WebView's ArkTS struct

The session screen was blank and `terminal.subscribe` never fired. Root cause:

- `@react-native-oh-tpl/react-native-webview` ships the C++ component binding plus the
  `WebView` ArkTS struct, but its `RNCWebViewPackage` does **not** register that struct.
  The tpl README makes the registration an app-side step.
- On RNOH 0.82 a package must additionally override
  `createWrappedCustomRNComponentBuilderByComponentNameMap()` and return a
  `@Builder`/`wrapBuilder` entry per component name; otherwise Fabric creates the shadow
  node but no ArkUI component mounts — no ArkWeb (`Web`) node and no nweb renderer process.

`entry/src/main/ets/arkweb-view-package.ets` subclasses the tpl package and supplies the
missing map (`RNCWebView` → a builder that renders `WebView({ ctx: ctx.rnComponentContext,
tag: ctx.tag })`); `PackageProvider.ets` swaps the autolinked tpl package for it. No JS or
wire changes were needed.

## Verified chain on the emulator

1. **Pairing → worktree list → session**: paired against the mock; home shows `Mock-Mac`
   Connected and lists `orca-demo` (`worktree.ps` / `worktree.show` in the mock log);
   opening it enters the session screen. The 2026-10-10 run additionally confirmed that an
   in-place upgrade install over the previous build preserves the pairing — the app reconnects
   on launch with no re-pairing:

   ![pairing recovered on home](./images/pairing-recovered-home.png)

2. **Terminal subscription streams output**: once ArkWeb mounts, the page runs the readiness
   handshake (`web-ready` → `confirmWebReady`) and the active tab issues
   `terminal.subscribe`, recorded in the mock log. The xterm document renders the mock
   snapshot/output frames.
3. **Live input reaches the desktop**: focusing Live input and typing `hello` produces five
   per-keystroke `terminal.send` RPCs (the mock log's last five `terminal.send` entries for
   the run); the mock echoes one `mock: received 1 bytes` line per byte, each followed by a
   fresh prompt. Enter via injected key event (`uitest ... keyEvent 2054`) after typing
   `world` added five more sends plus one `\r` — command submission works.
4. **DOM renderer with no WebGL**: probing the page, ArkWeb (UA `…Phone; OpenHarmony 7.0…
   AppleWebKit/537.36 (KHT…`) exposes the `WebGL2RenderingContext` interface but returns
   `null` for both `webgl2` and `webgl` contexts, and the `.xterm` container holds zero
   canvases. xterm therefore runs its DOM renderer; items 2–3 above were all exercised on
   that renderer, so the no-WebGL fallback path is functionally verified on the emulator:

   ![webgl unavailable, dom renderer](./images/webgl-unavailable-dom-renderer.png)

The screenshots below are from the 2026-10-10 clean rebuild (`expo-harmony build-hap`,
production bundle) reinstalled on a freshly booted emulator.

## Screenshots

Scrollback after subscribe — banner, green `Mock-Mac:~ demo$` prompt, block caret:

![terminal scrollback](./images/terminal-scrollback.png)

After typing `hello` in Live input — five echo lines, `hello` composed in the field:

![terminal input echo](./images/terminal-input-echo.png)

## Quick commands

With the `terminal.quick-commands.v1` capability advertised by the mock:

- Tapping the quick-commands button issues `settings.getTerminalQuickCommands`; the sheet
  renders the normalized rows (mock served one global command, "List files" / `ls -la`).
- Launching it does not type into the existing tab. The client sends
  `session.tabs.createTerminal` carrying `command: "ls -la"` and
  `startupCommandDelivery: "shell-ready"` (logged verbatim), then the desktop runs the
  command once the new shell is ready and streams the output back. The mock replied on the
  new terminal's stream; the rendered transcript shows `ls -la` echoed at the prompt,
  `total 8`, the `.`/`..`/`package.json` listing, and a fresh prompt:

![quick command execution](./images/quick-command-execution.png)

## Scope not covered here

- The emulator cannot create any GL context, so **WebGL2 addon attachment and context-loss
  recovery are unverified** and need a GPU-capable real device; whether the GL `null` is an
  emulator-GPU limit or a general ArkWeb constraint is likewise unresolved until then.
- The DOM path above was forced by "host has no GL"; the explicit `disableWebGL` / shield
  toggle, chat sessions, tab management, and file tree/preview remain open.
- The pairing leg here terminates at a local mock over loopback; real-network LAN/relay
  pairing and E2EE are section 4.
