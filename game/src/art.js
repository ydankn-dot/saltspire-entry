// art.js — every figure and card face, drawn from shapes. No image files:
// the keeper, the drowned things, and the cards are all vector silhouettes
// with a lantern-lit rim, so the game ships as code alone.

import { cardDef, RARITY } from './cards.js';

export const W = 1280, H = 840;

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, s, x, y, { size = 16, color = '#e8f0f2', align = 'center', weight = 600, font = 'system-ui, sans-serif' } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function wrapText(ctx, s, x, y, maxW, lineH, opts = {}) {
  const words = s.split(' ');
  const lines = [];
  let line = '';
  ctx.font = `${opts.weight || 500} ${opts.size || 14}px system-ui, sans-serif`;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineH, opts));
  return lines.length;
}

export function drawBackdrop(ctx, time, mood = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mood === 2 ? '#1a0f24' : '#0b1e33');
  g.addColorStop(0.55, mood === 2 ? '#2a1430' : '#123a4d');
  g.addColorStop(1, '#0a2e3a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // moon + halo
  const mx = 1090, my = 118;
  const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 190);
  halo.addColorStop(0, 'rgba(255,233,180,0.5)');
  halo.addColorStop(1, 'rgba(255,233,180,0)');
  ctx.fillStyle = halo; ctx.fillRect(mx - 200, my - 200, 400, 400);
  ctx.fillStyle = '#f7e8bd';
  ctx.beginPath(); ctx.arc(mx, my, 44, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(190,170,130,0.5)';
  for (const [dx, dy, r] of [[-14, -8, 9], [12, 14, 7], [18, -16, 5]]) {
    ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 7); ctx.fill();
  }
  // stars (fixed pattern, twinkle by time)
  ctx.fillStyle = 'rgba(220,240,255,0.8)';
  for (let i = 0; i < 90; i++) {
    const sx = (i * 173.3) % W, sy = (i * 97.7) % 380;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i * 1.7));
    ctx.globalAlpha = tw * 0.75;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // the spire silhouette, far left, its lamp lit
  ctx.fillStyle = 'rgba(6,18,30,0.85)';
  ctx.beginPath();
  ctx.moveTo(38, H); ctx.lineTo(66, 300); ctx.lineTo(78, 210); ctx.lineTo(96, 210);
  ctx.lineTo(108, 300); ctx.lineTo(140, H); ctx.closePath(); ctx.fill();
  ctx.fillRect(70, 182, 34, 30);
  ctx.beginPath(); ctx.moveTo(62, 184); ctx.lineTo(87, 150); ctx.lineTo(112, 184); ctx.closePath(); ctx.fill();
  const lamp = ctx.createRadialGradient(87, 197, 2, 87, 197, 60);
  lamp.addColorStop(0, 'rgba(255,205,110,0.95)');
  lamp.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = lamp; ctx.fillRect(20, 130, 140, 140);
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(87, 197, 7, 0, 7); ctx.fill();
  // sea
  for (let row = 0; row < 4; row++) {
    ctx.strokeStyle = `rgba(127,212,193,${0.16 - row * 0.03})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = 742 + row * 26 + Math.sin(x * 0.02 + time * 1.3 + row * 1.9) * 5;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

export function drawArenaFloor(ctx) {
  const g = ctx.createRadialGradient(640, 600, 60, 640, 600, 620);
  g.addColorStop(0, 'rgba(38,84,96,0.95)');
  g.addColorStop(0.7, 'rgba(22,54,68,0.9)');
  g.addColorStop(1, 'rgba(14,36,50,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(640, 602, 620, 118, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(640, 602, 470, 84, 0, 0, 7); ctx.stroke();
  // cracked flagstones
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) {
    const x = 220 + i * 105;
    ctx.beginPath(); ctx.moveTo(x, 548); ctx.lineTo(x - 34, 656); ctx.stroke();
  }
}

function shadow(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.22, 0, 0, 7); ctx.fill();
}

export function drawKeeper(ctx, x, y, s, time, hurt = 0) {
  const bob = Math.sin(time * 2.1) * 3;
  shadow(ctx, x, y + 6, 58 * s);
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  // cloak
  const cloak = ctx.createLinearGradient(0, -190, 0, 0);
  cloak.addColorStop(0, hurt > 0 ? '#8a4a52' : '#2e6f79');
  cloak.addColorStop(1, '#173d47');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(0, -188);
  ctx.quadraticCurveTo(46, -170, 50, -96);
  ctx.quadraticCurveTo(56, -30, 66, 0);
  ctx.quadraticCurveTo(30, -14, 12, 0);
  ctx.quadraticCurveTo(-6, -16, -22, 0);
  ctx.quadraticCurveTo(-44, -14, -62, 0);
  ctx.quadraticCurveTo(-52, -60, -46, -110);
  ctx.quadraticCurveTo(-40, -172, 0, -188);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
  // hood + face shadow + eyes
  ctx.fillStyle = '#12333d';
  ctx.beginPath(); ctx.arc(0, -162, 27, 0, 7); ctx.fill();
  ctx.fillStyle = '#0a1c24';
  ctx.beginPath(); ctx.ellipse(2, -158, 17, 20, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(-4, -160, 2.6, 0, 7); ctx.arc(9, -160, 2.6, 0, 7); ctx.fill();
  // scarf
  ctx.fillStyle = '#e8b34b';
  ctx.beginPath();
  ctx.moveTo(-24, -136); ctx.quadraticCurveTo(0, -126, 26, -136);
  ctx.lineTo(30, -118); ctx.quadraticCurveTo(0, -108, -28, -118); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(16, -120); ctx.quadraticCurveTo(44 + Math.sin(time * 3) * 5, -92, 38, -58);
  ctx.lineTo(24, -64); ctx.quadraticCurveTo(26, -94, 8, -112); ctx.closePath(); ctx.fill();
  // arm + lantern
  ctx.strokeStyle = '#1d4a55'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(34, -112); ctx.quadraticCurveTo(66, -96, 74, -70); ctx.stroke();
  const sway = Math.sin(time * 2.4) * 4;
  const lx = 78 + sway, ly = -52;
  const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 86);
  glow.addColorStop(0, 'rgba(255,205,110,0.85)');
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow; ctx.fillRect(lx - 90, ly - 90, 180, 180);
  ctx.strokeStyle = '#0e222b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(74, -70); ctx.lineTo(lx, ly - 20); ctx.stroke();
  ctx.fillStyle = '#24343c';
  rr(ctx, lx - 14, ly - 20, 28, 38, 5); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  rr(ctx, lx - 9, ly - 14, 18, 26, 4); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.ellipse(lx, ly, 5, 9 + Math.sin(time * 9) * 1.6, 0, 0, 7); ctx.fill();
  // satchel of cards
  ctx.fillStyle = '#5a4030';
  rr(ctx, -58, -78, 30, 38, 6); ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  rr(ctx, -54, -88, 22, 16, 3); ctx.fill();
  ctx.restore();
}

const BODY = {
  brute: ['#3f6b5a', '#22463a'], moth: ['#8a6f3f', '#57451f'], acolyte: ['#4a3f78', '#2c2450'],
  crab: ['#9c4a34', '#652c1e'], eel: ['#2a6f7f', '#174652'], siltmother: ['#6f6248', '#453d2c'],
  wraith: ['#5a6f8a', '#33455c'], shade: ['#3a3a52', '#1f1f30'], mother: ['#6b3f78', '#3d2450'],
};

export function drawEnemyFigure(ctx, kind, x, y, s, time, flash = 0) {
  const [light, dark] = BODY[kind] || BODY.brute;
  const bob = Math.sin(time * 1.8 + x * 0.01) * 4;
  shadow(ctx, x, y + 6, 64 * s);
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  const grad = ctx.createLinearGradient(0, -200, 0, 0);
  grad.addColorStop(0, flash > 0.4 ? '#f2f2f2' : light);
  grad.addColorStop(1, flash > 0.4 ? '#c9c9c9' : dark);
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2.5;
  const eye = (ex, ey, r = 4, color = '#ffd97a') => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(ex, ey, r, 0, 7); ctx.fill();
  };

  if (kind === 'brute') {
    ctx.beginPath(); ctx.ellipse(0, -86, 62, 88, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -178, 34, 0, 7); ctx.fill(); ctx.stroke();
    for (const side of [-1, 1]) { // arms
      ctx.strokeStyle = dark; ctx.lineWidth = 26; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(side * 52, -128); ctx.quadraticCurveTo(side * 88, -84, side * 80, -34); ctx.stroke();
      ctx.fillStyle = light; ctx.beginPath(); ctx.arc(side * 80, -30, 17, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(232,220,192,0.9)'; // barnacles
    for (const [bx, by, r] of [[-30, -140, 10], [26, -104, 12], [-14, -64, 9], [38, -160, 8], [-44, -96, 7]]) {
      ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(90,70,50,0.8)';
      ctx.beginPath(); ctx.arc(bx, by, r * 0.4, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(232,220,192,0.9)';
    }
    eye(-12, -184); eye(13, -184);
    ctx.strokeStyle = '#12241c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-14, -160); ctx.quadraticCurveTo(0, -170, 15, -159); ctx.stroke();
  } else if (kind === 'moth') {
    const flap = Math.sin(time * 10) * 0.35;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * 14, -128); ctx.rotate(side * (0.5 + flap));
      ctx.fillStyle = 'rgba(232,196,130,0.85)';
      ctx.beginPath(); ctx.ellipse(side * 58, 0, 62, 30, side * 0.4, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(side * 44, 38, 44, 22, side * 0.7, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(90,60,30,0.7)';
      ctx.beginPath(); ctx.arc(side * 74, -6, 10, 0, 7); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(0, -104, 26, 66, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -172, 24, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = dark; ctx.lineWidth = 4;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 8, -192);
      ctx.quadraticCurveTo(side * 34, -224, side * 48, -208); ctx.stroke();
    }
    eye(-9, -176, 6, '#ff9a3c'); eye(9, -176, 6, '#ff9a3c');
  } else if (kind === 'acolyte') {
    ctx.beginPath();
    ctx.moveTo(0, -206); ctx.quadraticCurveTo(48, -180, 44, -100);
    ctx.quadraticCurveTo(50, -34, 60, 0); ctx.lineTo(-60, 0);
    ctx.quadraticCurveTo(-50, -60, -44, -110); ctx.quadraticCurveTo(-42, -184, 0, -206);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#14102a';
    ctx.beginPath(); ctx.ellipse(0, -168, 21, 27, 0, 0, 7); ctx.fill();
    eye(-8, -172, 3.4, '#b79ced'); eye(8, -172, 3.4, '#b79ced');
    ctx.strokeStyle = '#8a7fd4'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-30, -60); ctx.quadraticCurveTo(0, -44, 30, -60); ctx.stroke();
    // candle
    ctx.fillStyle = '#e8dcc0'; rr(ctx, 40, -84, 12, 30, 3); ctx.fill();
    const fl = ctx.createRadialGradient(46, -94, 2, 46, -94, 44);
    fl.addColorStop(0, 'rgba(183,156,237,0.9)'); fl.addColorStop(1, 'rgba(183,156,237,0)');
    ctx.fillStyle = fl; ctx.fillRect(0, -140, 92, 92);
    ctx.fillStyle = '#cdbcf5';
    ctx.beginPath(); ctx.ellipse(46, -94, 5, 10, 0, 0, 7); ctx.fill();
  } else if (kind === 'crab') {
    ctx.strokeStyle = dark; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(side * 48, -52 - i * 8);
      ctx.quadraticCurveTo(side * 92, -44 - i * 16, side * 100, -6 - i * 4); ctx.stroke();
    }
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(0, -78, 76, 56, 0, Math.PI, 0); ctx.lineTo(76, -40);
    ctx.quadraticCurveTo(0, -18, -76, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3;
    for (const dx of [-40, 0, 40]) { ctx.beginPath(); ctx.moveTo(dx, -128); ctx.quadraticCurveTo(dx * 1.2, -84, dx, -46); ctx.stroke(); }
    for (const side of [-1, 1]) { // claws
      const lift = Math.sin(time * 2.6 + side) * 6;
      ctx.strokeStyle = dark; ctx.lineWidth = 16;
      ctx.beginPath(); ctx.moveTo(side * 62, -66); ctx.quadraticCurveTo(side * 96, -92, side * 98, -118 + lift); ctx.stroke();
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(side * 98, -130 + lift, 24, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0e222b';
      ctx.beginPath(); ctx.moveTo(side * 98, -154 + lift); ctx.lineTo(side * 116, -128 + lift); ctx.lineTo(side * 98, -112 + lift); ctx.closePath(); ctx.fill();
      // eye stalks
      ctx.strokeStyle = dark; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(side * 16, -126); ctx.lineTo(side * 22, -152); ctx.stroke();
      eye(side * 22, -156, 6);
    }
  } else if (kind === 'eel') {
    ctx.strokeStyle = grad; ctx.lineCap = 'round';
    ctx.lineWidth = 40;
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const ex = -86 + t * 150, ey = -36 - t * 118 + Math.sin(t * 6.4 + time * 3.2) * 20;
      i === 0 ? ctx.moveTo(ex, ey) : ctx.lineTo(ex, ey);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(127,212,193,0.55)'; ctx.lineWidth = 7;
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const ex = -86 + t * 150, ey = -48 - t * 118 + Math.sin(t * 6.4 + time * 3.2) * 20;
      i === 0 ? ctx.moveTo(ex, ey) : ctx.lineTo(ex, ey);
    }
    ctx.stroke();
    const hx = 64, hy = -154 + Math.sin(6.4 + time * 3.2) * 20;
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(hx, hy, 34, 24, -0.5, 0, 7); ctx.fill(); ctx.stroke();
    eye(hx + 8, hy - 10, 5, '#aef2e2');
    ctx.fillStyle = '#e8f6f2'; // teeth
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(hx + 12 + i * 8, hy + 10); ctx.lineTo(hx + 16 + i * 8, hy + 22); ctx.lineTo(hx + 20 + i * 8, hy + 10);
      ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'siltmother') {
    ctx.beginPath();
    ctx.moveTo(-72, 0); ctx.quadraticCurveTo(-78, -90, -34, -138);
    ctx.quadraticCurveTo(0, -176, 38, -140); ctx.quadraticCurveTo(78, -96, 72, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (const [dx, dy, r] of [[-36, -70, 16], [24, -52, 20], [40, -108, 12], [-12, -116, 13]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill();
    }
    for (const side of [-1, 1]) { // dripping arms
      ctx.strokeStyle = dark; ctx.lineWidth = 20; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(side * 58, -96); ctx.quadraticCurveTo(side * 88, -58, side * 82, -16); ctx.stroke();
    }
    eye(-16, -128, 5, '#e8dcc0'); eye(16, -128, 5, '#e8dcc0');
    ctx.strokeStyle = '#241e12'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, -92, 17, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    // reeds in her hair
    ctx.strokeStyle = '#5a7a4a'; ctx.lineWidth = 4;
    for (const dx of [-26, -8, 12, 28]) {
      ctx.beginPath(); ctx.moveTo(dx, -158); ctx.quadraticCurveTo(dx + 6, -190, dx + 14, -204); ctx.stroke();
    }
  } else if (kind === 'wraith') {
    const sway = Math.sin(time * 1.6) * 7;
    ctx.translate(sway, -16);
    ctx.beginPath(); // bell
    ctx.moveTo(-16, -206); ctx.lineTo(16, -206);
    ctx.quadraticCurveTo(30, -150, 52, -96); ctx.lineTo(62, -66); ctx.lineTo(-62, -66);
    ctx.lineTo(-52, -96); ctx.quadraticCurveTo(-30, -150, -16, -206);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.ellipse(-22, -140, 12, 44, 0.18, 0, 7); ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(0, -48, 15, 0, 7); ctx.fill(); // clapper head
    eye(-6, -52, 3.4, '#aef2e2'); eye(6, -52, 3.4, '#aef2e2');
    ctx.strokeStyle = 'rgba(174,242,226,0.5)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, -120, 74 + i * 16, Math.PI * (0.15 + i * 0.05), Math.PI * (0.5 + i * 0.05));
      ctx.stroke();
    }
  } else if (kind === 'shade') {
    ctx.beginPath(); // long coat
    ctx.moveTo(-30, -168); ctx.lineTo(30, -168); ctx.lineTo(48, 0); ctx.lineTo(-48, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#14142a';
    ctx.beginPath(); ctx.ellipse(0, -188, 20, 24, 0, 0, 7); ctx.fill();
    ctx.fillStyle = grad; // harbormaster hat
    ctx.fillRect(-32, -214, 64, 9);
    rr(ctx, -21, -240, 42, 28, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8b34b'; ctx.fillRect(-21, -220, 42, 6);
    eye(-7, -190, 3.2, '#f2c14e'); eye(7, -190, 3.2, '#f2c14e');
    ctx.fillStyle = '#e8dcc0'; // ledger
    ctx.save(); ctx.translate(46, -104); ctx.rotate(-0.16);
    rr(ctx, -6, -30, 44, 58, 4); ctx.fill();
    ctx.strokeStyle = '#8a7f6a'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(2, -18 + i * 12); ctx.lineTo(32, -18 + i * 12); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = '#e8b34b'; // brass buttons
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, -140 + i * 30, 3.4, 0, 7); ctx.fill(); }
  } else { // mother
    ctx.beginPath(); // wave dress
    ctx.moveTo(0, -216);
    ctx.quadraticCurveTo(58, -196, 62, -120);
    ctx.quadraticCurveTo(84, -50, 104, 0);
    ctx.quadraticCurveTo(66, -22, 34, 0); ctx.quadraticCurveTo(0, -24, -34, 0);
    ctx.quadraticCurveTo(-66, -22, -104, 0);
    ctx.quadraticCurveTo(-84, -50, -62, -120);
    ctx.quadraticCurveTo(-58, -196, 0, -216);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(174,242,226,0.5)'; ctx.lineWidth = 3;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      for (let x = -78 + r * 12; x <= 78 - r * 12; x += 8) {
        const y = -44 - r * 34 + Math.sin(x * 0.09 + time * 2.4 + r) * 5;
        x === -78 + r * 12 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (const side of [-1, 1]) { // long arms
      ctx.strokeStyle = dark; ctx.lineWidth = 17; ctx.lineCap = 'round';
      const wave = Math.sin(time * 1.7 + side * 2) * 10;
      ctx.beginPath(); ctx.moveTo(side * 48, -168);
      ctx.quadraticCurveTo(side * 102, -128 + wave, side * 112, -66 + wave); ctx.stroke();
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(side * 112, -60 + wave, 12, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#241430';
    ctx.beginPath(); ctx.ellipse(0, -196, 23, 29, 0, 0, 7); ctx.fill();
    eye(-9, -200, 4, '#ff9ecb'); eye(9, -200, 4, '#ff9ecb');
    // crown of shells
    ctx.fillStyle = '#e8dcc0';
    for (let i = -2; i <= 2; i++) {
      ctx.save(); ctx.translate(i * 17, -232 - (2 - Math.abs(i)) * 7); ctx.rotate(i * 0.3);
      ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(11, 2, 0, 8); ctx.quadraticCurveTo(-11, 2, 0, -20);
      ctx.fill(); ctx.restore();
    }
  }
  ctx.restore();
}

export function drawCardFace(ctx, x, y, w, h, inst, { hover = false, selected = false, disabled = false, angle = 0 } = {}) {
  const def = cardDef(inst);
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  ctx.translate(-w / 2, -h / 2);
  const u = w / 150; // unit scale; faces are designed at 150x210
  ctx.scale(u, u);
  const Wc = 150, Hc = 210;
  // shadow + body
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(ctx, 3, 6, Wc, Hc, 13); ctx.fill();
  const body = ctx.createLinearGradient(0, 0, 0, Hc);
  if (def.type === 'curse') { body.addColorStop(0, '#4a4234'); body.addColorStop(1, '#2c261c'); }
  else if (def.type === 'attack') { body.addColorStop(0, '#5c3436'); body.addColorStop(1, '#38202a'); }
  else if (def.type === 'power') { body.addColorStop(0, '#3d3468'); body.addColorStop(1, '#241d44'); }
  else { body.addColorStop(0, '#274b5c'); body.addColorStop(1, '#162e3d'); }
  ctx.fillStyle = body;
  rr(ctx, 0, 0, Wc, Hc, 13); ctx.fill();
  ctx.strokeStyle = selected ? '#ffd97a' : hover ? '#e8f0f2' : 'rgba(232,220,192,0.65)';
  ctx.lineWidth = selected ? 4 : 2;
  rr(ctx, 1, 1, Wc - 2, Hc - 2, 12); ctx.stroke();
  // art window
  const art = ctx.createLinearGradient(0, 34, 0, 118);
  art.addColorStop(0, `hsl(${def.hue} 55% 42%)`);
  art.addColorStop(1, `hsl(${def.hue + 40} 60% 20%)`);
  ctx.fillStyle = art;
  rr(ctx, 10, 36, Wc - 20, 80, 8); ctx.fill();
  ctx.save();
  rr(ctx, 10, 36, Wc - 20, 80, 8); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.arc(112, 54, 17, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  for (let r = 0; r < 2; r++) {
    ctx.beginPath();
    for (let px = 8; px <= 142; px += 8) {
      const py = 100 + r * 9 + Math.sin(px * 0.11 + r * 2) * 3.4;
      px === 8 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  text(ctx, def.glyph, Wc / 2, 74, { size: def.glyph.length > 1 ? 34 : 44, color: 'rgba(255,246,220,0.95)', weight: 700 });
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5;
  rr(ctx, 10, 36, Wc - 20, 80, 8); ctx.stroke();
  // name banner
  ctx.fillStyle = 'rgba(10,20,30,0.82)';
  rr(ctx, 8, 7, Wc - 16, 25, 7); ctx.fill();
  text(ctx, def.name, Wc / 2 + 11, 20, { size: def.name.length > 15 ? 11.5 : def.name.length > 12 ? 13 : 14.5, color: '#f7ead0', weight: 700 });
  // cost orb
  const orb = ctx.createRadialGradient(17, 17, 3, 20, 20, 19);
  orb.addColorStop(0, '#ffe9a8'); orb.addColorStop(1, '#d98a2b');
  ctx.fillStyle = def.type === 'curse' ? '#6a5f4a' : orb;
  ctx.beginPath(); ctx.arc(20, 20, 17, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a4d14'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, def.type === 'curse' ? '—' : String(def.cost), 20, 21, { size: 19, color: '#3a2408', weight: 800 });
  // type + rarity
  text(ctx, def.type.toUpperCase(), Wc / 2, 127, { size: 10.5, color: RARITY[def.rarity].color, weight: 700 });
  ctx.fillStyle = RARITY[def.rarity].color;
  ctx.save(); ctx.translate(Wc / 2, 138); ctx.rotate(Math.PI / 4);
  ctx.fillRect(-3.4, -3.4, 6.8, 6.8); ctx.restore();
  // rules text
  wrapText(ctx, def.text, Wc / 2, 156, Wc - 24, 16, { size: 13.5, color: '#eef4f2', weight: 500 });
  if (disabled) {
    ctx.fillStyle = 'rgba(8,14,22,0.55)';
    rr(ctx, 0, 0, Wc, Hc, 13); ctx.fill();
  }
  ctx.restore();
}

export function drawPile(ctx, x, y, count, label, glyph, color) {
  ctx.save();
  ctx.translate(x, y);
  for (let i = 2; i >= 0; i--) {
    ctx.fillStyle = i === 0 ? color : 'rgba(20,40,54,0.9)';
    rr(ctx, -30 + i * 3, -42 - i * 3, 60, 84, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(232,220,192,0.7)'; ctx.lineWidth = 1.6;
    rr(ctx, -30 + i * 3, -42 - i * 3, 60, 84, 8); ctx.stroke();
  }
  text(ctx, glyph, 0, -8, { size: 26, color: '#ffd97a', weight: 700 });
  ctx.fillStyle = '#0e222b';
  ctx.beginPath(); ctx.arc(26, 34, 15, 0, 7); ctx.fill();
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(count), 26, 35, { size: 15, color: '#fff', weight: 800 });
  text(ctx, label, 0, 58, { size: 12.5, color: '#cfe3ec', weight: 600 });
  ctx.restore();
}
