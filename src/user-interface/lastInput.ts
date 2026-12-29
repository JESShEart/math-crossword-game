/**
 * Whether the player last used the keyboard, not the mouse or a finger. The browser works this out for a
 * button that was pressed, but when a panel opens by itself, with nothing focused, it always shows the ring.
 */
let keyboard = false;

export const usingKeyboard = (): boolean => keyboard;

if (typeof window !== 'undefined') {
  // shortcuts such as ⌘C don't count
  window.addEventListener('keydown', (e) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) { keyboard = true; } }, {capture: true});
  window.addEventListener('pointerdown', () => { keyboard = false; }, {capture: true});
}
