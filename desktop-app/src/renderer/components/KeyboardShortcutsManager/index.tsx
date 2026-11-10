import {IPC_MAIN_CHANNELS} from 'common/constants';
import {useEffect} from 'react';
import {SHORTCUT_KEYS, ShortcutChannel} from './constants';
import {bindShortcut, keyboardShortcutsPubsub} from './useMousetrapEmitter';

const KeyboardShortcutsManager = () => {
  // SHORTCUT_KEYS is a static table, so bind every entry once in one effect
  // instead of calling a hook per entry inside a loop.
  useEffect(() => {
    const unbinders = Object.entries(SHORTCUT_KEYS).map(([channel, keys]) =>
      bindShortcut(keys, channel as ShortcutChannel)
    );
    return () => {
      unbinders.forEach((unbind) => unbind());
    };
  }, []);

  // Shortcuts typed inside a preview webview are matched in the main process
  // and forwarded here, since Mousetrap never sees guest key events.
  useEffect(() => {
    const unsubscribe = window.electron.ipcRenderer.on<ShortcutChannel>(
      IPC_MAIN_CHANNELS.SHORTCUT_TRIGGERED,
      (channel) => {
        keyboardShortcutsPubsub.publish(channel).catch((err) => {
          console.error('Forwarded shortcut failed', err);
        });
      }
    );
    return unsubscribe;
  }, []);

  return null;
};

export default KeyboardShortcutsManager;
