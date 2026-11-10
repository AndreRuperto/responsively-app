import {app, ipcMain, shell} from 'electron';
import path from 'path';
import {IPC_MAIN_CHANNELS} from '../../common/constants';
import store, {isRendererStoreKey} from '../../store';
import log from '../logging';
import {isSafeExternalUrl} from '../../common/url';

export interface AppMetaResponse {
  appVersion: string;
  webviewPreloadPath: string;
  isE2E: boolean;
  platform: NodeJS.Platform;
}

/** Absolute path of the preload script every preview <webview> must use. */
export const getWebviewPreloadPath = (): string => {
  const isBuiltApp = app.isPackaged || process.env.E2E_TEST === 'true';
  return isBuiltApp
    ? path.join(__dirname, 'preload-webview.js')
    : path.join(__dirname, '../../../.erb/dll/preload-webview.js');
};

export const initAppMetaHandlers = () => {
  ipcMain.handle(IPC_MAIN_CHANNELS.APP_META, async (): Promise<AppMetaResponse> => {
    return {
      webviewPreloadPath: getWebviewPreloadPath(),
      appVersion: app.getVersion(),
      isE2E: process.env.E2E_TEST === 'true',
      platform: process.platform,
    };
  });

  ipcMain.on(IPC_MAIN_CHANNELS.ELECTRON_STORE_GET, (event, val) => {
    if (!isRendererStoreKey(val)) {
      log.warn('[store-bridge] blocked read of key', val);
      event.returnValue = undefined;
      return;
    }
    event.returnValue = store.get(val);
  });
  ipcMain.on(IPC_MAIN_CHANNELS.ELECTRON_STORE_SET, (_, key, val) => {
    if (!isRendererStoreKey(key)) {
      log.warn('[store-bridge] blocked write to key', key);
      return;
    }
    try {
      store.set(key, val);
    } catch (error) {
      // A schema-invalid value must not take down the main process.
      log.warn('[store-bridge] rejected write', key, error);
    }
  });

  ipcMain.on(IPC_MAIN_CHANNELS.OPEN_EXTERNAL, async (_, {url}) => {
    if (!isSafeExternalUrl(url)) {
      log.warn('[open-external] blocked url', url);
      return;
    }
    log.info('Opening external url', url);
    shell.openExternal(url);
  });
};
