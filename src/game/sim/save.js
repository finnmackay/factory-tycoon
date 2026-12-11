const KEY = "factory-tycoon-save";

export function loadGame() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const state = JSON.parse(raw);
    return state && state.version === 1 ? state : null;
  } catch {
    return null;
  }
}

export function saveGame(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private mode or a full disk: the game simply runs unsaved.
  }
}

export function clearGame() {
  localStorage.removeItem(KEY);
}
