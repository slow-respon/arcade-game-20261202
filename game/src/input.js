// Keyboard, mouse and touch input. The game reads this once a frame: held keys for
// steering, edge-triggered presses for actions (dash, pause, restart), and the
// pointer position so the ray can also be steered with the mouse.
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const pointer = { x: 0, y: 0, inside: false, down: false };

  function keyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  }
  function keyUp(event) {
    held.delete(event.code);
  }
  function blur() {
    held.clear();
    pointer.down = false;
  }
  function pointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.inside = true;
  }
  function pointerDown(event) {
    pointerMove(event);
    pointer.down = true;
    pressed.add('Pointer');
  }
  function pointerUp() {
    pointer.down = false;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', blur);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('pointerup', pointerUp);

  return {
    held,
    pressed,
    pointer,
    /** True while the named code is held down. */
    isDown(code) {
      return held.has(code);
    },
    /** True only on the frame the named code was pressed. */
    wasPressed(code) {
      return pressed.has(code);
    },
    /** Steering vector from WASD / arrow keys, normalised. */
    keysVector() {
      let x = 0;
      let y = 0;
      if (held.has('ArrowLeft') || held.has('KeyA')) x -= 1;
      if (held.has('ArrowRight') || held.has('KeyD')) x += 1;
      if (held.has('ArrowUp') || held.has('KeyW')) y -= 1;
      if (held.has('ArrowDown') || held.has('KeyS')) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.hypot(x, y);
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    /** Clear the edge-triggered presses; call once at the end of each frame. */
    endFrame() {
      pressed.clear();
    },
  };
}
