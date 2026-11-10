# Notes for AI coding agents

Start with [README.md](README.md), [CONTRIBUTING.md](CONTRIBUTING.md) and
[desktop-app/README.md](desktop-app/README.md). This file only records what
those don't spell out.

## Layout

- `desktop-app/` — the Electron app (yarn 1). Most work happens here.
- `responsively-mcp/` — the `@responsively/mcp` npm package: a thin bootstrap
  that finds the installed app and runs the bridge shipped inside it (npm).
- `browser-extension/` — the "Send to Responsively" extension (npm).

## Built-in MCP server

The app lets AI agents drive it over MCP. User-facing setup lives in the
README's "MCP Server" section; the moving parts are:

```
agent (Claude Code, Codex, VS Code…) ──stdio──▶ npx @responsively/mcp
   ──HTTP + Bearer token──▶ app at http://127.0.0.1:12720/mcp
```

- Server: `desktop-app/src/main/mcp/` (`index.ts` HTTP + auth, `toolDefs.ts`
  schemas, `tools.ts` handlers). The stdio bridge: `desktop-app/src/mcp-cli/`.
- The MCP panel's **Add** buttons write a `responsively` entry into each
  agent's own config file (`src/main/mcp/agent-config.ts`), touching nothing
  else in that file.
- Auth: a per-install token in `<userData>/mcp-token`
  (`src/common/mcp-auth.ts`). Requests without it get 401; requests carrying
  an `Origin` header (web pages) get 403.
- `RESPONSIVELY_MCP_TOKEN` pins the token, but values shorter than 16
  characters are silently ignored and the app falls back to the file. Use a
  long value when testing by hand.
- Adding a tool means a schema in `toolDefs.ts`, a handler in `tools.ts`
  (wrapped by `asTool`), and `yarn build:mcp` to refresh the manifest.

## Testing

Run from `desktop-app/`:

- `yarn lint`, `yarn typecheck`, `yarn test` (vitest; coverage thresholds in
  `vitest.config.mts`).
- `yarn test:e2e` (Playwright + Electron) launches the **built** app in
  `release/app`, not the sources: run `yarn build` first or the specs test
  stale code.
- e2e specs share one app per worker, so a spec must restore any layout,
  zoom or suite it changes (see the `afterAll` hooks).
- Timing-sensitive specs (present-mode pill, canvas spike) flake when the
  machine is loaded — don't run two e2e suites at once. A failure that passes
  in isolation is load, not a regression; fix the race instead of retrying.

## Packaging

- `release/app` has its own `package.json` with the native/runtime deps
  (browser-sync…). In a fresh checkout or worktree install them with
  `yarn install --frozen-lockfile --ignore-scripts` inside `release/app`;
  otherwise the packaged app hangs at startup.
- Windows installer: `yarn package` → `release/build/*.exe`. Builds are
  unsigned unless `CSC_LINK`/`CSC_KEY_PASSWORD` are set.
