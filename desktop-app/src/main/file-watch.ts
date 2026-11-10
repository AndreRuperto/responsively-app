import {app, ipcMain} from 'electron';
import os from 'os';
import path from 'path';
import {fileURLToPath} from 'url';
import {IPC_MAIN_CHANNELS} from '../common/constants';
import {stopWatchFiles, watchFiles} from './browser-sync';
import log from './logging';

const WATCHABLE_EXTENSIONS = ['.html', '.htm'];

/**
 * Validates a file:// URL coming from the renderer and returns the local
 * path to live-reload, or null. The watcher globs the file's directory
 * recursively, so a file sitting at a drive root or directly in the home
 * directory would watch an enormous tree — those are refused.
 */
export const resolveWatchTarget = (
  fileUrl: unknown,
  homeDir: string = os.homedir(),
  pathApi: typeof path = path
): string | null => {
  if (typeof fileUrl !== 'string' || !fileUrl.startsWith('file:')) {
    return null;
  }
  let filePath: string;
  try {
    filePath = fileURLToPath(fileUrl);
  } catch {
    return null;
  }
  if (!WATCHABLE_EXTENSIONS.includes(pathApi.extname(filePath).toLowerCase())) {
    return null;
  }
  const dir = pathApi.dirname(filePath);
  const isRoot = pathApi.parse(dir).root === dir;
  const sameAsHome = pathApi.resolve(dir).toLowerCase() === pathApi.resolve(homeDir).toLowerCase();
  if (isRoot || sameAsHome) {
    return null;
  }
  return filePath;
};

export const initFileWatchHandlers = () => {
  ipcMain.on(IPC_MAIN_CHANNELS.START_WATCHING_FILE, async (_event, fileInfo) => {
    const filePath = resolveWatchTarget(fileInfo?.path);
    await stopWatchFiles();
    if (filePath === null) {
      log.warn('[file-watch] refusing to watch', fileInfo?.path);
      return;
    }
    app.addRecentDocument(filePath);
    watchFiles(filePath);
  });

  ipcMain.on(IPC_MAIN_CHANNELS.STOP_WATCHER, async () => {
    await stopWatchFiles();
  });
};
