import {PROTOCOL} from '../common/constants';
import {isPreviewableUrl} from '../common/url';

/**
 * Scheme allowlist for URLs that arrive from outside the app (CLI args,
 * protocol deep links, second-instance argv) before they reach the previews.
 */
export const isOpenableUrl = (arg?: string): boolean => isPreviewableUrl(arg);

/**
 * Turns a `responsively://<url>` deep link into the URL it carries. The
 * browser extension drops the colon (`responsively://https//example.com`),
 * so a missing one is restored.
 */
export const normalizeProtocolUrl = (url: string): string => {
  let actualURL = url.startsWith(`${PROTOCOL}://`) ? url.slice(`${PROTOCOL}://`.length) : url;
  if (actualURL.indexOf('//') !== -1 && actualURL.indexOf('://') === -1) {
    actualURL = actualURL.replace('//', '://');
  }
  return actualURL;
};

/** Picks the deep link / URL argument out of a second instance's argv. */
export const findUrlArgument = (argv: readonly string[]): string | undefined =>
  argv.find(
    (arg) =>
      arg.startsWith(`${PROTOCOL}://`) ||
      arg.startsWith('http://') ||
      arg.startsWith('https://') ||
      arg.startsWith('file://')
  );

/**
 * True only when `url` is served by the embedded BrowserSync host (exact
 * host:port match). A substring test would also trust certificates for
 * `https://evil.example/?x=localhost:12719`.
 */
export const isBrowserSyncUrl = (url: string, browserSyncHost: string): boolean => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.host === browserSyncHost;
  } catch {
    return false;
  }
};
