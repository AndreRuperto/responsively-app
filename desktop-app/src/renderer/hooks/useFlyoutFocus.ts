import {
  KeyboardEvent as ReactKeyboardEvent,
  RefObject,
  useCallback,
  useEffect,
  useRef,
} from 'react';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface Options {
  isOpen: boolean;
  onClose: () => void;
  /** The flyout panel. */
  containerRef: RefObject<HTMLElement | null>;
  /**
   * Where focus goes back on close. Defaults to whatever was focused when the
   * flyout opened (normally its trigger).
   */
  getReturnTarget?: () => HTMLElement | null | undefined;
  /** Move focus into the panel on open (off for hover-opened panels). */
  autoFocus?: boolean;
}

/**
 * Minimal focus management for the hand-rolled (non-Headless UI) flyouts:
 * focus moves into the panel on open, Escape inside it closes it, and focus
 * returns to the trigger on close — unless the user already moved focus
 * somewhere else (e.g. clicked the address bar to dismiss it).
 *
 * Spread the returned `onKeyDown` on the panel element.
 */
const useFlyoutFocus = ({
  isOpen,
  onClose,
  containerRef,
  getReturnTarget,
  autoFocus = true,
}: Options) => {
  const onCloseRef = useRef(onClose);
  const getReturnTargetRef = useRef(getReturnTarget);
  useEffect(() => {
    onCloseRef.current = onClose;
    getReturnTargetRef.current = getReturnTarget;
  });

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const container = containerRef.current;
    const openedFrom =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (autoFocus && container != null) {
      const first = container.querySelector<HTMLElement>(FOCUSABLE);
      if (first != null) {
        first.focus();
      } else {
        if (!container.hasAttribute('tabindex')) container.setAttribute('tabindex', '-1');
        container.focus();
      }
    }
    return () => {
      const active = document.activeElement;
      const focusWasInside =
        active == null || active === document.body || (container?.contains(active) ?? false);
      if (!focusWasInside) {
        return;
      }
      const target = getReturnTargetRef.current?.() ?? openedFrom;
      if (target != null && target.isConnected) {
        target.focus();
      }
    };
  }, [isOpen, autoFocus, containerRef]);

  const onKeyDown = useCallback((e: ReactKeyboardEvent) => {
    if (e.key === 'Escape') {
      // Keep outer flyouts (and the document-level Escape listeners) from
      // closing too: Escape dismisses the innermost panel only.
      e.stopPropagation();
      onCloseRef.current();
    }
  }, []);

  return {onKeyDown};
};

export default useFlyoutFocus;
