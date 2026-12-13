// render.js — screens and layout: title, the room map, combat with its hand
// and intents, rewards, shop, rest, events. Every clickable thing registers a
// hit rectangle in ui.hits for input.js; nothing here mutates the run.

import { W, H, rr, text, wrapText, drawBackdrop, drawArenaFloor, drawKeeper, drawEnemyFigure, drawCardFace, drawPile } from './art.js';
import { cardDef, RELIC_BY_ID, STATUS_INFO } from './cards.js';
import { intentLabel, intentDamage } from './enemies.js';
import { NODE_INFO, FLOORS, COLS, reachableNodes, DIFFICULTIES } from './state.js';
import { playable } from './combat.js';
import { isMuted } from './audio.js';

function hit(ui, x, y, w, h, action, data = null, tip = null) {
  const rect = { x, y, w, h, action, data, tip };
  ui.hits.push(rect);
  return rect;
}
function hovering(ui, r) {
  return ui.mouse.x >= r.x && ui.mouse.x <= r.x + r.w && ui.mouse.y >= r.y && ui.mouse.y <= r.y + r.h;
}

export function button(ctx, ui, x, y, w, h, label, action, data = null, { primary = false, disabled = false, size = 17 } = {}) {
  const r = hit(ui, x, y, w, h, disabled ? 'none' : action, data);
  const hov = !disabled && hovering(ui, r);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (disabled) { g.addColorStop(0, '#33424e'); g.addColorStop(1, '#22303a'); }
  else if (primary) { g.addColorStop(0, hov ? '#f7c95c' : '#e8b34b'); g.addColorStop(1, hov ? '#d98a2b' : '#b96f1e'); }
  else { g.addColorStop(0, hov ? '#2e5a6b' : '#21485a'); g.addColorStop(1, hov ? '#21485a' : '#17333f'); }
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, 11); ctx.fill();
  ctx.strokeStyle = primary ? '#7a4d14' : 'rgba(232,220,192,0.55)';
  ctx.lineWidth = 2; rr(ctx, x, y, w, h, 11); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, { size, color: disabled ? '#8aa0ac' : primary ? '#3a2408' : '#eef4f2', weight: 750 });
  return r;
}

