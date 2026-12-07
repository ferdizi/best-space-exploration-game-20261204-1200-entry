// NULLWIND CARTOGRAPHER v2 — keyboard and mouse.
// One job: turn keys and clicks into game intent.

export function makeInput() {
  return {
    thrust: false, left: false, right: false,
    mouseX: 0, mouseY: 0, clicked: null, // {x, y} once per click
    anyKey: false, // any key pressed this frame (title dismiss / restart)
  };
}

export function bindInput(input, canvas) {
  const down = (e) => {
    if (e.code === 'KeyW' || e.code === 'ArrowUp') input.thrust = true;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = true;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = true;
    input.anyKey = true;
    if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  };
  const up = (e) => {
    if (e.code === 'KeyW' || e.code === 'ArrowUp') input.thrust = false;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = false;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.clicked = {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
    input.anyKey = true;
  });
}

export function keyPressed(input, code) {
  // One-shot key checks are done in main.js via a keydown listener it owns.
  void input;
  void code;
  return false;
}
