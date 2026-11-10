## Contributing

Contributions are welcome and always appreciated!

To begin working on an issue, simply leave a comment indicating that you're taking it on. There's no need to be officially assigned to the issue before you start.

### Before Starting

Do keep in mind before you start working on an issue / posting a PR:

- Search existing PRs related to that issue which might close them
- Confirm if other contributors are working on the same issue

### Tips & Things to Consider

- We are active in Discord and can help out if you get stuck, [join us!](https://responsively.app/join-discord)
- PRs with tests are highly appreciated
- Avoid adding third party libraries, whenever possible
- Unless you are helping out by updating dependencies, you should not be uploading your yarn.lock or updating any dependencies in your PR
- If you are unsure where to start, contact us and we will point you to a first good issue

## Run Locally

Ensure you have the following dependencies installed:

- `node` — use the version pinned in [`.tool-versions`](.tool-versions) (asdf/mise read it directly; with nvm/fnm/volta install the same version).
- `yarn` 1 (classic) for the desktop app, and `npm` for `responsively-mcp/` and `browser-extension/`.
- Configure your IDE to support ESLint and Prettier extensions.

After having above installed, proceed through the following steps to setup the codebase locally.

- Fork the project & [clone](https://docs.github.com/en/repositories/creating-and-managing-repositories/cloning-a-repository) it locally.

![fork-project](https://github.com/responsively-org/responsively-app/assets/87022870/2cae8b2a-850c-4f80-8ede-32eba622a854)

- Create a new separate branch.

```bash
git checkout -b BRANCH_NAME
```

- Go to the desktop-app directory.

```bash
cd desktop-app
```

- Run the following command to install dependencies inside the desktop-app directory. It also installs the [lefthook](https://github.com/evilmartians/lefthook) git hooks (configured in [`lefthook.yml`](lefthook.yml)): pre-commit runs ESLint/Prettier on staged files, pre-push runs `yarn typecheck` and `yarn test`.

```bash
yarn
```

- This will start the app for local development with live reloading.

```bash
yarn dev
```

## Running Tests

It is crucial to test your code before submitting a pull request. CI runs the same checks on Linux, Windows and macOS. From `desktop-app/`:

```bash
yarn lint            # ESLint + Prettier, zero warnings
yarn typecheck       # tsc --noEmit
yarn test            # Vitest unit tests
yarn test:coverage   # unit tests with a coverage report in coverage/
yarn build           # production build (required before e2e)
yarn test:e2e        # Playwright end-to-end tests against the built app
```

Make sure everything passes, and that you can make a complete production build, before submitting your code for merging.

## Other packages

### `responsively-mcp/` — the `@responsively/mcp` npm package

A thin, dependency-free bootstrap that finds the installed app and runs the MCP bridge shipped inside it (the bridge itself lives in `desktop-app/src/mcp-cli`, the server in `desktop-app/src/main/mcp`). See its [README](responsively-mcp/README.md).

```bash
cd responsively-mcp
npm test             # node --test
```

To point it at a development build, set `RESPONSIVELY_MCP_BRIDGE` to `desktop-app/release/app/dist/mcp/cli.js` (produced by `yarn build`).

### `browser-extension/` — Responsively Helper

A Manifest V3 extension that opens the current page in the app via the `responsively://` protocol. See its [README](browser-extension/README.md).

```bash
cd browser-extension
npm ci
npm run start        # development build with watch
npm run build        # production build into dist/
npm run lint         # web-ext lint on dist/
```

Load `dist/` as an unpacked extension in Chrome, or run `npx web-ext run --source-dir=dist` for Firefox. When releasing, bump `version` in both `package.json` and `public/manifest.json` — CI fails if they differ.

## Pull Request

🎉 Now that you're ready to submit your code for merging, there are some points to keep in mind.

- Fill your PR description template accordingly.
  - Have an appropriate title and description.
  - Include relevant screenshots/gifs.

- If your PR fixes some issue, be sure to add this line with the issue **in the body** of the Pull Request description.

```text
Fixes #00000
```

- If your PR is referencing an issue

```text
Refs #00000
```

- Ensure that "Allow edits from maintainers" option is checked.

## Community

Need help on a solution from fellow contributors or want to discuss about a feature/issue?

Join our [Discord](https://responsively.app/join-discord)!
