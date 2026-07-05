// Simple keyboard input state shared by the game.
const keys = new Set();

window.addEventListener("keydown", (e) => keys.add(e.key));
window.addEventListener("keyup", (e) => keys.delete(e.key));

export function isPressed(...names) {
  return names.some((name) => keys.has(name));
}
