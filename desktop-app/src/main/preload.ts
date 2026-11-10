/* eslint-disable @typescript-eslint/no-explicit-any -- the store bridge is intentionally untyped */
import {Channels, IPC_MAIN_CHANNELS} from 'common/constants';
import {contextBridge, ipcRenderer, IpcRendererEvent} from 'electron';

// The Channels type only exists at compile time. Enforce the same allowlist
// at runtime so script running in the renderer (e.g. after an XSS) cannot
// reach IPC handlers that were never meant to be exposed.
const ALLOWED_CHANNELS: ReadonlySet<string> = new Set(Object.values(IPC_MAIN_CHANNELS));

const assertChannel = (channel: unknown): Channels => {
  if (typeof channel !== 'string' || !ALLOWED_CHANNELS.has(channel)) {
    throw new Error(`Blocked IPC channel: ${String(channel)}`);
  }
  return channel as Channels;
};

contextBridge.exposeInMainWorld('electron', {
  ipcRenderer: {
    sendMessage<T>(channel: Channels, args: T[]) {
      ipcRenderer.send(assertChannel(channel), args);
    },
    /** Subscribes and returns the unsubscribe function — the only way to remove the listener. */
    on<T>(channel: Channels, func: (...args: T[]) => void) {
      const allowed = assertChannel(channel);
      const subscription = (_event: IpcRendererEvent, ...args: T[]) => func(...args);
      ipcRenderer.on(allowed, subscription);

      return () => {
        ipcRenderer.removeListener(allowed, subscription);
      };
    },
    once<T>(channel: Channels, func: (...args: T[]) => void) {
      ipcRenderer.once(assertChannel(channel), (_event, ...args) => func(...args));
    },
    invoke<T, P>(channel: Channels, ...args: T[]): Promise<P> {
      return ipcRenderer.invoke(assertChannel(channel), ...args);
    },
    removeAllListeners(channel: Channels) {
      ipcRenderer.removeAllListeners(assertChannel(channel));
    },
  },
  store: {
    get(val: any) {
      return ipcRenderer.sendSync(IPC_MAIN_CHANNELS.ELECTRON_STORE_GET, val);
    },
    set(property: string, val: any) {
      ipcRenderer.send(IPC_MAIN_CHANNELS.ELECTRON_STORE_SET, property, val);
    },
    // Other method you want to add like has(), reset(), etc.
  },
});

window.onerror = function (errorMsg, url, lineNumber) {
  console.error(`Unhandled error: ${errorMsg} ${url} ${lineNumber}`);
};
