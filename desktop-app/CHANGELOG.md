# Changelog

## Unreleased

### Security & quality hardening

- **MCP server requires a bearer token.** A per-install token is stored in `<userData>/mcp-token` (mode 0600) and checked in constant time; the npx bridge sends it automatically, and the MCP panel can copy the header for direct HTTP clients. **Breaking for hand-configured HTTP clients:** add `Authorization: Bearer <token>`. Requests carrying an `Origin` header (web pages) are rejected, and `type_text` input is capped at 10,000 characters.
- **Electron hardening.**
  - The main window states `contextIsolation`, `sandbox`, `nodeIntegration: false` and `webSecurity` explicitly, and blocks navigation away from the app.
  - Guest webviews are forced to safe webPreferences, and only the app's own preload is allowed (exact path match).
  - The preload enforces an IPC channel allowlist at runtime.
  - The BrowserSync certificate exception now matches the exact host.
  - `window.open` from the shell and `LOAD_URL_IN_WEBVIEW` now validate URL schemes.
  - The renderer CSP adds `object-src 'none'`, `base-uri 'self'` and `form-action 'none'`.
  - Screenshot file names are sanitized.
- **Site permissions.** Prompts use the requesting frame's origin. Electron's `media` permission maps to camera/microphone. An unanswered prompt is denied after 60 s instead of hanging. IPC payloads are validated.
- **Reliability.**
  - IPC listener leaks are fixed: `removeListener` is gone from the bridge, and each subscriber uses the unsubscribe returned by `on()`.
  - The devtools view no longer leaks, and inspector attach errors are handled.
  - Uncleared timers are fixed.
  - The `urlToOpen` encoding is fixed, so `&` and `#` are no longer truncated.
  - File watching decodes paths correctly on Windows and refuses home/root directories.
  - The screenshot helper no longer leaks a global into the page.
- **Privacy.** Address-bar suggestions no longer send your history to a third-party favicon service.
- **Accessibility.**
  - Icon-only buttons have accessible names.
  - Focus rings are visible (`focus-visible`).
  - Flyouts are dialogs with Escape and focus management.
- **Shared URL helpers.** These now live in `src/common/url.ts`. `mylocalhost.com` no longer defaults to `http://`.
- **CI and release.**
  - CI runs lint, typecheck and unit tests on Windows, Linux and macOS, with a coverage report and browser-extension checks.
  - The release workflow tests before building and pushes the tag only after a successful build.
  - It also passes `APPLE_TEAM_ID` (notarization was being skipped) and supports Windows signing.
  - Releases now include SHA256SUMS and build provenance.

## 2.0.0-beta.0

The biggest release since 1.0: a complete redesign, a free-form canvas workspace, present mode, and a built-in MCP server that lets AI agents drive the app.

### Highlights

- **Complete UI redesign** — a new design system across the whole app: dark and light themes, pill address bar with a site-tools popover, redesigned status bar with layout switcher and zoom stepper, notification bell with release highlights, and a frameless window with a custom title bar on macOS that always shows the app, domain and page title.
- **Canvas layout** — a free-form workspace for your previews: drag device frames anywhere, pan and zoom the world, and every suite remembers its own arrangement. Device bezels, view options, selection and simulation badges included.
- **Present mode** — one click hides all chrome for demos and screen shares. The floating exit pill steps out of the way while your mouse is idle; move the mouse to bring it back, press Escape to exit.
- **Pinch zoom everywhere** — trackpad pinch zooms the previews in every layout, right where your cursor points.
- **Device manager rebuilt** — now a sheet over the stage (previews stay live behind it) with a suites column, device grid, and an inline custom-device form with live preview. Suites became inline chips with a popover editor.
- **MCP server built in** — AI agents can list and switch devices, navigate, read pages, click, type and screenshot every preview. One-click setup for Claude Desktop, Claude Code, Codex and Cursor, plus the `@responsively/mcp` CLI that bridges stdio clients and launches the app on demand.
- **Screenshot service rebuilt** — capture flash, shutter sound, quick and full-page capture per device or all at once.

### Under the hood

- Electron 43, React 19, Redux Toolkit 2.
- Hardened main process: single-instance lock, window-state restore, crash logging.
- Hardened IPC: webview registry validation, URL validation, and an explicit popup policy.
- Store persistence moved to listener middleware with pure reducers.
- New Playwright end-to-end suite and vitest unit suite.
- ESLint 9, Prettier 3, lefthook git hooks.

### Removed / changed

- The legacy pre-1.0 app tree was removed from the repository.
- The Windows "Menus in Titlebar" option (custom-electron-titlebar) was retired.
- The weekly sponsorship modal became a monthly support card; the release-notes modal was replaced by the launch card and the notification bell.
- The first launch after upgrading opens the redesign's default grid layout once; your layout choice persists again from the next switch.

### Upgrade notes

Settings, bookmarks, custom devices and preview suites migrate automatically from any 1.x version.

---

Older releases (1.x) are documented on the [GitHub releases page](https://github.com/responsively-org/responsively-app/releases).
