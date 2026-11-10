import {app, BrowserWindow, session, ipcMain} from 'electron';
import PermissionsManager, {isPermissionState, PERMISSION_STATE} from './PermissionsManager';
import {checkKeysFor, originOf, requestKeysFor} from './permission-mapping';
import {IPC_MAIN_CHANNELS} from '../../common/constants';
import store from '../../store';

// Wired once per process; the getter keeps permission prompts working across
// macOS window close/recreate.
export const WebPermissionHandlers = (getMainWindow: () => BrowserWindow | null) => {
  const permissionsManager = new PermissionsManager(getMainWindow);
  return {
    init: () => {
      session.defaultSession.setPermissionRequestHandler(
        (webContents, permission, callback, details) => {
          // The requesting frame's URL, not the top-level page: a cross-origin
          // iframe must not inherit the embedding site's grants.
          const origin = originOf(details?.requestingUrl) ?? originOf(webContents.getURL());
          if (origin === null) {
            callback(false);
            return;
          }
          const mediaTypes =
            details !== undefined && 'mediaTypes' in details ? details.mediaTypes : undefined;
          permissionsManager.requestPermissions(
            origin,
            requestKeysFor(permission, mediaTypes),
            callback
          );
        }
      );

      session.defaultSession.setPermissionCheckHandler(
        (_webContents, permission, requestingOrigin, details) => {
          const origin = originOf(requestingOrigin);
          if (origin === null) {
            return false;
          }
          return checkKeysFor(permission, details?.mediaType).every(
            (key) => permissionsManager.getPermissionState(origin, key) === PERMISSION_STATE.GRANTED
          );
        }
      );

      // Prompts are answered in the main window; when it goes away, pending
      // requests are denied instead of hanging the page forever.
      app.on('browser-window-created', (_event, window) => {
        window.once('closed', () => {
          const current = getMainWindow();
          if (current === null || current === window) {
            permissionsManager.denyAllPending();
          }
        });
      });

      session.defaultSession.webRequest.onBeforeSendHeaders(
        {
          urls: ['<all_urls>'],
        },
        (details, callback) => {
          const acceptLanguage = store.get('userPreferences.webRequestHeaderAcceptLanguage');
          if (acceptLanguage != null && acceptLanguage !== '') {
            details.requestHeaders['Accept-Language'] = acceptLanguage;
          }
          callback({requestHeaders: details.requestHeaders});
        }
      );

      // Add IPC handlers for site permissions management
      ipcMain.handle(IPC_MAIN_CHANNELS.GET_SITE_PERMISSIONS, (_event, origin: unknown) => {
        return typeof origin === 'string' ? permissionsManager.getSitePermissions(origin) : [];
      });

      ipcMain.handle(IPC_MAIN_CHANNELS.UPDATE_SITE_PERMISSION, (_event, payload: unknown) => {
        const {origin, type, state} = (payload ?? {}) as Record<string, unknown>;
        if (typeof origin !== 'string' || typeof type !== 'string' || !isPermissionState(state)) {
          return false;
        }
        permissionsManager.updateSitePermission(origin, type, state);
        return true;
      });

      ipcMain.handle(IPC_MAIN_CHANNELS.CLEAR_SITE_PERMISSIONS, (_event, origin: unknown) => {
        if (typeof origin !== 'string') {
          return false;
        }
        permissionsManager.clearSitePermissions(origin);
        return true;
      });
    },
  };
};
