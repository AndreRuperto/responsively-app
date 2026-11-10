/**
 * Canvas drag handles: the label row, plus the bezel or device artwork that
 * surrounds the screen. The screen itself (ScaledFrame) never drags — the page
 * and the rulers need their own pointer input — and neither do controls.
 */
export const isDeviceDragHandle = (target: Element): boolean => {
  if (target.closest('button, input, select, textarea, a') !== null) {
    return false;
  }
  if (target.closest('[data-device-label]') !== null) {
    return true;
  }
  return (
    target.closest('[data-bezel], [data-device-frame]') !== null &&
    target.closest('[data-scaled-frame]') === null
  );
};
