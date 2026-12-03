// The pause menu behind Esc and the ☰ button: back to the page, the rules, or a new sheet.
import { element } from './dom.js';

/** Fills `overlay` with the menu; each item is { label, hint, action }. Returns the first button. */
export function renderPauseMenu(overlay, items) {
  const sheet = element('div', 'sheet menu');
  sheet.append(element('h2', '', 'Paused'));
  let first = null;
  for (const item of items) {
    const button = element('button', item.primary ? 'big-button' : 'big-button plain');
    button.type = 'button';
    button.innerHTML = `${item.label}<small>${item.hint}</small>`;
    button.addEventListener('click', item.action);
    sheet.append(button);
    first ??= button;
  }
  overlay.replaceChildren(sheet);
  overlay.hidden = false;
  return first;
}
