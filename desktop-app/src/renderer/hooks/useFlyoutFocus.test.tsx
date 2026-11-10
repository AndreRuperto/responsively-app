import {fireEvent, render, screen} from '@testing-library/react';
import {useRef, useState} from 'react';
import useFlyoutFocus from './useFlyoutFocus';

const Harness = () => {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const {onKeyDown} = useFlyoutFocus({
    isOpen: open,
    onClose: () => setOpen(false),
    containerRef: panelRef,
  });
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        trigger
      </button>
      <button type="button">elsewhere</button>
      {open ? (
        // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
        <div ref={panelRef} role="dialog" aria-label="Panel" onKeyDown={onKeyDown}>
          <button type="button">first</button>
        </div>
      ) : null}
    </>
  );
};

describe('useFlyoutFocus', () => {
  it('moves focus in on open and back to the trigger on Escape', () => {
    render(<Harness />);
    const trigger = screen.getByRole('button', {name: 'trigger'});
    trigger.focus();
    fireEvent.click(trigger);

    expect(screen.getByRole('button', {name: 'first'})).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('button', {name: 'first'}), {key: 'Escape'});

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('does not steal focus back when the user moved it elsewhere', () => {
    render(<Harness />);
    const trigger = screen.getByRole('button', {name: 'trigger'});
    trigger.focus();
    fireEvent.click(trigger);

    const elsewhere = screen.getByRole('button', {name: 'elsewhere'});
    elsewhere.focus();
    fireEvent.keyDown(screen.getByRole('dialog'), {key: 'Escape'});

    expect(elsewhere).toHaveFocus();
  });
});
