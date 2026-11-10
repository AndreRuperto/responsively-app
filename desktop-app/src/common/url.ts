/**
 * Shared URL helpers used by the main process (deep links, MCP, IPC handlers)
 * and the renderer (address bar). Keeping the scheme allowlists in one place
 * means a new entry point can't silently drift from the others.
 */

/** Schemes the previews may load. */
export const PREVIEW_PROTOCOLS: readonly string[] = ['http:', 'https:', 'file:'];

/** Schemes that can be handed to the OS (shell.openExternal). */
export const EXTERNAL_PROTOCOLS: readonly string[] = ['http:', 'https:', 'mailto:'];

/** True when `url` parses and its scheme is in `protocols`. */
export const hasAllowedProtocol = (url: unknown, protocols: readonly string[]): url is string => {
  if (typeof url !== 'string' || url === '') {
    return false;
  }
  try {
    return protocols.includes(new URL(url).protocol);
  } catch {
    return false;
  }
};

export const isPreviewableUrl = (url: unknown): url is string =>
  hasAllowedProtocol(url, PREVIEW_PROTOCOLS);

export const isSafeExternalUrl = (url: unknown): url is string =>
  hasAllowedProtocol(url, EXTERNAL_PROTOCOLS);

/** Loopback / local-dev hostnames that should default to plain http. */
export const isLocalHostname = (hostname: string): boolean => {
  const host = hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host === '[::1]' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    /^127(\.\d{1,3}){3}$/.test(host)
  );
};

/**
 * True when the input already starts with a scheme. A colon followed by a
 * digit is a host:port (localhost:3000, example.com:8080), not a scheme.
 */
export const hasExplicitScheme = (input: string): boolean =>
  input.includes('://') || /^[a-z][a-z0-9+.-]*:(?![0-9])/i.test(input);

/** Extracts the hostname from a scheme-less address like `user@host:3000/path`. */
const bareHostname = (input: string): string => {
  const authority = input.split(/[/?#]/, 1)[0];
  const host = authority.slice(authority.lastIndexOf('@') + 1);
  if (host.startsWith('[')) {
    const end = host.indexOf(']');
    return end === -1 ? host : host.slice(0, end + 1);
  }
  return host.split(':', 1)[0];
};

/**
 * Address-bar behaviour: bare addresses get https:// prepended, or http://
 * when the host is a local development host. Inputs that already carry a
 * scheme are returned unchanged.
 */
export const withDefaultProtocol = (input: string): string => {
  const url = input.trim();
  if (url === '' || hasExplicitScheme(url)) {
    return url;
  }
  return (isLocalHostname(bareHostname(url)) ? 'http://' : 'https://') + url;
};
