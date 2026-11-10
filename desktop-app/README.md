# Responsively App — desktop app

The Electron app behind [Responsively App](https://responsively.app). For user-facing docs see the [root README](../README.md); for the contribution workflow see [CONTRIBUTING.md](../CONTRIBUTING.md).

## Prerequisites

- **Node.js** — the version pinned in [`../.tool-versions`](../.tool-versions) (asdf/mise read it directly; with nvm/fnm/volta install the same version).
- **Yarn 1 (classic)** — the desktop app uses `yarn.lock`; don't mix in `npm install`.

## Getting started

```bash
cd desktop-app
yarn        # install deps; postinstall downloads Electron, rebuilds native deps and installs the lefthook git hooks
yarn dev    # start the app with live reload
```

## Scripts

| Command              | What it does                                                                |
| -------------------- | --------------------------------------------------------------------------- |
| `yarn dev`           | Run the app in development mode (renderer dev server + Electron)            |
| `yarn build`         | Production build of main, renderer and the MCP stdio bridge                 |
| `yarn lint`          | ESLint (with Prettier) over the whole package, zero warnings                |
| `yarn typecheck`     | `tsc --noEmit`                                                              |
| `yarn test`          | Vitest unit tests                                                           |
| `yarn test:coverage` | Unit tests with a coverage report in `coverage/`                            |
| `yarn test:e2e`      | Playwright end-to-end tests against the built app (`yarn build` first)      |
| `yarn package`       | Build and package installers for the current platform into `release/build/` |

## Architecture

| Path                          | Role                                                                                         |
| ----------------------------- | -------------------------------------------------------------------------------------------- |
| `src/main/`                   | Electron main process: windows, menus, IPC handlers, screenshots, devtools, auto-updates     |
| `src/main/preload.ts`         | Preload for the app window — the bridge between the renderer and main-process IPC            |
| `src/main/preload-webview.ts` | Preload injected into every device preview `<webview>` (event mirroring, page hooks)         |
| `src/main/mcp/`               | Built-in MCP server (localhost HTTP) that lets AI agents drive the app                       |
| `src/mcp-cli/`                | stdio-to-HTTP MCP bridge shipped inside the app, used by the `@responsively/mcp` npm package |
| `src/renderer/`               | React UI; Redux Toolkit state lives in `src/renderer/store/`                                 |
| `src/store/`                  | Persisted settings (electron-store) with schema and migrations                               |
| `src/common/`                 | Code shared by main and renderer (constants, device list, shortcuts, URL helpers)            |
| `e2e/`                        | Playwright end-to-end suite                                                                  |
| `.erb/`                       | Webpack configs and build scripts (notarization, MCP manifest, native-dep checks)            |
| `release/app/`                | The packaged app's `package.json` (its version is the app version)                           |

## Credits

Originally scaffolded from [electron-react-boilerplate](https://github.com/electron-react-boilerplate/electron-react-boilerplate) (MIT).
