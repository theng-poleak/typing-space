import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TypingSurface } from './TypingSurface';
import type { CaptureMode } from './useTypingCapture';

function setup(mode: CaptureMode = 'keys') {
  const onCapture = vi.fn();
  const onFocusLost = vi.fn();
  const onPasteBlocked = vi.fn();
  let clock = 1000;
  render(
    <TypingSurface
      mode={mode}
      onCapture={onCapture}
      onFocusLost={onFocusLost}
      onPasteBlocked={onPasteBlocked}
      now={() => (clock += 10)}
    >
      hello
    </TypingSurface>,
  );
  const input = screen.getByRole('textbox', { name: /typing area/i });
  return { input, onCapture, onFocusLost, onPasteBlocked };
}

describe('TypingSurface: keys mode', () => {
  it('focuses the hidden textarea on mount', () => {
    const { input } = setup();
    expect(input).toHaveFocus();
  });

  it('emits key events with code, key, Shift and an injected timestamp', () => {
    const { input, onCapture } = setup();
    const notCancelled = fireEvent.keyDown(input, { key: 'A', code: 'KeyA', shiftKey: true });
    expect(notCancelled).toBe(false); // default prevented: no OS text reaches the textarea
    expect(onCapture).toHaveBeenCalledWith({
      type: 'key',
      key: 'A',
      code: 'KeyA',
      shiftKey: true,
      repeat: false,
      timestamp: 1010,
    });
  });

  it('passes on whether the OS is repeating a held-down key', () => {
    const { input, onCapture } = setup();
    fireEvent.keyDown(input, { key: 'a', code: 'KeyA', repeat: true });
    expect(onCapture).toHaveBeenCalledWith(expect.objectContaining({ repeat: true }));
  });

  it('lets Tab and shortcuts through without emitting', () => {
    const { input, onCapture } = setup();
    fireEvent.keyDown(input, { key: 'Tab', code: 'Tab' });
    fireEvent.keyDown(input, { key: 'r', code: 'KeyR', ctrlKey: true });
    fireEvent.keyDown(input, { key: 'r', code: 'KeyR', metaKey: true });
    expect(onCapture).not.toHaveBeenCalled();
  });

  it('blocks paste, drop and cut', () => {
    const { input, onPasteBlocked } = setup();
    expect(fireEvent.paste(input)).toBe(false);
    expect(fireEvent.drop(input)).toBe(false);
    expect(fireEvent.cut(input)).toBe(false);
    expect(onPasteBlocked).toHaveBeenCalledTimes(2);
  });

  it('refocuses the textarea when the typing area is clicked', () => {
    const { input } = setup();
    input.blur();
    expect(input).not.toHaveFocus();
    fireEvent.mouseDown(screen.getByTestId('typing-surface'));
    expect(input).toHaveFocus();
  });

  it('shows a "click here" hint when not focused', () => {
    const { input } = setup();
    expect(screen.queryByText(/click here to type/i)).not.toBeInTheDocument();
    fireEvent.blur(input);
    expect(screen.getByText(/click here to type/i)).toBeInTheDocument();
  });
});

describe('TypingSurface: focus loss pauses', () => {
  it('reports window blur, a hidden tab and leaving the typing area', () => {
    const { input, onFocusLost } = setup();
    fireEvent.blur(window);
    expect(onFocusLost).toHaveBeenCalledTimes(1);

    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    fireEvent(document, new Event('visibilitychange'));
    expect(onFocusLost).toHaveBeenCalledTimes(2);
    visibility.mockReturnValue('visible');
    fireEvent(document, new Event('visibilitychange'));
    expect(onFocusLost).toHaveBeenCalledTimes(2);

    fireEvent.blur(input);
    expect(onFocusLost).toHaveBeenCalledTimes(3);
  });
});

function beforeInput(el: HTMLElement, inputType: string, data: string | null = null) {
  return fireEvent(
    el,
    new InputEvent('beforeinput', { inputType, data, bubbles: true, cancelable: true }),
  );
}

describe('TypingSurface: text mode (system keyboard / IME)', () => {
  it('emits committed text and deletes from input events', () => {
    const { input, onCapture } = setup('text');
    expect(beforeInput(input, 'insertText', 'ក')).toBe(false);
    expect(beforeInput(input, 'deleteContentBackward')).toBe(false);
    expect(onCapture.mock.calls.map((args: unknown[]) => args[0])).toEqual([
      { type: 'text', text: 'ក', timestamp: 1010 },
      { type: 'delete', timestamp: 1020 },
    ]);
  });

  it('waits for compositionend during IME composition, then clears the textarea', () => {
    const { input, onCapture } = setup('text');
    expect(beforeInput(input, 'insertCompositionText', 'ក')).toBe(true); // not cancelled
    expect(onCapture).not.toHaveBeenCalled();
    (input as HTMLTextAreaElement).value = 'ក្រ';
    fireEvent(input, new CompositionEvent('compositionend', { data: 'ក្រ', bubbles: true }));
    expect(onCapture).toHaveBeenCalledWith({ type: 'text', text: 'ក្រ', timestamp: 1010 });
    expect(input).toHaveValue('');
  });

  it('ignores keydowns that are part of a composition', () => {
    const { input, onCapture } = setup('text');
    fireEvent.keyDown(input, { key: 'Process', code: 'KeyK', isComposing: true });
    expect(onCapture).not.toHaveBeenCalled();
  });

  it('still emits key events (not cancelled) so pages can see Enter and Escape', () => {
    const { input, onCapture } = setup('text');
    expect(fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' })).toBe(true);
    expect(onCapture).toHaveBeenCalledWith(expect.objectContaining({ type: 'key', key: 'Enter' }));
  });

  it('blocks pasting through input events', () => {
    const { input, onCapture } = setup('text');
    expect(beforeInput(input, 'insertFromPaste', 'cheat')).toBe(false);
    expect(beforeInput(input, 'insertFromDrop', 'cheat')).toBe(false);
    expect(onCapture).not.toHaveBeenCalled();
  });
});
