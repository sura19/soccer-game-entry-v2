// input.js — keyboard, mouse and touch, kept in one place so the game loop
// only ever asks "what is the player trying to do right now?".
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // keys hit since the last frame was consumed
  let mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
  let touchMove = null;      // {dx, dy} from the virtual stick, or null
  let touchAction = null;    // 'pass' | 'shoot' | null, consumed each frame

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'shoot', KeyX: 'pass', KeyZ: 'tackle',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    Enter: 'confirm', KeyR: 'restart', KeyP: 'pause', KeyM: 'mute',
  };

  function onKeyDown(e) {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (['up', 'down', 'left', 'right', 'shoot'].includes(action)) e.preventDefault();
    if (!e.repeat) pressed.add(action);
    keys.add(action);
  }
  function onKeyUp(e) {
    const action = KEYMAP[e.code];
    if (action) keys.delete(action);
  }
  function toGameCoords(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (clientX - r.left) * (canvas.width / r.width),
      y: (clientY - r.top) * (canvas.height / r.height),
    };
  }
  function onMouseMove(e) {
    const p = toGameCoords(e.clientX, e.clientY);
    mouse.x = p.x; mouse.y = p.y;
  }
  function onMouseDown(e) {
    const p = toGameCoords(e.clientX, e.clientY);
    mouse.clicked = true; mouse.clickX = p.x; mouse.clickY = p.y;
  }

  // Touch: left half of the screen is a virtual stick, right half has two
  // buttons drawn by the renderer (PASS bottom-right, SHOOT above it).
  let stickId = null;
  let stickOrigin = null;
  function onTouchStart(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const p = toGameCoords(t.clientX, t.clientY);
      if (p.x < canvas.width / 2 && stickId === null) {
        stickId = t.identifier; stickOrigin = p; touchMove = { dx: 0, dy: 0 };
      } else if (p.x >= canvas.width / 2) {
        touchAction = p.y > canvas.height - 150 ? 'pass' : 'shoot';
      }
    }
  }
  function onTouchMove(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === stickId && stickOrigin) {
        const p = toGameCoords(t.clientX, t.clientY);
        const dx = p.x - stickOrigin.x, dy = p.y - stickOrigin.y;
        const len = Math.hypot(dx, dy) || 1;
        const cl = Math.min(len, 60) / len;
        touchMove = { dx: dx * cl / 60, dy: dy * cl / 60 };
      }
    }
  }
  function onTouchEnd(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) { stickId = null; stickOrigin = null; touchMove = null; }
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('touchstart', onTouchStart, { passive: false });
  canvas.addEventListener('touchmove', onTouchMove, { passive: false });
  canvas.addEventListener('touchend', onTouchEnd);
  canvas.addEventListener('touchcancel', onTouchEnd);

  return {
    get isTouch() { return 'ontouchstart' in window; },
    down(action) { return keys.has(action); },
    // True once per physical press; the game loop calls this every frame.
    wasPressed(action) {
      if (pressed.has(action)) { pressed.delete(action); return true; }
      return false;
    },
    moveVector() {
      let x = 0, y = 0;
      if (keys.has('left')) x -= 1;
      if (keys.has('right')) x += 1;
      if (keys.has('up')) y -= 1;
      if (keys.has('down')) y += 1;
      if (touchMove) { x += touchMove.dx; y += touchMove.dy; }
      const len = Math.hypot(x, y);
      if (len > 1) { x /= len; y /= len; }
      return { x, y };
    },
    takeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },
    mousePos() { return { x: mouse.x, y: mouse.y }; },
    takeTouchAction() {
      const a = touchAction;
      touchAction = null;
      return a;
    },
    endFrame() { pressed.clear(); },
  };
}
