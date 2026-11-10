// Characters that are invalid in file names on Windows, macOS or Linux, plus
// control characters. Device names come from user-editable / imported JSON.
// eslint-disable-next-line no-control-regex
const UNSAFE_CHARS = /[<>:"/\\|?*\u0000-\u001f]/g;
const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i;
const MAX_LENGTH = 100;

/**
 * Turns a device name into a single, safe path segment: no separators, no
 * `..`, no reserved Windows names, no trailing dots/spaces.
 */
export const toSafeFileName = (name: string): string => {
  const cleaned = String(name)
    .replace(UNSAFE_CHARS, '-')
    .replace(/\.{2,}/g, '.')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, MAX_LENGTH);
  if (cleaned === '' || WINDOWS_RESERVED.test(cleaned)) {
    return `device-${cleaned || 'screenshot'}`;
  }
  return cleaned;
};
