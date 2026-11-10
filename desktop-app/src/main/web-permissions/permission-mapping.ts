/**
 * Pure helpers translating Electron permission requests into the keys the
 * site-permissions UI stores (camera/microphone instead of Electron's single
 * "media" permission) and into a trustworthy origin.
 */

/** Origin of `url`, or null when it has none (about:blank, data:, opaque). */
export const originOf = (url: string | undefined | null): string | null => {
  if (url == null || url === '') {
    return null;
  }
  try {
    const {origin} = new URL(url);
    return origin === 'null' ? null : origin;
  } catch {
    return null;
  }
};

/** Keys to prompt for / store when a page requests `permission`. */
export const requestKeysFor = (permission: string, mediaTypes?: readonly string[]): string[] => {
  if (permission !== 'media') {
    return [permission];
  }
  const keys: string[] = [];
  if (mediaTypes?.includes('video')) {
    keys.push('camera');
  }
  if (mediaTypes?.includes('audio')) {
    keys.push('microphone');
  }
  return keys.length > 0 ? keys : ['camera', 'microphone'];
};

/** Keys a permission *check* depends on (mediaType: 'video' | 'audio' | 'unknown'). */
export const checkKeysFor = (permission: string, mediaType?: string): string[] => {
  if (permission !== 'media') {
    return [permission];
  }
  if (mediaType === 'video') {
    return ['camera'];
  }
  if (mediaType === 'audio') {
    return ['microphone'];
  }
  return ['camera', 'microphone'];
};
