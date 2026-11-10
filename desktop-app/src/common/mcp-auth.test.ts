// @vitest-environment node
import fs from 'fs';
import os from 'os';
import path from 'path';
import {afterEach, describe, expect, it} from 'vitest';
import {
  MCP_TOKEN_ENV_VAR,
  MCP_TOKEN_FILENAME,
  getOrCreateMcpToken,
  isAuthorizedRequest,
  readMcpToken,
} from './mcp-auth';

const dirs: string[] = [];
const tempDir = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-auth-'));
  dirs.push(dir);
  return dir;
};

afterEach(() => {
  dirs.splice(0).forEach((dir) => fs.rmSync(dir, {recursive: true, force: true}));
});

describe('mcp auth token', () => {
  it('creates a token once and reuses it', () => {
    const dir = tempDir();
    const first = getOrCreateMcpToken(dir, {});
    expect(first.length).toBeGreaterThanOrEqual(32);
    expect(getOrCreateMcpToken(dir, {})).toBe(first);
    expect(readMcpToken(dir, {})).toBe(first);
  });

  it('writes the token file readable only by the owner (POSIX)', () => {
    const dir = tempDir();
    getOrCreateMcpToken(dir, {});
    if (process.platform !== 'win32') {
      expect(fs.statSync(path.join(dir, MCP_TOKEN_FILENAME)).mode & 0o777).toBe(0o600);
    }
  });

  it('prefers a sufficiently long env override', () => {
    const dir = tempDir();
    expect(readMcpToken(dir, {[MCP_TOKEN_ENV_VAR]: 'pinned-token-0123456789'})).toBe(
      'pinned-token-0123456789'
    );
    expect(readMcpToken(dir, {[MCP_TOKEN_ENV_VAR]: 'short'})).toBeNull();
  });

  it('returns null when no token exists', () => {
    expect(readMcpToken(tempDir(), {})).toBeNull();
  });
});

describe('isAuthorizedRequest', () => {
  const token = 'abcdefghijklmnopqrstuvwxyz012345';

  it('accepts the exact bearer token', () => {
    expect(isAuthorizedRequest(`Bearer ${token}`, token)).toBe(true);
    expect(isAuthorizedRequest(`bearer ${token}`, token)).toBe(true);
  });

  it('rejects missing, malformed or wrong credentials', () => {
    expect(isAuthorizedRequest(undefined, token)).toBe(false);
    expect(isAuthorizedRequest(token, token)).toBe(false);
    expect(isAuthorizedRequest(`Basic ${token}`, token)).toBe(false);
    expect(isAuthorizedRequest(`Bearer ${token}x`, token)).toBe(false);
    expect(isAuthorizedRequest('Bearer ', token)).toBe(false);
    expect(isAuthorizedRequest([`Bearer ${token}`], token)).toBe(false);
  });
});
