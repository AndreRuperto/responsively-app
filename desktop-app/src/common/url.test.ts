import {describe, expect, it} from 'vitest';
import {
  hasExplicitScheme,
  isLocalHostname,
  isPreviewableUrl,
  isSafeExternalUrl,
  withDefaultProtocol,
} from './url';

describe('withDefaultProtocol', () => {
  it('prepends https for public hosts', () => {
    expect(withDefaultProtocol('example.com')).toBe('https://example.com');
    expect(withDefaultProtocol('  example.com/path ')).toBe('https://example.com/path');
    expect(withDefaultProtocol('example.com:8080')).toBe('https://example.com:8080');
  });

  it('prepends http for local development hosts', () => {
    expect(withDefaultProtocol('localhost:3000')).toBe('http://localhost:3000');
    expect(withDefaultProtocol('127.0.0.1:8080/x')).toBe('http://127.0.0.1:8080/x');
    expect(withDefaultProtocol('app.localhost')).toBe('http://app.localhost');
    expect(withDefaultProtocol('[::1]:3000')).toBe('http://[::1]:3000');
  });

  it('does not treat hosts that merely contain "localhost" as local', () => {
    expect(withDefaultProtocol('mylocalhost.com')).toBe('https://mylocalhost.com');
    expect(withDefaultProtocol('example.com/?next=localhost')).toBe(
      'https://example.com/?next=localhost'
    );
  });

  it('keeps inputs that already have a scheme', () => {
    expect(withDefaultProtocol('http://example.com')).toBe('http://example.com');
    expect(withDefaultProtocol('file:///tmp/a.html')).toBe('file:///tmp/a.html');
    expect(withDefaultProtocol('')).toBe('');
  });
});

describe('scheme helpers', () => {
  it('detects explicit schemes but not host:port', () => {
    expect(hasExplicitScheme('mailto:a@b.c')).toBe(true);
    expect(hasExplicitScheme('localhost:3000')).toBe(false);
  });

  it('classifies local hostnames', () => {
    expect(isLocalHostname('LOCALHOST')).toBe(true);
    expect(isLocalHostname('127.10.0.1')).toBe(true);
    expect(isLocalHostname('localhost.evil.com')).toBe(false);
  });

  it('allowlists preview and external schemes', () => {
    expect(isPreviewableUrl('file:///a.html')).toBe(true);
    expect(isPreviewableUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeExternalUrl('mailto:a@b.c')).toBe(true);
    expect(isSafeExternalUrl('file:///etc/passwd')).toBe(false);
    expect(isSafeExternalUrl('smb://host/share')).toBe(false);
    expect(isSafeExternalUrl(42)).toBe(false);
  });
});
