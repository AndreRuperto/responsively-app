// @vitest-environment node
import path from 'path';
import {pathToFileURL} from 'url';
import {describe, expect, it, vi} from 'vitest';

vi.mock('../store', () => ({default: {get: vi.fn()}}));
vi.mock('./logging', () => ({default: {warn: vi.fn()}}));

import {enforceGuestWebPreferences} from './webview-registry';

const expected = path.resolve('app', 'dist', 'preload-webview.js');

describe('enforceGuestWebPreferences', () => {
  it('forces safe guest settings whatever the tag asked for', () => {
    const prefs: Electron.WebPreferences = {
      nodeIntegration: true,
      nodeIntegrationInSubFrames: true,
      contextIsolation: false,
      sandbox: false,
      webSecurity: false,
      allowRunningInsecureContent: true,
    };
    enforceGuestWebPreferences(prefs, expected);
    expect(prefs).toMatchObject({
      nodeIntegration: false,
      nodeIntegrationInSubFrames: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    });
  });

  it('keeps the app preload given as a path or a file URL', () => {
    const asPath: Electron.WebPreferences = {preload: expected};
    expect(enforceGuestWebPreferences(asPath, expected)).toEqual({});
    expect(asPath.preload).toBe(expected);

    const asUrl: Electron.WebPreferences = {preload: pathToFileURL(expected).href};
    expect(enforceGuestWebPreferences(asUrl, expected)).toEqual({});
    expect(asUrl.preload).toBeDefined();
  });

  it('strips any other preload, even one with a look-alike name', () => {
    const lookAlike = path.resolve('evil', 'preload-webview.js');
    const prefs: Electron.WebPreferences = {preload: lookAlike};
    expect(enforceGuestWebPreferences(prefs, expected)).toEqual({blockedPreload: lookAlike});
    expect(prefs.preload).toBeUndefined();
  });
});
