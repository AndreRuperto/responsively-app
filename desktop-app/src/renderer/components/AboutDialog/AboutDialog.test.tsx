import {act, render} from '@testing-library/react';
import {IPC_MAIN_CHANNELS} from 'common/constants';
import type {AboutDialogArgs} from 'main/menu/help';
import {AboutDialog} from '.';

const aboutArgs = {
  environmentInfo: {
    appVersion: '1.0.0',
    electronVersion: '1',
    chromeVersion: '1',
    nodeVersion: '1',
    v8Version: '1',
    osInfo: 'test-os',
  },
  updaterStatus: {status: 'IDLE'},
} as unknown as AboutDialogArgs;

describe('AboutDialog', () => {
  let openHandler: ((args: AboutDialogArgs) => void) | undefined;
  const unsubscribe = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    openHandler = undefined;
    vi.mocked(window.electron.ipcRenderer.on).mockImplementation((channel, fn) => {
      if (channel === IPC_MAIN_CHANNELS.OPEN_ABOUT_DIALOG) {
        openHandler = fn as (args: AboutDialogArgs) => void;
      }
      return unsubscribe;
    });
    vi.mocked(window.electron.ipcRenderer.invoke).mockResolvedValue(aboutArgs);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.mocked(window.electron.ipcRenderer.on).mockReset();
    vi.mocked(window.electron.ipcRenderer.invoke).mockReset();
    unsubscribe.mockReset();
  });

  it('stops polling and unsubscribes when unmounted while open', () => {
    const {unmount} = render(<AboutDialog />);
    act(() => {
      openHandler?.(aboutArgs);
    });

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(window.electron.ipcRenderer.invoke).toHaveBeenCalledWith(
      IPC_MAIN_CHANNELS.GET_ABOUT_INFO
    );

    unmount();
    vi.mocked(window.electron.ipcRenderer.invoke).mockClear();
    vi.advanceTimersByTime(5000);

    expect(window.electron.ipcRenderer.invoke).not.toHaveBeenCalled();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});
