import {describe, expect, it} from 'vitest';
import {checkKeysFor, originOf, requestKeysFor} from './permission-mapping';

describe('originOf', () => {
  it('returns the origin of web URLs', () => {
    expect(originOf('https://example.com/a?b=1')).toBe('https://example.com');
    expect(originOf('http://localhost:3000/x')).toBe('http://localhost:3000');
  });

  it('returns null for opaque, empty or invalid URLs', () => {
    expect(originOf('about:blank')).toBeNull();
    expect(originOf('data:text/html,hi')).toBeNull();
    expect(originOf('')).toBeNull();
    expect(originOf(undefined)).toBeNull();
    expect(originOf('not a url')).toBeNull();
  });
});

describe('requestKeysFor', () => {
  it('maps Electron media requests to camera / microphone', () => {
    expect(requestKeysFor('media', ['video'])).toEqual(['camera']);
    expect(requestKeysFor('media', ['audio'])).toEqual(['microphone']);
    expect(requestKeysFor('media', ['video', 'audio'])).toEqual(['camera', 'microphone']);
    expect(requestKeysFor('media', [])).toEqual(['camera', 'microphone']);
  });

  it('passes other permissions through', () => {
    expect(requestKeysFor('geolocation')).toEqual(['geolocation']);
  });
});

describe('checkKeysFor', () => {
  it('maps media checks by media type', () => {
    expect(checkKeysFor('media', 'video')).toEqual(['camera']);
    expect(checkKeysFor('media', 'audio')).toEqual(['microphone']);
    expect(checkKeysFor('media', 'unknown')).toEqual(['camera', 'microphone']);
    expect(checkKeysFor('notifications')).toEqual(['notifications']);
  });
});
