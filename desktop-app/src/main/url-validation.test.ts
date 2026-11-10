import {describe, expect, it} from 'vitest';
import {
  findUrlArgument,
  isBrowserSyncUrl,
  isOpenableUrl,
  normalizeProtocolUrl,
} from './url-validation';

describe('isOpenableUrl', () => {
  it('accepts http, https and file URLs', () => {
    expect(isOpenableUrl('http://example.com')).toBe(true);
    expect(isOpenableUrl('https://example.com/path?q=1')).toBe(true);
    expect(isOpenableUrl('file:///Users/me/index.html')).toBe(true);
  });

  it('rejects other schemes', () => {
    expect(isOpenableUrl('javascript:alert(1)')).toBe(false);
    expect(isOpenableUrl('chrome://settings')).toBe(false);
    expect(isOpenableUrl('smb://server/share')).toBe(false);
    expect(isOpenableUrl('responsively://https://example.com')).toBe(false);
  });

  it('rejects non-URLs and empty input', () => {
    expect(isOpenableUrl('not a url')).toBe(false);
    expect(isOpenableUrl('')).toBe(false);
    expect(isOpenableUrl(undefined)).toBe(false);
  });

  it('does not memoize across calls', () => {
    expect(isOpenableUrl('https://example.com')).toBe(true);
    expect(isOpenableUrl('garbage')).toBe(false);
    expect(isOpenableUrl('https://example.com')).toBe(true);
  });
});

describe('normalizeProtocolUrl', () => {
  it('strips the responsively:// prefix', () => {
    expect(normalizeProtocolUrl('responsively://https://example.com/a')).toBe(
      'https://example.com/a'
    );
  });

  it('restores the colon the browser extension drops', () => {
    expect(normalizeProtocolUrl('responsively://https//example.com')).toBe('https://example.com');
  });

  it('leaves plain URLs alone', () => {
    expect(normalizeProtocolUrl('https://example.com')).toBe('https://example.com');
  });
});

describe('findUrlArgument', () => {
  it('finds deep links and web/file URLs in argv', () => {
    expect(findUrlArgument(['app.exe', '--flag', 'responsively://https://a.b'])).toBe(
      'responsively://https://a.b'
    );
    expect(findUrlArgument(['app.exe', 'file:///tmp/x.html'])).toBe('file:///tmp/x.html');
    expect(findUrlArgument(['app.exe', 'javascript:alert(1)'])).toBeUndefined();
  });
});

describe('isBrowserSyncUrl', () => {
  const host = 'localhost:12719';

  it('matches only the exact BrowserSync origin over https', () => {
    expect(isBrowserSyncUrl('https://localhost:12719/browser-sync/x.js', host)).toBe(true);
    expect(isBrowserSyncUrl('http://localhost:12719/', host)).toBe(false);
    expect(isBrowserSyncUrl('https://localhost:12720/', host)).toBe(false);
  });

  it('is not fooled by the host appearing elsewhere in the URL', () => {
    expect(isBrowserSyncUrl('https://evil.example/?x=localhost:12719', host)).toBe(false);
    expect(isBrowserSyncUrl('https://localhost:12719.evil.example/', host)).toBe(false);
    expect(isBrowserSyncUrl('https://user@evil.example/localhost:12719', host)).toBe(false);
    expect(isBrowserSyncUrl('not a url', host)).toBe(false);
  });
});
