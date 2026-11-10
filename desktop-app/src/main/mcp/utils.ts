import {DEFAULT_MCP_PORT, MCP_PORT_ENV_VAR} from '../../common/mcp';
import {PREVIEW_PROTOCOLS, withDefaultProtocol} from '../../common/url';

export const resolveMcpPort = (env: NodeJS.ProcessEnv = process.env): number => {
  const raw = env[MCP_PORT_ENV_VAR];
  if (raw === undefined || raw.trim() === '') {
    return DEFAULT_MCP_PORT;
  }
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return DEFAULT_MCP_PORT;
  }
  return port;
};

/**
 * Mirrors the AddressBar behavior: bare addresses get https:// prepended
 * (http:// for local dev hosts). Only http(s) and file URLs are allowed —
 * file: is safe to keep because every MCP request is authenticated.
 */
export const normalizeUrl = (input: string): string => {
  const url = withDefaultProtocol(input);
  if (url === '') {
    throw new Error('URL must not be empty');
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Invalid URL: ${input}`);
  }
  if (!PREVIEW_PROTOCOLS.includes(parsed.protocol)) {
    throw new Error(
      `Unsupported URL scheme "${parsed.protocol}" — only http, https and file URLs are allowed`
    );
  }
  return url;
};

const LOOPBACK_HOSTNAMES = ['127.0.0.1', 'localhost', '[::1]'];

export const isAllowedHostHeader = (host: string | undefined, port: number): boolean => {
  if (host === undefined) {
    return false;
  }
  return LOOPBACK_HOSTNAMES.some((hostname) => host === hostname || host === `${hostname}:${port}`);
};
