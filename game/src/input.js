// Sunpatch Farm — keyboard and pointer input.
// One job: turn browser events into a small state the game loop reads.
// The game never touches DOM events anywhere else.

/** Keys held down, plus the latest pointer position and click. */
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pointer: { x: 0, y: 0, down: false },
    clicked: null,
    pressedKey: null,
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    input.keys.add(key);
    input.pressedKey = key;
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('pointermove', (event) => {
    input.pointer = { ...canvasPoint(event), down: input.pointer.down };
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    input.pointer = { ...point, down: true };
    input.clicked = point;
  });
  window.addEventListener('pointerup', () => {
    input.pointer.down = false;
  });
  return input;
}

/** Consume the click (if any) so it fires exactly once. */
export function takeClick(input) {
  const click = input.clicked;
  input.clicked = null;
  return click;
}

/** Consume a single key press (if any) so it fires exactly once. */
export function takeKey(input) {
  const key = input.pressedKey;
  input.pressedKey = null;
  return key;
}
