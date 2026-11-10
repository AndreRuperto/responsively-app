// @vitest-environment node
import path from 'path';
import {pathToFileURL} from 'url';
import {describe, expect, it, vi} from 'vitest';

vi.mock('electron', () => ({app: {addRecentDocument: vi.fn()}, ipcMain: {on: vi.fn()}}));
vi.mock('./browser-sync', () => ({stopWatchFiles: vi.fn(), watchFiles: vi.fn()}));
vi.mock('./logging', () => ({default: {warn: vi.fn()}}));

import {resolveWatchTarget} from './file-watch';

const home = path.resolve(path.sep, 'home', 'dev');
const fileIn = (...segments: string[]) => pathToFileURL(path.join(home, ...segments)).href;

describe('resolveWatchTarget', () => {
  it('returns the decoded local path of an html file', () => {
    expect(resolveWatchTarget(fileIn('my site', 'index.html'), home)).toBe(
      path.join(home, 'my site', 'index.html')
    );
    expect(resolveWatchTarget(fileIn('site', 'PAGE.HTM'), home)).toBe(
      path.join(home, 'site', 'PAGE.HTM')
    );
  });

  it('refuses non-file URLs, non-html files and garbage', () => {
    expect(resolveWatchTarget('https://example.com/index.html', home)).toBeNull();
    expect(resolveWatchTarget(fileIn('site', 'app.js'), home)).toBeNull();
    expect(resolveWatchTarget(undefined, home)).toBeNull();
    expect(resolveWatchTarget({path: 'x'}, home)).toBeNull();
  });

  it('refuses files whose directory is the home directory or a filesystem root', () => {
    expect(resolveWatchTarget(fileIn('index.html'), home)).toBeNull();
    const rootFile = pathToFileURL(path.join(path.parse(home).root, 'index.html')).href;
    expect(resolveWatchTarget(rootFile, home)).toBeNull();
  });
});
