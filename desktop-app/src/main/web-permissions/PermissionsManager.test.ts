// @vitest-environment node
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

const handlers = new Map<string, (event: unknown, arg: unknown) => unknown>();
const removeHandler = vi.fn((channel: string) => handlers.delete(channel));

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (event: unknown, arg: unknown) => unknown) => {
      if (handlers.has(channel)) {
        throw new Error(`Attempted to register a second handler for '${channel}'`);
      }
      handlers.set(channel, handler);
    },
    removeHandler: (channel: string) => removeHandler(channel),
  },
  session: {defaultSession: {clearStorageData: vi.fn(() => Promise.resolve())}},
  BrowserWindow: class {},
}));

const storeData: Record<string, unknown> = {webPermissions: []};
vi.mock('../../store', () => ({
  default: {
    get: (key: string) => storeData[key],
    set: (key: string, value: unknown) => {
      storeData[key] = value;
    },
  },
}));

import {IPC_MAIN_CHANNELS} from '../../common/constants';

import PermissionsManager, {PERMISSION_STATE, isPermissionState} from './PermissionsManager';

const makeWindow = () => {
  const send = vi.fn();
  return {
    send,
    window: {isDestroyed: () => false, webContents: {send}} as never,
  };
};

const respond = (origin: string, permission: string, allow: unknown) =>
  handlers.get(IPC_MAIN_CHANNELS.PERMISSION_RESPONSE)?.(
    {},
    {permissionRequest: {requestingOrigin: origin, permission}, allow}
  );

beforeEach(() => {
  handlers.clear();
  storeData.webPermissions = [];
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('PermissionsManager', () => {
  it('can be constructed twice without throwing on the duplicate handler', () => {
    const {window} = makeWindow();

    new PermissionsManager(() => window);
    expect(() => new PermissionsManager(() => window)).not.toThrow();
    expect(removeHandler).toHaveBeenCalledWith(IPC_MAIN_CHANNELS.PERMISSION_RESPONSE);
  });

  it('prompts once and resolves every pending request with the answer', () => {
    const {window, send} = makeWindow();
    const manager = new PermissionsManager(() => window);
    const first = vi.fn();
    const second = vi.fn();
    manager.requestPermission('https://a.test', 'geolocation', first);
    manager.requestPermission('https://a.test', 'geolocation', second);
    expect(send).toHaveBeenCalledTimes(1);

    respond('https://a.test', 'geolocation', true);
    expect(first).toHaveBeenCalledWith(true);
    expect(second).toHaveBeenCalledWith(true);
    expect(manager.getPermissionState('https://a.test', 'geolocation')).toBe(
      PERMISSION_STATE.GRANTED
    );
  });

  it('denies an unanswered prompt after the timeout without persisting it', () => {
    const {window} = makeWindow();
    const manager = new PermissionsManager(() => window, 1_000);
    const callback = vi.fn();
    manager.requestPermission('https://a.test', 'notifications', callback);
    vi.advanceTimersByTime(1_000);
    expect(callback).toHaveBeenCalledWith(false);
    expect(manager.getPermissionState('https://a.test', 'notifications')).toBe(
      PERMISSION_STATE.UNKNOWN
    );
    expect(storeData.webPermissions).toEqual([]);
  });

  it('denies immediately when there is no window to show the prompt', () => {
    const manager = new PermissionsManager(() => null);
    const callback = vi.fn();
    manager.requestPermission('https://a.test', 'geolocation', callback);
    expect(callback).toHaveBeenCalledWith(false);
  });

  it('denyAllPending settles every outstanding prompt', () => {
    const {window} = makeWindow();
    const manager = new PermissionsManager(() => window);
    const callback = vi.fn();
    manager.requestPermission('https://a.test', 'geolocation', callback);
    manager.denyAllPending();
    expect(callback).toHaveBeenCalledWith(false);
    expect(manager.getPermissionState('https://a.test', 'geolocation')).toBe(
      PERMISSION_STATE.UNKNOWN
    );
  });

  it('grants a combined camera+microphone request only when both are granted', () => {
    const {window} = makeWindow();
    const manager = new PermissionsManager(() => window);
    const callback = vi.fn();
    manager.requestPermissions('https://a.test', ['camera', 'microphone'], callback);
    respond('https://a.test', 'camera', true);
    expect(callback).not.toHaveBeenCalled();
    respond('https://a.test', 'microphone', false);
    expect(callback).toHaveBeenCalledWith(false);
  });

  it('ignores malformed responses from the renderer', () => {
    const {window} = makeWindow();
    const manager = new PermissionsManager(() => window);
    const callback = vi.fn();
    manager.requestPermission('https://a.test', 'geolocation', callback);
    respond('https://a.test', 'geolocation', 'yes');
    handlers.get(IPC_MAIN_CHANNELS.PERMISSION_RESPONSE)?.({}, null);
    expect(callback).not.toHaveBeenCalled();
  });
});

describe('isPermissionState', () => {
  it('accepts only known states', () => {
    expect(isPermissionState('GRANTED')).toBe(true);
    expect(isPermissionState('granted')).toBe(false);
    expect(isPermissionState(undefined)).toBe(false);
  });
});
