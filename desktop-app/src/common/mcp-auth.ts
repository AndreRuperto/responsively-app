import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

/**
 * The MCP server only listens on 127.0.0.1, but loopback is shared by every
 * process and every OS user on the machine. A bearer token stored in the
 * user's own userData directory (mode 0600) limits access to the app's user
 * and to the clients they configured (the stdio bridge reads it from disk).
 */
export const MCP_TOKEN_FILENAME = 'mcp-token';

/** Lets tests, CI or power users pin the token instead of using the file. */
export const MCP_TOKEN_ENV_VAR = 'RESPONSIVELY_MCP_TOKEN';

const MIN_TOKEN_LENGTH = 16;

const isUsableToken = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length >= MIN_TOKEN_LENGTH;

export const generateMcpToken = (): string => crypto.randomBytes(32).toString('base64url');

/** Reads the token without creating one (used by the stdio bridge). */
export const readMcpToken = (
  userDataDir: string,
  env: NodeJS.ProcessEnv = process.env
): string | null => {
  const fromEnv = env[MCP_TOKEN_ENV_VAR];
  if (isUsableToken(fromEnv)) {
    return fromEnv.trim();
  }
  try {
    const fromFile = fs.readFileSync(path.join(userDataDir, MCP_TOKEN_FILENAME), 'utf8').trim();
    return isUsableToken(fromFile) ? fromFile : null;
  } catch {
    return null;
  }
};

/** Returns the existing token, or creates and persists a new one (app side). */
export const getOrCreateMcpToken = (
  userDataDir: string,
  env: NodeJS.ProcessEnv = process.env
): string => {
  const existing = readMcpToken(userDataDir, env);
  if (existing !== null) {
    return existing;
  }
  const token = generateMcpToken();
  fs.mkdirSync(userDataDir, {recursive: true});
  fs.writeFileSync(path.join(userDataDir, MCP_TOKEN_FILENAME), token, {mode: 0o600});
  return token;
};

/** Constant-time check of an `Authorization: Bearer <token>` header. */
export const isAuthorizedRequest = (
  authorization: string | string[] | undefined,
  token: string
): boolean => {
  if (typeof authorization !== 'string') {
    return false;
  }
  const match = /^Bearer\s+(\S+)\s*$/i.exec(authorization);
  if (match === null) {
    return false;
  }
  const given = Buffer.from(match[1]);
  const expected = Buffer.from(token);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
};
