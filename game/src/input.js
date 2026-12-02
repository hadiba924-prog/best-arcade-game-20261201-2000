// Keyboard and pointer input. The ship steers with WASD or the arrow keys and
// fires while Space (or the mouse button) is held; moving the mouse steers the
// ship toward the pointer. One-shot presses (start, restart, pause) are queued
// as bit flags and taken once by the loop, so a press between two frames is
// never lost and never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const FIRE = new Set(['Space']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  const keys = new Set();
  let actions = 0;
  let mouseX = null;
  let mouseY = null;
  let mouseDown = false;
  /** The last time the pointer moved, in ms; stale mice stop steering. */
  let mouseAt = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code) || RIGHT.has(event.code) || UP.has(event.code) || DOWN.has(event.code)) {
      keys.add(event.code);
    } else if (FIRE.has(event.code)) {
      keys.add(event.code);
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    keys.clear();
    mouseDown = false;
  });

  target.addEventListener('pointermove', (event) => {
    const rect = target.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    mouseY = ((event.clientY - rect.top) / rect.height) * 720;
    mouseAt = performance.now();
  });
  target.addEventListener('pointerdown', (event) => {
    mouseDown = true;
    if (event.pointerType === 'mouse') {
      const rect = target.getBoundingClientRect();
      mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
      mouseY = ((event.clientY - rect.top) / rect.height) * 720;
      mouseAt = performance.now();
    }
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', () => {
    mouseDown = false;
  });

  function hasAny(codes) {
    for (const code of codes) if (keys.has(code)) return true;
    return false;
  }

  return {
    /** -1/0/1 on each axis, from the held movement keys. */
    axes() {
      const x = (hasAny(RIGHT) ? 1 : 0) - (hasAny(LEFT) ? 1 : 0);
      const y = (hasAny(DOWN) ? 1 : 0) - (hasAny(UP) ? 1 : 0);
      return { x, y };
    },
    firing() {
      return hasAny(FIRE) || mouseDown;
    },
    /** Pointer target in logical coordinates, or null when the mouse is idle. */
    pointer() {
      if (mouseX === null || performance.now() - mouseAt > 2500) return null;
      return { x: mouseX, y: mouseY };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
