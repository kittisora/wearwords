// Keyboard input: turns key presses into the game's actions. Letters type, Backspace erases,
// the arrow keys slide the carriage, Enter strikes, Tab asks for a hint, ? shows the rules and
// Esc opens the menu. Held keys do not repeat letters, so a long press never types a word you did
// not mean.

/** Calls `onAction(action)` for every key the game uses; returns a function that stops listening. */
export function listenForKeys(onAction) {
  function handle(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const { key } = event;
    let action = null;
    if (/^[a-zA-Z]$/.test(key)) action = { type: 'letter', letter: key.toLowerCase() };
    else if (key === 'Backspace' || key === 'Delete') action = { type: 'erase' };
    else if (key === 'ArrowLeft') action = { type: 'left' };
    else if (key === 'ArrowRight') action = { type: 'right' };
    else if (key === 'Enter' || key === ' ') action = { type: 'strike' };
    else if (key === 'Tab') action = { type: 'hint' };
    else if (key === '?' || key === '/' || key === 'F1') action = { type: 'help' };
    else if (key === 'Escape') action = { type: 'menu' };
    if (!action) return;
    event.preventDefault();
    if (event.repeat && !['erase', 'left', 'right'].includes(action.type)) return;
    onAction(action);
  }
  window.addEventListener('keydown', handle);
  return () => window.removeEventListener('keydown', handle);
}
