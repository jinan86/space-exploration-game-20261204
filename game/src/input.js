// input.js — keyboard and mouse state for Vela Drift.
// WASD / arrows thrust, Space brakes, E scans, P pauses, R restarts, Enter
// starts. Clicking the star chart sets a navigation target the autopilot
// steers toward; clicking again clears it.
export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    brake: false, scan: false, pause: false, restart: false, start: false,
    mouseX: 0, mouseY: 0, clicked: false, clickX: 0, clickY: 0,
  };
}

export function bindInput(input, canvas) {
  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'brake',
    KeyE: 'scan',
    KeyP: 'pause',
    KeyR: 'restart',
    Enter: 'start',
  };
  window.addEventListener('keydown', (event) => {
    const field = keyMap[event.code];
    if (field) {
      input[field] = true;
      if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    const field = keyMap[event.code];
    if (field) input[field] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clicked = true;
    input.clickX = event.clientX - rect.left;
    input.clickY = event.clientY - rect.top;
  });
}
