import {BrowserWindow, ipcMain, session} from 'electron';
import {IPC_MAIN_CHANNELS} from '../../common/constants';
import store from '../../store';

export interface PermissionRequestArg {
  permission: string;
  requestingOrigin: string;
}

export interface PermissionResponseArg {
  permissionRequest: PermissionRequestArg;
  allow: boolean;
}

export const PERMISSION_STATE = {
  GRANTED: 'GRANTED',
  DENIED: 'DENIED',
  PROMPT: 'PROMPT',
  UNKNOWN: 'UNKNOWN',
} as const;

type PermissionState = (typeof PERMISSION_STATE)[keyof typeof PERMISSION_STATE];

export const isPermissionState = (value: unknown): value is PermissionState =>
  typeof value === 'string' && Object.values<string>(PERMISSION_STATE).includes(value);

/** An unanswered prompt is denied (not persisted) after this long. */
export const PERMISSION_PROMPT_TIMEOUT_MS = 60_000;

interface PersistedPermission {
  origin: string;
  permissions: {
    type: string;
    status: PermissionState;
  }[];
}

type PermissionRecords = Record<string, PermissionState>;

type PermissionCallback = (permissionGranted: boolean) => void;

const loadPermissions = () => {
  const permissions = (store.get('webPermissions') as PersistedPermission[])
    .map(({origin, permissions: permissionRecords}) => {
      return {
        origin,
        permissions: permissionRecords.reduce((acc, {type, status}) => {
          acc[type] = status;
          return acc;
        }, {} as PermissionRecords),
      };
    })
    .reduce(
      (acc, {origin, permissions: permissionRecords}) => {
        acc[origin] = permissionRecords;
        return acc;
      },
      {} as Record<string, PermissionRecords>
    );

  return permissions;
};

const savePermissions = (permissions: Record<string, PermissionRecords>) => {
  const persistedPermissions = Object.entries(permissions).map(([origin, permissionRecords]) => {
    return {
      origin,
      permissions: Object.entries(permissionRecords)
        .filter(([, status]) => {
          return status === PERMISSION_STATE.GRANTED || status === PERMISSION_STATE.DENIED;
        })
        .map(([type, status]) => {
          return {
            type,
            status,
          };
        }),
    };
  });
  store.set('webPermissions', persistedPermissions);
};

class PermissionsManager {
  permissions: Record<string, PermissionRecords>;

  callbacks: Record<string, PermissionCallback[]> = {};

  timers: Record<string, ReturnType<typeof setTimeout>> = {};

  getMainWindow: () => BrowserWindow | null;

  promptTimeoutMs: number;

  constructor(
    getMainWindow: () => BrowserWindow | null,
    promptTimeoutMs: number = PERMISSION_PROMPT_TIMEOUT_MS
  ) {
    this.getMainWindow = getMainWindow;
    this.promptTimeoutMs = promptTimeoutMs;
    this.permissions = loadPermissions();
    const handler = (_event: Electron.IpcMainInvokeEvent, arg: PermissionResponseArg) => {
      const request = arg?.permissionRequest;
      if (
        typeof request?.requestingOrigin !== 'string' ||
        typeof request?.permission !== 'string' ||
        typeof arg.allow !== 'boolean'
      ) {
        return;
      }
      this.setPermissionState(
        request.requestingOrigin,
        request.permission,
        arg.allow ? PERMISSION_STATE.GRANTED : PERMISSION_STATE.DENIED
      );
      this.settle(`${request.requestingOrigin}-${request.permission}`, arg.allow);
    };
    // ipcMain.listeners() does not see invoke handlers; replacing the handler
    // keeps exactly one registered even if a second manager is constructed.
    ipcMain.removeHandler(IPC_MAIN_CHANNELS.PERMISSION_RESPONSE);
    ipcMain.handle(IPC_MAIN_CHANNELS.PERMISSION_RESPONSE, handler);
  }

  /** Resolves every pending callback for `key` and clears its timeout. */
  private settle(key: string, allow: boolean) {
    clearTimeout(this.timers[key]);
    delete this.timers[key];
    const callbacks = this.callbacks[key] ?? [];
    this.callbacks[key] = [];
    callbacks.forEach((callback) => callback(allow));
  }

  /** Denies every pending request, e.g. when the window that shows prompts goes away. */
  denyAllPending() {
    Object.keys(this.callbacks).forEach((key) => this.settle(key, false));
    Object.values(this.permissions).forEach((records) => {
      Object.keys(records).forEach((type) => {
        if (records[type] === PERMISSION_STATE.PROMPT) {
          records[type] = PERMISSION_STATE.UNKNOWN;
        }
      });
    });
  }

  /**
   * Requests several keys at once (camera + microphone for one getUserMedia
   * call). Grants only if every key is granted.
   */
  requestPermissions(origin: string, types: string[], callback: PermissionCallback): void {
    let remaining = types.length;
    let allGranted = true;
    if (remaining === 0) {
      callback(false);
      return;
    }
    types.forEach((type) => {
      this.requestPermission(origin, type, (granted) => {
        allGranted = allGranted && granted;
        remaining -= 1;
        if (remaining === 0) {
          callback(allGranted);
        }
      });
    });
  }

