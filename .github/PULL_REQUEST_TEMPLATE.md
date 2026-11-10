# ✨ Pull Request

### 📓 Referenced Issue

<!-- Please link the related issue. Use # before the issue number and use the verbs 'fixes', 'resolves' to auto-link it, for eg, Fixes: #&lt;issue-number&gt; -->

### ℹ️ About the PR

<!-- Please provide a description of your solution if it is not clear in the related issue or if the PR has a breaking change. If there is an interesting topic to discuss or you have questions or there is an issue with electron or another library that you have used. -->

### 🖼️ Testing Scenarios / Screenshots

<!-- Please include screenshots or gif to showcase the final output. Also, try to explain the testing you did to validate your change.  -->

### ✅ Checklist

<!-- Tick what applies; strike through or remove items that don't. Commands run from desktop-app/ unless noted. -->

- [ ] `yarn lint` passes
- [ ] `yarn typecheck` passes
- [ ] `yarn test` (unit) passes, and new behavior has unit tests
- [ ] `yarn test:e2e` passes (for UI, IPC, webview or MCP changes)
- [ ] `npm test` in `responsively-mcp/` passes (if the MCP bootstrap changed)
- [ ] `npm run build && npm run lint` in `browser-extension/` passes (if the extension changed)
- [ ] Docs / README updated where behavior changed
- [ ] `desktop-app/CHANGELOG.md` updated under "Unreleased" for user-facing changes
