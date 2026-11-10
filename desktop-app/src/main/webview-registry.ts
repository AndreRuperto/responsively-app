import {WebContents, WebPreferences} from 'electron';
import path from 'path';
import {fileURLToPath} from 'url';
import {matchShortcut, ShortcutChannel} from '../common/shortcuts';
import store from '../store';
import log from './logging';
import {decidePopupAction, PopupBehavior} from './popup-policy';

// Guest webContents ids tracked straight from did-attach-webview, so the set
// cannot be spoofed through IPC. IPC handlers that take a webContentsId must
// validate against it — otherwise a caller could aim executeJavaScript /
// loadURL / clearStorageData at any webContents, including the app shell.
const registeredWebviewIds = new Set<number>();

export const isRegisteredWebview = (webContentsId: number): boolean =>
  registeredWebviewIds.has(webContentsId);

const toComparablePath = (value: string): string => {
  let filePath = value;
  if (value.startsWith('file:')) {
    try {
      filePath = fileURLToPath(value);
    } catch {
      filePath = value.replace(/^file:\/\//, '');
    }
  }
  const resolved = path.resolve(filePath);
  return process.platform === 'win32' || process.platform === 'darwin'
    ? resolved.toLowerCase()
    : resolved;
};

/**
 * Forces safe guest webPreferences regardless of what attributes the
 * <webview> tag carried, and keeps only the app's own preload script (exact
 * path match — a substring test would accept any file named like it).
 */
export const enforceGuestWebPreferences = (
  webPreferences: WebPreferences,
  expectedPreloadPath: string
): {blockedPreload?: string} => {
  webPreferences.nodeIntegration = false;
  webPreferences.nodeIntegrationInSubFrames = false;
  webPreferences.contextIsolation = true;
  webPreferences.sandbox = true;
  webPreferences.webSecurity = true;
  webPreferences.allowRunningInsecureContent = false;
  const preload = webPreferences.preload ?? '';
  if (preload !== '' && toComparablePath(preload) !== toComparablePath(expectedPreloadPath)) {
    delete webPreferences.preload;
    return {blockedPreload: preload};
  }
  return {};
};

export interface WebviewSecurityDeps {
  /** Absolute path of the only preload script guests may run. */
  webviewPreloadPath: string;
  openInPreview: (url: string) => void;
  openExternal: (url: string) => void;
  /** Routes an app shortcut typed inside a preview back to the renderer. */
  onShortcut: (channel: ShortcutChannel) => void;
}

// Event mirroring replays a popup-triggering click in every preview, so one
// user click surfaces one window.open per device. Collapse identical URLs
// arriving within this window to a single action (one browser tab, not N).
const POPUP_DEDUP_WINDOW_MS = 500;
let lastPopup: {url: string; ts: number} | null = null;

const isDuplicatePopup = (url: string): boolean => {
  const now = Date.now();
  if (lastPopup !== null && lastPopup.url === url && now - lastPopup.ts < POPUP_DEDUP_WINDOW_MS) {
    return true;
  }
  lastPopup = {url, ts: now};
  return false;
};

/**
 * Per-window guest wiring: registers every attached <webview>, enforces safe
 * webPreferences before attach, and routes window.open / target=_blank out of
 * guests according to the user's popup setting (previews get `allowpopups`,
 * but a guest window itself must never spawn).
 */
export const wireWebviewSecurity = (hostContents: WebContents, deps: WebviewSecurityDeps) => {
  hostContents.on('will-attach-webview', (_event, webPreferences) => {
    const {blockedPreload} = enforceGuestWebPreferences(webPreferences, deps.webviewPreloadPath);
    if (blockedPreload !== undefined) {
      log.warn('[webview] blocked unexpected preload script', blockedPreload);
    }
  });

  hostContents.on('did-attach-webview', (_event, guestContents) => {
    const {id} = guestContents;
    registeredWebviewIds.add(id);
    guestContents.once('destroyed', () => {
      registeredWebviewIds.delete(id);
    });

    // Keystrokes that land inside a guest never reach the renderer's own
    // handlers, which is why app shortcuts died whenever a preview had focus
    // (#1175). The main process sees them first, so match and forward here.
    guestContents.on('before-input-event', (event, input) => {
      if (input.type !== 'keyDown') {
        return;
      }
      const channel = matchShortcut(input, process.platform);
      if (channel === null) {
        return;
      }
      event.preventDefault();
      deps.onShortcut(channel);
    });

    guestContents.setWindowOpenHandler((details) => {
      if (isDuplicatePopup(details.url)) {
        return {action: 'deny'};
      }
      const behavior = (store.get('userPreferences.popupBehavior') ??
        'in-preview') as PopupBehavior;
      const action = decidePopupAction(details.url, behavior);
      if (action.kind === 'in-preview') {
        deps.openInPreview(action.url);
      } else if (action.kind === 'external') {
        deps.openExternal(action.url);
      } else {
        log.info('[webview] blocked popup', details.url);
      }
      return {action: 'deny'};
    });
  });
};
