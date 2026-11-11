import {Icon} from '@iconify/react';
import {DOCK_POSITION} from 'common/constants';
import {ReactNode, useRef, useState} from 'react';
import useFlyoutFocus from 'renderer/hooks/useFlyoutFocus';
import {useDispatch, useSelector} from 'react-redux';
import Modal from 'renderer/components/Modal';
import Toggle from 'renderer/components/Toggle';
import {selectDockPosition, setDockPosition} from 'renderer/store/features/devtools';
import {APP_VIEWS, setAppView} from 'renderer/store/features/ui';
import ShortcutsModal from '../../Shortcuts/ShortcutsModal';
import Bookmark from './Bookmark';
import HistoryPanel from './History/HistoryPanel';
import {SettingsContent} from './Settings/SettingsContent';

interface MenuItemProps {
  icon: string;
  iconClassName?: string;
  label: string;
  trailing?: ReactNode;
  onClick: () => void;
}

/** One 232px-panel row (Hybrid Studio kebab menu). */
export const MenuItem = ({icon, iconClassName, label, trailing, onClick}: MenuItemProps) => (
  <button
    type="button"
    onClick={onClick}
    className="flex w-full items-center gap-[10px] rounded-[7px] px-[10px] py-2 text-[13.5px] text-fg hover:bg-hover focus:outline-none focus-visible:bg-hover"
  >
    <span className="pointer-events-none contents">
      <Icon icon={icon} fontSize={15} className={iconClassName ?? 'text-muted'} />
      {label}
      {trailing}
    </span>
  </button>
);

interface Props {
  isOpen: boolean;
  closeFlyout: () => void;
}

const MenuFlyout = ({isOpen, closeFlyout}: Props) => {
  const dispatch = useDispatch();
  const dockPosition = useSelector(selectDockPosition);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const {onKeyDown} = useFlyoutFocus({isOpen, onClose: closeFlyout, containerRef: panelRef});

  return (
    <>
      {/* Escape bubbles up from the focusable children; closing on it here is
          the standard dialog pattern, not an interaction on static content. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        ref={panelRef}
        role="dialog"
        aria-label="Menu"
        // Escape bubbles up from the focusable children; closing on it here is
        // the standard dialog pattern, not an interaction on static content.

        onKeyDown={onKeyDown}
        className="absolute top-[30px] right-0 z-50 w-[232px] rounded-[10px] border border-line bg-panel p-[6px] text-fg shadow-elevated focus:outline-none"
      >
        <div className="flex items-center justify-between px-[10px] py-2">
          <span className="text-[13.5px]">Dock devtools</span>
          <Toggle
            isOn={dockPosition !== DOCK_POSITION.UNDOCKED}
            aria-label="Dock devtools"
            onChange={(e) =>
              dispatch(
                setDockPosition(e.target.checked ? DOCK_POSITION.BOTTOM : DOCK_POSITION.UNDOCKED)
              )
            }
          />
        </div>
        <MenuItem
          icon="heroicons:swatch"
          iconClassName="text-accent"
          label="Devices & suites"
          onClick={() => {
            closeFlyout();
            dispatch(setAppView(APP_VIEWS.DEVICE_MANAGER));
          }}
        />
        <MenuItem
          icon="lucide:history"
          label="History"
          onClick={() => {
            closeFlyout();
            setIsHistoryOpen(true);
          }}
        />
        <Bookmark />
        <MenuItem
          icon="lucide:settings"
          label="Settings"
          onClick={() => {
            closeFlyout();
            setIsSettingsOpen(true);
          }}
        />
        <MenuItem
          icon="iconoir:apple-shortcuts"
          label="Keyboard shortcuts"
          onClick={() => {
            closeFlyout();
            setIsShortcutsOpen(true);
          }}
        />
      </div>
      <Modal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} title="Settings">
        <SettingsContent onClose={() => setIsSettingsOpen(false)} />
      </Modal>
      <Modal isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} title="History">
        <HistoryPanel onClose={() => setIsHistoryOpen(false)} />
      </Modal>
      <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />
    </>
  );
};

export default MenuFlyout;
