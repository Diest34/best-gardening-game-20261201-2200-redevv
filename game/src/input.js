// Hollowbrook Garden: mouse and keyboard. The mouse picks a plot and a tool;
// keys 1-5 pick tools, N ends the day, P pauses, M mutes, R restarts.
import { GRID_COLS, GRID_ROWS } from './config.js';

export function createInput(canvas) {
  return {
    canvas,
    mouseX: -1,
    mouseY: -1,
    mouseIn: false,
    clicked: null, // {x, y} in canvas pixels, consumed by main.js each frame
    key: null, // last key pressed, consumed by main.js each frame
  };
}

export function attachInput(input, onClick, onKey) {
  const { canvas } = input;
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.mouseIn = true;
  });
  canvas.addEventListener('mouseleave', () => {
    input.mouseIn = false;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.mouseX = x;
    input.mouseY = y;
    input.mouseIn = true;
    if (onClick) onClick(x, y);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (onKey) onKey(event.key.toLowerCase());
  });
}

// Plot geometry lives with the renderer; input asks it where a point lands.
export function plotIndexAt(layout, x, y) {
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const px = layout.x0 + col * (layout.plotW + layout.gap);
      const py = layout.y0 + row * (layout.plotH + layout.gap);
      if (x >= px && x < px + layout.plotW && y >= py && y < py + layout.plotH) {
        return row * GRID_COLS + col;
      }
    }
  }
  return -1;
}
