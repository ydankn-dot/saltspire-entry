// input.js — mouse and keyboard, translated into named actions. It reads the
// hit rectangles render.js registered last frame (topmost = last drawn) and
// hands main.js a plain {action, data}; it never touches run state itself.

export function attachInput(canvas, ui, onAction) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * 1280,
      y: (event.clientY - rect.top) / rect.height * 840,
    };
  };
  const topHit = (p) => {
    for (let i = ui.hits.length - 1; i >= 0; i--) {
      const r = ui.hits[i];
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return r;
    }
    return null;
  };
  canvas.addEventListener('mousemove', (event) => {
    ui.mouse = toGame(event);
    ui.hoverHit = topHit(ui.mouse);
  });
  canvas.addEventListener('click', (event) => {
    ui.mouse = toGame(event);
    const r = topHit(ui.mouse);
    if (r && r.action !== 'none') onAction(r.action, r.data);
    else onAction('empty', null);
  });
  canvas.addEventListener('touchstart', (event) => {
    const t = event.touches[0];
    ui.mouse = toGame(t);
    ui.hoverHit = topHit(ui.mouse);
  }, { passive: true });
  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    if (k >= '1' && k <= '9') onAction('cardKey', Number(k) - 1);
    else if (k === 'e' || k === ' ') { event.preventDefault(); onAction('endTurn', null); }
    else if (k === 'd') onAction('deck', null);
    else if (k === 'h') onAction('help', null);
    else if (k === 'escape') onAction('escape', null);
  });
}