  getPermissionState(origin: string, type: string): PermissionState {
    const permissions = this.permissions[origin];
    return permissions ? permissions[type] : PERMISSION_STATE.UNKNOWN;
  }

  setPermissionState(origin: string, type: string, state: PermissionState) {
    const permissions = this.permissions[origin];
    if (permissions) {
      permissions[type] = state;
    } else {
      this.permissions[origin] = {
        [type]: state,
      };
    }
    savePermissions(this.permissions);

    this.getMainWindow()?.webContents.send(IPC_MAIN_CHANNELS.PERMISSION_UPDATED, {
      origin,
      type,
      state,
    });
  }

  requestPermission(origin: string, type: string, callback: PermissionCallback): void {
    this.permissions[origin] = this.permissions[origin] || {};
    const currentState = this.permissions[origin][type];

    const key = `${origin}-${type}`;
    let callbacks = this.callbacks[key];
    if (callbacks === undefined) {
      callbacks = [];
      this.callbacks[key] = callbacks;
    }

    // If permission is explicitly granted, allow immediately
    if (currentState === PERMISSION_STATE.GRANTED) {
      callback(true);
      return;
    }

    // If permission is explicitly denied, block immediately
    if (currentState === PERMISSION_STATE.DENIED) {
      callback(false);
      return;
    }

    // For PROMPT or UNKNOWN states, show permission dialog
    // Set to PROMPT state to indicate it's requesting
    const mainWindow = this.getMainWindow();
    if (mainWindow === null || mainWindow.isDestroyed()) {
      // Nobody can answer the prompt.
      callback(false);
      return;
    }

    if (currentState !== PERMISSION_STATE.PROMPT) {
      this.permissions[origin][type] = PERMISSION_STATE.PROMPT;
    }

    callbacks.push(callback);

    // Only show dialog if no other requests are pending for this permission
    if (callbacks.length === 1) {
      mainWindow.webContents.send(IPC_MAIN_CHANNELS.PERMISSION_REQUEST, {
        permission: type,
        requestingOrigin: origin,
      });
      // A dismissed or never-answered prompt must not leave the page hanging.
      this.timers[key] = setTimeout(() => {
        if (this.permissions[origin]?.[type] === PERMISSION_STATE.PROMPT) {
          this.permissions[origin][type] = PERMISSION_STATE.UNKNOWN;
        }
        this.settle(key, false);
      }, this.promptTimeoutMs);
    }
  }

  getSitePermissions(origin: string) {
    const permissions = this.permissions[origin] || {};
    const commonPermissions = [
      {type: 'camera', displayName: 'Camera', icon: 'mdi:camera'},
      {type: 'microphone', displayName: 'Microphone', icon: 'mdi:microphone'},
      {type: 'geolocation', displayName: 'Location', icon: 'mdi:map-marker'},
      {type: 'notifications', displayName: 'Notifications', icon: 'mdi:bell'},
      {
        type: 'clipboard-read',
        displayName: 'Clipboard',
        icon: 'mdi:content-paste',
      },
      {type: 'fullscreen', displayName: 'Fullscreen', icon: 'mdi:fullscreen'},
      {type: 'midi', displayName: 'MIDI Devices', icon: 'mdi:piano'},
      {
        type: 'pointerLock',
        displayName: 'Pointer Lock',
        icon: 'mdi:cursor-move',
      },
    ];

    return commonPermissions.map((permission) => ({
      ...permission,
      state: permissions[permission.type] || PERMISSION_STATE.UNKNOWN,
    }));
  }

  updateSitePermission(origin: string, type: string, state: PermissionState) {
    // If changing to PROMPT state, clear any cached permission decisions in the session
    if (state === PERMISSION_STATE.PROMPT) {
      // Clear storage data for this origin to ensure fresh permission requests
      session.defaultSession
        .clearStorageData({
          origin,
          storages: [],
        })
        .catch((e) => {
          console.error('Failed to clear storage data for origin:', origin, e);
        });
    }

    this.setPermissionState(origin, type, state);
  }

  clearSitePermissions(origin: string) {
    const permissions = this.permissions[origin];
    if (permissions) {
      // Clear storage data for this origin to ensure fresh permission requests
      session.defaultSession
        .clearStorageData({
          origin,
          storages: [],
        })
        .catch((e) => {
          console.error('Failed to clear storage data for origin:', origin, e);
        });

      // Notify about each permission being cleared (reset to UNKNOWN)
      Object.keys(permissions).forEach((type) => {
        this.getMainWindow()?.webContents.send(IPC_MAIN_CHANNELS.PERMISSION_UPDATED, {
          origin,
          type,
          state: PERMISSION_STATE.UNKNOWN,
        });
      });
    }

    delete this.permissions[origin];
    savePermissions(this.permissions);
  }
}

export default PermissionsManager;
