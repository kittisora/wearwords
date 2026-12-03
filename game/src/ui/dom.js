// Small helpers for building the game's DOM: an element maker and a class pulse that restarts a
// CSS animation each time it is called.

/** A new element with a class name and, optionally, its text. */
export function element(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** Text made safe to place inside HTML. */
export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

/** Adds `className` to `node` for `ms` milliseconds, restarting its animation if it is running. */
export function pulseClass(node, className, ms = 450) {
  node.classList.remove(className);
  void node.offsetWidth;
  node.classList.add(className);
  clearTimeout(node[`pulse_${className}`]);
  node[`pulse_${className}`] = setTimeout(() => node.classList.remove(className), ms);
}

/** 1234 as "1,234". */
export function formatNumber(value) {
  return value.toLocaleString('en-US');
}