function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.fillStyle = `rgba(10,26,38,${alpha})`;
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.5)';
  ctx.lineWidth = 2; rr(ctx, x, y, w, h, 16); ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, bg = 'rgba(0,0,0,0.55)') {
  ctx.fillStyle = bg; rr(ctx, x, y, w, h, h / 2); ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    rr(ctx, x + 1.5, y + 1.5, Math.max(h - 3, (w - 3) * Math.min(1, frac)), h - 3, (h - 3) / 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.2;
  rr(ctx, x, y, w, h, h / 2); ctx.stroke();
}

function statusChips(ctx, status, cx, y) {
  const entries = Object.entries(status).filter(([, n]) => n > 0);
  if (!entries.length) return;
  const w = entries.length * 52 - 6;
  entries.forEach(([key, n], i) => {
    const info = STATUS_INFO[key];
    if (!info) return;
    const x = cx - w / 2 + i * 52;
    ctx.fillStyle = 'rgba(8,20,30,0.88)';
    rr(ctx, x, y, 46, 24, 12); ctx.fill();
    ctx.strokeStyle = info.color; ctx.lineWidth = 1.6;
    rr(ctx, x, y, 46, 24, 12); ctx.stroke();
    text(ctx, `${info.glyph} ${n}`, x + 23, y + 13, { size: 14, color: info.color, weight: 750 });
  });
}

export function render(ctx, run, ui) {
  ui.hits = [];
  const mood = run.screen === 'combat' && run.combat && run.combat.nodeType === 'boss' ? 2 : 0;
  drawBackdrop(ctx, ui.time, mood);
  if (run.screen === 'title') drawTitle(ctx, run, ui);
  else {
    if (run.screen === 'combat' || run.screen === 'reward') drawCombat(ctx, run, ui);
    else if (run.screen === 'map') drawMap(ctx, run, ui);
    else if (run.screen === 'shop') drawShop(ctx, run, ui);
    else if (run.screen === 'rest') drawRest(ctx, run, ui);
    else if (run.screen === 'event') drawEvent(ctx, run, ui);
    else if (run.screen === 'treasure') drawTreasure(ctx, run, ui);
    else if (run.screen === 'victory' || run.screen === 'defeat') drawEnd(ctx, run, ui);
    if (run.screen !== 'victory' && run.screen !== 'defeat') drawTopBar(ctx, run, ui);
  }
  drawParticles(ctx, ui);
  drawFloaters(ctx, ui);
  if (run.overlay) drawOverlay(ctx, run, ui);
  if (ui.toast && ui.time < ui.toast.until) {
    ctx.globalAlpha = Math.min(1, (ui.toast.until - ui.time) / 0.4);
    panel(ctx, W / 2 - 300, 66, 600, 44, 0.92);
    text(ctx, ui.toast.text, W / 2, 89, { size: 17, color: '#ffe9a8', weight: 650 });
    ctx.globalAlpha = 1;
  }
  if (ui.hoverHit && ui.hoverHit.tip && !run.overlay) {
    const tip = ui.hoverHit.tip;
    ctx.font = '500 14px system-ui, sans-serif';
    const w = Math.min(340, ctx.measureText(tip).width + 28);
    const x = Math.max(8, Math.min(W - w - 8, ui.mouse.x - w / 2));
    const y = Math.min(H - 76, ui.mouse.y + 24);
    panel(ctx, x, y, w, 52, 0.95);
    wrapText(ctx, tip, x + w / 2, y + 18, w - 22, 17, { size: 13.5, color: '#eef4f2' });
  }
}

function drawTopBar(ctx, run, ui) {
  ctx.fillStyle = 'rgba(6,18,28,0.82)';
  ctx.fillRect(0, 0, W, 54);
  ctx.strokeStyle = 'rgba(232,179,75,0.4)';
  ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(W, 54); ctx.stroke();
  // keeper + hp
  text(ctx, '♥', 30, 28, { size: 21, color: '#ff7a6b' });
  bar(ctx, 48, 17, 170, 21, run.hp / run.maxHp, run.hp / run.maxHp > 0.3 ? '#c94f4f' : '#ff5d5d');
  text(ctx, `${run.hp} / ${run.maxHp}`, 133, 28, { size: 14.5, weight: 800 });
  text(ctx, `◉ ${run.gold}`, 268, 28, { size: 18, color: '#f2c14e', weight: 800 });
  text(ctx, `Room ${Math.max(1, run.floor)} / ${FLOORS}`, 378, 28, { size: 16, color: '#cfe3ec', weight: 650 });
  text(ctx, `Score ${run.score}`, 502, 28, { size: 16, color: '#9db4c0', weight: 600 });
  // relics
  run.relics.forEach((id, i) => {
    const relic = RELIC_BY_ID[id];
    const x = 592 + i * 42;
    ctx.fillStyle = 'rgba(38,64,80,0.9)';
    ctx.beginPath(); ctx.arc(x + 17, 27, 17, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, relic.glyph, x + 17, 28, { size: 17, color: '#ffe9a8' });
    hit(ui, x, 10, 34, 34, 'relic', id, `${relic.name} — ${relic.text}`);
  });
  button(ctx, ui, 1012, 9, 118, 36, `Deck (${run.deck.length})`, 'deck', null, { size: 15 });
  button(ctx, ui, 1140, 9, 52, 36, '?', 'help', null, { size: 18 });
  button(ctx, ui, 1200, 9, 52, 36, isMuted() ? '✕♪' : '♪', 'mute', null, { size: 17 });
}

function drawTitle(ctx, run, ui) {
  drawArenaFloor(ctx);
  drawKeeper(ctx, 300, 612, 1.25, ui.time);
  drawEnemyFigure(ctx, 'mother', 1010, 616, 1.05, ui.time);
  drawEnemyFigure(ctx, 'moth', 838, 560, 0.62, ui.time);
  text(ctx, 'SALTSPIRE', W / 2, 138, { size: 96, color: '#f7ead0', weight: 850, font: 'Georgia, serif' });
  text(ctx, 'a roguelike deckbuilder', W / 2, 196, { size: 25, color: '#7fd4c1', weight: 600, font: 'Georgia, serif' });
  wrapText(ctx, 'Climb the drowned spire room by room. Read every enemy intent, spend your lantern-light wisely, and build a deck that can face the Mother of Low Water.',
    W / 2, 238, 640, 24, { size: 17, color: '#d8e8ee' });
  panel(ctx, W / 2 - 330, 318, 660, 268);
  text(ctx, 'CHOOSE YOUR TIDE', W / 2, 348, { size: 15, color: '#e8b34b', weight: 800 });
  DIFFICULTIES.forEach((d, i) => {
    const x = W / 2 - 300 + i * 208;
    const chosen = run.difficulty.id === d.id;
    const r = hit(ui, x, 368, 192, 92, 'difficulty', d.id);
    ctx.fillStyle = chosen ? 'rgba(232,179,75,0.22)' : 'rgba(20,44,60,0.85)';
    rr(ctx, x, 368, 192, 92, 12); ctx.fill();
    ctx.strokeStyle = chosen ? '#ffd97a' : hovering(ui, r) ? '#cfe3ec' : 'rgba(157,180,192,0.5)';
    ctx.lineWidth = chosen ? 3 : 1.6;
    rr(ctx, x, 368, 192, 92, 12); ctx.stroke();
    text(ctx, d.name, x + 96, 392, { size: 19, color: chosen ? '#ffe9a8' : '#eef4f2', weight: 800 });
    wrapText(ctx, d.text, x + 96, 418, 172, 17, { size: 13, color: '#b9cfda' });
  });
  button(ctx, ui, W / 2 - 170, 482, 340, 62, '⚔  Begin the climb', 'start', null, { primary: true, size: 23 });
  button(ctx, ui, W / 2 - 110, 606, 220, 44, 'How to play', 'help', null, { size: 16 });
  text(ctx, `Seed ${run.seed} · every run of this seed climbs the same spire`, W / 2, 682, { size: 14, color: '#8aa0ac' });
  text(ctx, 'Mouse: click cards and rooms · Keys: 1–9 pick a card, E end turn, D deck, H help', W / 2, 794, { size: 15, color: '#9db4c0' });
}

const ENEMY_X = { 1: [884], 2: [752, 1032], 3: [668, 884, 1100] };
export function enemyPos(c, i) {
  const xs = ENEMY_X[Math.min(3, c.enemies.length)] || ENEMY_X[3];
  return { x: xs[i], y: 592, s: c.enemies[i].kind === 'mother' ? 1.18 : c.enemies.length > 2 ? 0.78 : 0.92 };
}

function drawCombat(ctx, run, ui) {
  const c = run.combat;
  drawArenaFloor(ctx);
  const hurt = ui.heroFlash > 0 ? 1 : 0;
  drawKeeper(ctx, 288, 600, 1.02, ui.time, hurt);
  // hero plate
  bar(ctx, 188, 618, 200, 22, run.hp / run.maxHp, '#c94f4f');
  text(ctx, `${run.hp} / ${run.maxHp}`, 288, 630, { size: 15, weight: 800 });
  if (c.heroBlock > 0) {
    ctx.fillStyle = '#2a5a7f';
    ctx.beginPath(); ctx.arc(178, 629, 17, 0, 7); ctx.fill();
    ctx.strokeStyle = '#a8c8e8'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, `⛨${c.heroBlock}`, 178, 630, { size: 13.5, weight: 800 });
  }
  statusChips(ctx, c.heroStatus, 288, 646);
  text(ctx, 'The Keeper', 288, 596 - 218, { size: 15, color: '#cfe3ec', weight: 650 });

  c.enemies.forEach((enemy, i) => {
    const { x, y, s } = enemyPos(c, i);
    if (enemy.dead) {
      ctx.globalAlpha = 0.28;
      drawEnemyFigure(ctx, enemy.kind, x, y + 26, s * 0.9, ui.time, 0);
      ctx.globalAlpha = 1;
      text(ctx, '✕', x, y - 90 * s, { size: 34, color: '#8aa0ac', weight: 800 });
      return;
    }
    const selected = c.selected != null && cardDef(c.hand[c.selected]).target === 'enemy';
    if (selected) {
      ctx.strokeStyle = `rgba(255,217,122,${0.65 + Math.sin(ui.time * 6) * 0.3})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, y + 4, 92 * s, 24 * s, 0, 0, 7); ctx.stroke();
    }
    drawEnemyFigure(ctx, enemy.kind, x, y, s, ui.time, enemy.flash);
    hit(ui, x - 86 * s, y - 248 * s, 172 * s, 252 * s, 'enemy', i, `${enemy.name} — ${enemy.blurb}`);
    // intent bubble
    const label = intentLabel(enemy.intent, enemy);
    const danger = intentDamage(enemy.intent, enemy) >= 12;
    ctx.font = '800 19px system-ui, sans-serif';
    const bw = Math.max(74, ctx.measureText(label).width + 34);
    const bx = x - bw / 2, by = y - 300 * s;
    ctx.fillStyle = danger ? 'rgba(120,32,40,0.94)' : 'rgba(10,26,38,0.92)';
    rr(ctx, bx, by, bw, 40, 20); ctx.fill();
    ctx.strokeStyle = danger ? '#ff8a7a' : '#e8b34b'; ctx.lineWidth = 2;
    rr(ctx, bx, by, bw, 40, 20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 8, by + 40); ctx.lineTo(x + 8, by + 40); ctx.lineTo(x, by + 52); ctx.closePath();
    ctx.fillStyle = danger ? 'rgba(120,32,40,0.94)' : 'rgba(10,26,38,0.92)'; ctx.fill();
    text(ctx, label, x, by + 21, { size: 19, color: danger ? '#ffd9d2' : '#ffe9a8', weight: 800 });
    // name + hp
    text(ctx, enemy.name, x, y + 26, { size: 16.5, color: '#f2e8d8', weight: 750 });
    bar(ctx, x - 82, y + 38, 164, 20, enemy.hp / enemy.maxHp, '#c94f4f');
    text(ctx, `${enemy.hp} / ${enemy.maxHp}`, x, y + 49, { size: 13.5, weight: 800 });
    if (enemy.block > 0) {
      ctx.fillStyle = '#2a5a7f';
      ctx.beginPath(); ctx.arc(x - 96, y + 48, 16, 0, 7); ctx.fill();
      ctx.strokeStyle = '#a8c8e8'; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, `⛨${enemy.block}`, x - 96, y + 49, { size: 12.5, weight: 800 });
    }
    statusChips(ctx, enemy.status, x, y + 64);
  });

  if (run.screen === 'reward') { drawReward(ctx, run, ui); return; }

  // turn banner / prompt
  if (c.phase === 'enemy') text(ctx, 'The drowned things move…', W / 2, 88, { size: 20, color: '#ff9a8a', weight: 750 });
  else if (c.selected != null) {
    const def = cardDef(c.hand[c.selected]);
    text(ctx, def.target === 'enemy' ? `Choose a target for ${def.name}` : `Click again to play ${def.name}`, W / 2, 88, { size: 20, color: '#ffe9a8', weight: 750 });
  } else text(ctx, `Your turn ${c.turn} — play cards, then end the turn`, W / 2, 88, { size: 17, color: '#b9cfda', weight: 600 });

  // energy orb
  const ex = 118, ey = 726;
  const orb = ctx.createRadialGradient(ex - 12, ey - 14, 8, ex, ey, 56);
  orb.addColorStop(0, '#ffe9a8'); orb.addColorStop(0.6, '#e8a33c'); orb.addColorStop(1, '#9c5c14');
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(ex, ey, 52, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a4d14'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, `${c.energy}`, ex, ey - 8, { size: 40, color: '#3a2408', weight: 850 });
  text(ctx, `/ ${c.maxEnergy} light`, ex, ey + 24, { size: 13.5, color: '#5c3a10', weight: 750 });

  drawPile(ctx, 238, 726, c.drawPile.length, 'Draw pile', '✦', '#21485a');
  hit(ui, 204, 678, 68, 104, 'pile', 'draw');
  drawPile(ctx, 1052, 726, c.discard.length, 'Discard', '↻', '#3d3468');
  hit(ui, 1018, 678, 68, 104, 'pile', 'discard');
  if (c.exhaust.length) {
    text(ctx, `Exhausted ${c.exhaust.length}`, 1052, 806, { size: 13, color: '#8aa0ac' });
    hit(ui, 1002, 792, 100, 26, 'pile', 'exhaust');
  }
  button(ctx, ui, 1116, 636, 148, 58, 'End Turn ⏎', 'endTurn', null,
    { primary: c.phase === 'player', disabled: c.phase !== 'player', size: 19 });

  drawHand(ctx, run, ui);
}

function drawHand(ctx, run, ui) {
  const c = run.combat;
  const n = c.hand.length;
  if (!n) {
    if (c.phase === 'player') text(ctx, 'Your hand is empty — end the turn.', W / 2, 726, { size: 17, color: '#9db4c0' });
    return;
  }
  const cardW = 150, cardH = 210;
  const spread = Math.min(134, 560 / Math.max(1, n - 1 || 1));
  const totalW = spread * (n - 1);
  // hover from last frame's hits
  const hoverIndex = ui.hoverHit && ui.hoverHit.action === 'card' ? ui.hoverHit.data : -1;
  c.hand.forEach((inst, i) => {
    const cx = W / 2 - totalW / 2 + i * spread;
    const angle = (i - (n - 1) / 2) * 0.035;
    const lift = c.selected === i ? 78 : hoverIndex === i ? 52 : 0;
    const x = cx - cardW / 2, y = H - cardH + 8 - lift + Math.abs(i - (n - 1) / 2) * 6;
    hit(ui, x, y, cardW, cardH - 10, 'card', i);
    drawCardFace(ctx, x, y, cardW, cardH, inst, {
      hover: hoverIndex === i, selected: c.selected === i,
      disabled: !playable(run, inst), angle: lift ? 0 : angle,
    });
    // number key hint
    ctx.fillStyle = 'rgba(8,20,30,0.85)';
    ctx.beginPath(); ctx.arc(x + cardW - 16, y + cardH - 34, 12, 0, 7); ctx.fill();
    text(ctx, String(i + 1), x + cardW - 16, y + cardH - 33, { size: 13, color: '#cfe3ec', weight: 750 });
  });
}

function drawReward(ctx, run, ui) {
  const r = run.reward;
  ctx.fillStyle = 'rgba(5,14,22,0.72)';
  ctx.fillRect(0, 54, W, H - 54);
  panel(ctx, 240, 108, 800, 560);
  text(ctx, r.title, W / 2, 156, { size: 40, color: '#ffe9a8', weight: 850, font: 'Georgia, serif' });
  const lines = [];
  if (r.gold) lines.push(`◉ +${r.gold} gold`);
  if (r.relic) lines.push(`${RELIC_BY_ID[r.relic].glyph} Relic: ${RELIC_BY_ID[r.relic].name}`);
  if (r.healed) lines.push(`♥ Healed ${r.healed} HP`);
  text(ctx, lines.join('    '), W / 2, 198, { size: 19, color: '#f2c14e', weight: 700 });
  if (r.relic) text(ctx, RELIC_BY_ID[r.relic].text, W / 2, 226, { size: 15, color: '#b9cfda' });
  text(ctx, 'Choose a card for your deck', W / 2, 264, { size: 20, color: '#eef4f2', weight: 700 });
  r.cards.forEach((inst, i) => {
    const x = W / 2 - 320 + i * 230, y = 292;
    const rect = hit(ui, x, y, 190, 266, 'rewardCard', i);
    drawCardFace(ctx, x, y - (hovering(ui, rect) ? 10 : 0), 190, 266, inst, { hover: hovering(ui, rect) });
  });
  button(ctx, ui, W / 2 - 110, 592, 220, 50, 'Skip the card', 'skipReward', null, { size: 17 });
}

function mapNodePos(node) {
  return { x: 330 + node.col * 103, y: 766 - node.row * 42 };
}

function drawMap(ctx, run, ui) {
  text(ctx, 'The Saltspire', W / 2, 92, { size: 38, color: '#f7ead0', weight: 850, font: 'Georgia, serif' });
  text(ctx, run.at ? 'Choose the next room — the tide only flows upward' : 'Choose where your climb begins', W / 2, 128, { size: 17, color: '#b9cfda' });
  const reachable = new Set(reachableNodes(run).map((n) => run.map.key(n.row, n.col)));
  const { nodes, key } = run.map;
  // paths
  for (const node of nodes.values()) {
    const a = mapNodePos(node);
    for (const k of node.next) {
      const b = mapNodePos(nodes.get(k));
      const live = reachable.has(k) && (!run.at || (node.row === run.at.row && node.col === run.at.col));
      ctx.strokeStyle = live ? 'rgba(255,217,122,0.85)' : 'rgba(157,180,192,0.28)';
      ctx.lineWidth = live ? 3 : 2;
      ctx.setLineDash(live ? [] : [5, 6]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const node of nodes.values()) {
    const { x, y } = mapNodePos(node);
    const info = NODE_INFO[node.type];
    const isHere = run.at && node.row === run.at.row && node.col === run.at.col;
    const isDone = run.at && node.row < run.at.row || isHere;
    const canGo = reachable.has(key(node.row, node.col));
    const r = node.type === 'boss' ? 30 : 21;
    if (canGo) {
      const pulse = 6 + Math.sin(ui.time * 4) * 3;
      ctx.strokeStyle = 'rgba(255,217,122,0.75)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, r + pulse, 0, 7); ctx.stroke();
    }
    ctx.fillStyle = isDone ? 'rgba(30,48,60,0.95)' : 'rgba(14,34,48,0.97)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = isHere ? '#ffd97a' : info.color;
    ctx.lineWidth = isHere ? 3.4 : 2.2; ctx.stroke();
    text(ctx, isDone && !isHere ? '✓' : info.glyph, x, y + 1,
      { size: node.type === 'boss' ? 26 : 19, color: isDone && !isHere ? '#5f7a88' : info.color, weight: 800 });
    if (canGo) hit(ui, x - r - 6, y - r - 6, (r + 6) * 2, (r + 6) * 2, 'node', { row: node.row, col: node.col }, info.label);
  }
  text(ctx, '♛ The Mother of Low Water waits at the top', W / 2, 816, { size: 15.5, color: '#ff9ecb', weight: 650 });
  // legend
  panel(ctx, 36, 196, 196, 300, 0.8);
  text(ctx, 'ROOMS', 134, 224, { size: 14, color: '#e8b34b', weight: 800 });
  Object.values(NODE_INFO).forEach((info, i) => {
    text(ctx, info.glyph, 66, 258 + i * 34, { size: 19, color: info.color, weight: 800 });
    text(ctx, info.label, 92, 258 + i * 34, { size: 15.5, color: '#d8e8ee', align: 'left' });
  });
  // deck summary
  panel(ctx, 1048, 196, 196, 300, 0.8);
  text(ctx, 'YOUR DECK', 1146, 224, { size: 14, color: '#e8b34b', weight: 800 });
  const counts = { attack: 0, skill: 0, power: 0, curse: 0 };
  for (const inst of run.deck) counts[cardDef(inst).type]++;
  [['Attacks', counts.attack, '#ff9a8a'], ['Skills', counts.skill, '#7fd4c1'], ['Powers', counts.power, '#b79ced'], ['Silt', counts.curse, '#a89878']]
    .forEach(([label, n, color], i) => {
      text(ctx, label, 1078, 262 + i * 36, { size: 16, color: '#d8e8ee', align: 'left' });
      text(ctx, String(n), 1214, 262 + i * 36, { size: 17, color, weight: 800 });
    });
  text(ctx, `${run.deck.length} cards · ${run.relics.length} relics`, 1146, 420, { size: 14.5, color: '#9db4c0' });
  button(ctx, ui, 1078, 438, 136, 40, 'View deck', 'deck', null, { size: 15 });
}

function drawShop(ctx, run, ui) {
  const shop = run.shop;
  text(ctx, 'The Drowned Market', W / 2, 96, { size: 38, color: '#f7ead0', weight: 850, font: 'Georgia, serif' });
  text(ctx, '"Everything washed up is for sale, keeper."', W / 2, 132, { size: 16.5, color: '#b9cfda' });
  shop.cards.forEach((item, i) => {
    const x = 120 + i * 212, y = 176;
    if (item.sold) {
      panel(ctx, x, y, 176, 246, 0.5);
      text(ctx, 'SOLD', x + 88, y + 123, { size: 22, color: '#5f7a88', weight: 800 });
      return;
    }
    const afford = run.gold >= item.price;
    const rect = hit(ui, x, y, 176, 292, afford ? 'shopCard' : 'none', i);
    drawCardFace(ctx, x, y - (hovering(ui, rect) && afford ? 8 : 0), 176, 246, item.inst, { hover: hovering(ui, rect), disabled: !afford });
    text(ctx, `◉ ${item.price}`, x + 88, y + 268, { size: 19, color: afford ? '#f2c14e' : '#ff8a7a', weight: 800 });
  });
  shop.relics.forEach((item, i) => {
    const x = 300 + i * 360, y = 512;
    panel(ctx, x, y, 320, 104);
    if (item.sold) { text(ctx, 'SOLD', x + 160, y + 52, { size: 20, color: '#5f7a88', weight: 800 }); return; }
    const relic = RELIC_BY_ID[item.id];
    const afford = run.gold >= item.price;
    hit(ui, x, y, 320, 104, afford ? 'shopRelic' : 'none', i);
    text(ctx, relic.glyph, x + 44, y + 52, { size: 38, color: '#ffe9a8' });
    text(ctx, relic.name, x + 84, y + 30, { size: 19, color: '#f7ead0', weight: 800, align: 'left' });
    wrapText(ctx, relic.text, x + 84, y + 58, 218, 17, { size: 13.5, color: '#b9cfda', align: 'left' });
    text(ctx, `◉ ${item.price}`, x + 272, y + 88, { size: 18, color: afford ? '#f2c14e' : '#ff8a7a', weight: 800 });
  });
  button(ctx, ui, 120, 668, 380, 56, shop.removed ? 'Card removal used' : `Forget a card — ◉ ${shop.removePrice}`,
    'shopRemove', null, { disabled: shop.removed || run.gold < shop.removePrice, size: 18 });
  button(ctx, ui, 780, 668, 380, 56, 'Climb on ↑', 'leave', null, { primary: true, size: 19 });
}

function drawRest(ctx, run, ui) {
  drawArenaFloor(ctx);
  // campfire
  const fx = W / 2, fy = 560;
  const glow = ctx.createRadialGradient(fx, fy - 40, 10, fx, fy - 40, 260);
  glow.addColorStop(0, 'rgba(255,170,80,0.5)'); glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow; ctx.fillRect(fx - 280, fy - 320, 560, 560);
  ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx - 62, fy); ctx.lineTo(fx + 62, fy - 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 62, fy); ctx.lineTo(fx - 62, fy - 16); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const fh = 84 - i * 20 + Math.sin(ui.time * 7 + i * 2.1) * 10;
    ctx.fillStyle = ['rgba(255,120,50,0.85)', 'rgba(255,170,60,0.9)', 'rgba(255,225,150,0.95)'][i];
    ctx.beginPath();
    ctx.moveTo(fx - 30 + i * 9, fy - 14);
    ctx.quadraticCurveTo(fx - 8 + i * 4, fy - fh * 0.6, fx + Math.sin(ui.time * 5 + i) * 7, fy - fh);
    ctx.quadraticCurveTo(fx + 16 - i * 4, fy - fh * 0.55, fx + 30 - i * 9, fy - 14);
    ctx.closePath(); ctx.fill();
  }
  drawKeeper(ctx, fx - 240, 596, 0.95, ui.time);
  text(ctx, 'A Dry Landing', W / 2, 128, { size: 40, color: '#f7ead0', weight: 850, font: 'Georgia, serif' });
  text(ctx, 'For once, the stone is warm and the tide cannot reach you.', W / 2, 168, { size: 17, color: '#b9cfda' });
  const healAmt = Math.floor(run.maxHp * 0.3);
  button(ctx, ui, W / 2 - 430, 648, 400, 84, `♥ Rest — heal ${healAmt} HP`, 'restHeal', null, { primary: true, size: 21 });
  button(ctx, ui, W / 2 + 30, 648, 400, 84, '✦ Sharpen — upgrade a card', 'restUpgrade', null, { size: 21 });
}

function drawEvent(ctx, run, ui) {
  const e = run.event;
  drawArenaFloor(ctx);
  drawKeeper(ctx, 250, 600, 1.0, ui.time);
  panel(ctx, 420, 130, 640, 520);
  text(ctx, '?', 740, 196, { size: 54, color: '#b79ced', weight: 850, font: 'Georgia, serif' });
  text(ctx, e.def.title, 740, 256, { size: 34, color: '#f7ead0', weight: 850, font: 'Georgia, serif' });
  wrapText(ctx, e.def.text, 740, 306, 540, 25, { size: 17.5, color: '#d8e8ee' });
  if (e.result) {
    wrapText(ctx, e.result, 740, 420, 540, 26, { size: 18, color: '#ffe9a8' });
    button(ctx, ui, 590, 540, 300, 58, 'Climb on ↑', 'leave', null, { primary: true, size: 19 });
  } else {
    e.def.choices.forEach((choice, i) => {
      button(ctx, ui, 490, 392 + i * 78, 500, 62, choice.label, 'eventChoice', i, { size: 17.5 });
    });
  }
}

function drawTreasure(ctx, run, ui) {
  const t = run.treasure;
  drawArenaFloor(ctx);
  drawKeeper(ctx, 360, 600, 1.0, ui.time);
  // chest
  const cx = 800, cy = 560;
  const glow = ctx.createRadialGradient(cx, cy - 60, 10, cx, cy - 60, 240);
  glow.addColorStop(0, 'rgba(255,217,122,0.45)'); glow.addColorStop(1, 'rgba(255,217,122,0)');
  ctx.fillStyle = glow; ctx.fillRect(cx - 260, cy - 320, 520, 520);
  ctx.fillStyle = '#5a4030';
  rr(ctx, cx - 110, cy - 60, 220, 92, 10); ctx.fill();
  ctx.fillStyle = '#6f4f38';
  ctx.beginPath(); ctx.arc(cx, cy - 60, 110, Math.PI, 0); ctx.lineTo(cx + 110, cy - 60); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(cx - 110, cy - 60); ctx.lineTo(cx + 110, cy - 60); ctx.stroke();
  ctx.fillStyle = '#e8b34b';
  rr(ctx, cx - 17, cy - 82, 34, 44, 7); ctx.fill();
  ctx.fillStyle = '#3a2408';
  ctx.beginPath(); ctx.arc(cx, cy - 64, 7, 0, 7); ctx.fill();
  text(ctx, 'A Cache Above the Tide Line', W / 2, 150, { size: 38, color: '#f7ead0', weight: 850, font: 'Georgia, serif' });
  const relic = t.relic ? RELIC_BY_ID[t.relic] : null;
  panel(ctx, 480, 210, 640, 150);
  if (relic) {
    text(ctx, `${relic.glyph}  ${relic.name}`, W / 2, 258, { size: 27, color: '#ffe9a8', weight: 800 });
    text(ctx, relic.text, W / 2, 296, { size: 16.5, color: '#d8e8ee' });
  }
  text(ctx, `◉ +${t.gold} gold`, W / 2, relic ? 332 : 282, { size: 21, color: '#f2c14e', weight: 800 });
  button(ctx, ui, W / 2 - 160, 668, 320, 60, 'Take it all', 'treasureTake', null, { primary: true, size: 20 });
}

function drawEnd(ctx, run, ui) {
  const won = run.screen === 'victory';
  drawArenaFloor(ctx);
  if (won) {
    drawKeeper(ctx, W / 2, 560, 1.35, ui.time);
    text(ctx, 'The lamp burns again', W / 2, 128, { size: 52, color: '#ffe9a8', weight: 850, font: 'Georgia, serif' });
    text(ctx, 'The Mother of Low Water gives the spire back. Ships will see your light tonight.', W / 2, 176, { size: 18, color: '#d8e8ee' });
  } else {
    ctx.globalAlpha = 0.75;
    drawEnemyFigure(ctx, run.combat && run.combat.enemies[0] ? run.combat.enemies[0].kind : 'mother', W / 2, 580, 1.2, ui.time);
    ctx.globalAlpha = 1;
    text(ctx, 'The tide takes another keeper', W / 2, 128, { size: 48, color: '#ff9a8a', weight: 850, font: 'Georgia, serif' });
    text(ctx, `You reached room ${run.floor} of ${FLOORS}. The spire keeps your deck — climb again.`, W / 2, 176, { size: 18, color: '#d8e8ee' });
  }
  panel(ctx, W / 2 - 300, 216, 600, 300);
  const rows = [
    ['Final score', run.score], ['Rooms climbed', run.stats.rooms], ['Foes drowned', run.stats.kills],
    ['Cards played', run.stats.cardsPlayed], ['Damage dealt', run.stats.damageDealt],
    ['Gold earned', run.stats.goldEarned], ['Deck size', run.deck.length], ['Relics', run.relics.length],
  ];
  rows.forEach(([label, v], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = W / 2 - 270 + col * 300, y = 262 + row * 62;
    text(ctx, label, x, y, { size: 16, color: '#9db4c0', align: 'left' });
    text(ctx, String(v), x + 240, y, { size: 21, color: i === 0 ? '#ffe9a8' : '#eef4f2', weight: 800, align: 'right' });
  });
  button(ctx, ui, W / 2 - 330, 560, 310, 60, '↻ Climb again (new seed)', 'again', null, { primary: true, size: 18 });
  button(ctx, ui, W / 2 + 20, 560, 310, 60, 'Title screen', 'title', null, { size: 18 });
}

function drawOverlay(ctx, run, ui) {
  const o = run.overlay;
  ctx.fillStyle = 'rgba(4,12,20,0.82)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 90, 70, W - 180, H - 140, 0.96);
  text(ctx, o.title, W / 2, 112, { size: 30, color: '#f7ead0', weight: 850, font: 'Georgia, serif' });
  if (o.kind === 'help') {
    const lines = [
      ['Goal', 'Climb 15 rooms of the Saltspire and defeat the Mother of Low Water. Death ends the run — but every seed can be replayed.'],
      ['Combat', 'You have 3 lantern-light (energy) and draw 5 cards each turn. Click a card, then click an enemy to aim it. Block absorbs damage and fades at your next turn.'],
      ['Intents', 'The bubble over each enemy is its next move: ⚔ attack, ⛨ defend, ↑ buff, ↓ weaken you, ≋ clog your deck with Silt. Plan around it.'],
      ['Statuses', 'Burn ticks at turn start. Vulnerable takes +50% damage. Weak deals −25%. Strength adds damage per hit. Thorns, Regen and Plating guard you.'],
      ['Deckbuilding', 'Win fights to draft 1 of 3 cards. Elites and caches grant relics. Rest to heal or upgrade; shops sell cards, relics and forgetting.'],
      ['Keys', '1–9 pick a card · E or Space end turn · D deck · H help · Esc close / deselect.'],
    ];
    lines.forEach(([head, body], i) => {
      text(ctx, head, 170, 168 + i * 86, { size: 18, color: '#e8b34b', weight: 800, align: 'left' });
      wrapText(ctx, body, 330, 162 + i * 86, 790, 23, { size: 16, color: '#d8e8ee', align: 'left' });
    });
  } else {
    if (o.hint) text(ctx, o.hint, W / 2, 146, { size: 16, color: '#ffe9a8' });
    const cards = o.cards;
    const perRow = 7, cw = 132, ch = 185;
    cards.slice(0, perRow * 3).forEach((inst, i) => {
      const x = W / 2 - (perRow * (cw + 12) - 12) / 2 + (i % perRow) * (cw + 12);
      const y = 168 + Math.floor(i / perRow) * (ch + 14);
      const rect = hit(ui, x, y, cw, ch, o.pick ? 'overlayCard' : 'none', i);
      drawCardFace(ctx, x, y - (o.pick && hovering(ui, rect) ? 8 : 0), cw, ch, inst, { hover: o.pick && hovering(ui, rect) });
    });
    if (cards.length > perRow * 3) text(ctx, `…and ${cards.length - perRow * 3} more`, W / 2, 168 + 3 * (ch + 14) - 6, { size: 15, color: '#9db4c0' });
    if (!cards.length) text(ctx, 'Nothing here yet.', W / 2, 330, { size: 18, color: '#9db4c0' });
  }
  button(ctx, ui, W / 2 - 90, H - 128, 180, 46, 'Close (Esc)', 'closeOverlay', null, { size: 16 });
}

function drawParticles(ctx, ui) {
  for (const p of ui.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, ui) {
  for (const f of ui.floaters) {
    const t = f.age / f.life;
    ctx.globalAlpha = Math.max(0, 1 - t * t);
    text(ctx, f.text, f.x, f.y - t * 64, { size: f.size || 26, color: f.color, weight: 850 });
  }
  ctx.globalAlpha = 1;
}
