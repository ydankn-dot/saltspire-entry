// main.js — wires state, combat, rendering and input into a playable run:
// title → map → rooms (battle / elite / rest / shop / event / treasure / boss)
// → rewards → back to the map, until the Mother falls or the keeper does.

import { newRun, reachableNodes, rollCardRewards, randomRelic, gainRelic, hasRelic, heal, addScore, EVENTS, DIFFICULTIES } from './state.js';
import { startCombat, playCard, endTurn, stepEnemy, playable } from './combat.js';
import { cardDef, RELIC_BY_ID } from './cards.js';
import { render, enemyPos } from './render.js';
import { attachInput } from './input.js';
import { seedFromQuery } from './random.js';
import { applyShot } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 840);
  canvas.width = Math.round(1280 * scale * Math.min(2, window.devicePixelRatio || 1));
  canvas.height = Math.round(840 * scale * Math.min(2, window.devicePixelRatio || 1));
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(location.search);
const seed = seedFromQuery(location.search);
let run, ui;
const shot = params.get('shot');
if (shot) {
  ({ run, ui } = applyShot(shot, seed));
} else {
  run = newRun(seed, 'storm');
  ui = { time: 0, mouse: { x: -99, y: -99 }, hits: [], hoverHit: null, floaters: [], particles: [], toast: null, heroFlash: 0 };
}
let enemyTimer = 0;
let endTimer = 0;

function toast(text) { ui.toast = { text, until: ui.time + 2.6 }; }
function say(text) { status.textContent = text; }

function floater(x, y, text, color, size = 27) {
  ui.floaters.push({ x, y, text, color, size, age: 0, life: 1.15 });
}
function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + ui.time;
    ui.particles.push({
      x, y, vx: Math.cos(a) * (60 + (i % 5) * 26), vy: Math.sin(a) * 70 - 60,
      r: 2.4 + (i % 3), color, age: 0, life: 0.7,
    });
  }
}

// Turn combat events into numbers, flashes and sound.
function drainEvents() {
  const c = run.combat;
  if (!c) return;
  for (const e of c.events.splice(0)) {
    const at = e.who === 'hero' ? { x: 288, y: 430 } : e.who != null && c.enemies[e.who] ? enemyPos(c, e.who) : null;
    if (e.t === 'dmg' && at) {
      if (e.n > 0) floater(at.x, at.y - 150, `-${e.n}`, e.burn ? '#ff9a3c' : e.who === 'hero' ? '#ff8a7a' : '#ffd97a', e.n >= 15 ? 36 : 27);
      else if (e.blocked) floater(at.x, at.y - 150, 'Blocked', '#a8c8e8', 21);
      if (e.who === 'hero' && e.n > 0) { ui.heroFlash = 0.35; sfx.hurt(); }
      else if (e.n > 0) { burst(at.x, at.y - 110, e.burn ? '#ff9a3c' : '#ffd97a'); sfx.hit(); }
      if (e.burn) sfx.burn();
    } else if (e.t === 'block' && at) { floater(at.x, at.y - 150, `⛨ +${e.n}`, '#a8c8e8', 22); sfx.block(); }
    else if (e.t === 'heal') { floater(288, 420, `♥ +${e.n}`, '#8fe388', 24); }
    else if (e.t === 'status' && at) floater(at.x, at.y - 186, `${e.status} ${e.n}`, '#cfe3ec', 19);
    else if (e.t === 'die' && at) { burst(at.x, at.y - 110, '#7fd4c1', 30); sfx.die(); }
    else if (e.t === 'play') sfx.play();
    else if (e.t === 'silt') { toast('Silt clogs your discard pile!'); }
    else if (e.t === 'phoenix') { toast('Phoenix Ash! You rise at 20 HP.'); burst(288, 470, '#ffb3a0', 36); }
    else if (e.t === 'shuffle') toast('Discard shuffled into the draw pile');
  }
}

function enterNode(node) {
  run.at = { row: node.row, col: node.col };
  run.floor = node.row + 1;
  run.stats.rooms++;
  if (hasRelic(run, 'keepsake')) heal(run, 6);
  addScore(run, 25);
  const rng = run.rng;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    run.screen = 'combat';
    startCombat(run, node.type);
    drainEvents();
    say(node.type === 'boss' ? 'The Mother of Low Water rises.' : 'A fight begins. Read the intents.');
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'shop') {
    const cards = rollCardRewards(run, 5, 4).map((inst) => ({
      inst, sold: false,
      price: Math.round({ common: 48, uncommon: 78, rare: 150 }[cardDef(inst).rarity] * rng.next() * 0.3 + { common: 42, uncommon: 68, rare: 132 }[cardDef(inst).rarity]),
    }));
    const relics = [];
    for (let i = 0; i < 2; i++) {
      const id = randomRelic(run);
      if (id && !relics.some((r) => r.id === id)) relics.push({ id, sold: false, price: rng.int(140, 190) });
    }
    run.shop = { cards, relics, removePrice: 75, removed: false };
    run.screen = 'shop';
  } else if (node.type === 'event') {
    run.event = { def: rng.pick(EVENTS), result: null };
    run.screen = 'event';
  } else if (node.type === 'treasure') {
    run.treasure = { relic: randomRelic(run), gold: rng.int(35, 60) };
    run.screen = 'treasure';
  }
}

function combatWon() {
  const c = run.combat;
  const rng = run.rng;
  if (c.nodeType === 'boss') {
    addScore(run, 1500 + run.hp * 10);
    run.won = true;
    run.screen = 'victory';
    sfx.win();
    return;
  }
  let gold = c.nodeType === 'elite' ? rng.int(28, 42) : rng.int(13, 24);
  if (hasRelic(run, 'tidepearl')) gold = Math.round(gold * 1.4);
  run.gold += gold;
  run.stats.goldEarned += gold;
  const healed = hasRelic(run, 'gullfeather') ? heal(run, 3) : 0;
  const relic = c.nodeType === 'elite' ? randomRelic(run) : null;
  if (relic) gainRelic(run, relic);
  if (c.nodeType === 'elite') { run.stats.elites++; addScore(run, 200); }
  addScore(run, 60);
  run.reward = {
    title: c.nodeType === 'elite' ? 'Elite drowned!' : 'Room cleared!',
    gold, relic, healed,
    cards: rollCardRewards(run, 3, c.nodeType === 'elite' ? 14 : 0),
  };
  run.screen = 'reward';
  sfx.coin();
}

function toMap() {
  run.screen = 'map';
  run.combat = null;
  run.reward = null;
}

function openDeckOverlay(title, cards, pick = null, hint = null, indices = null) {
  run.overlay = { kind: 'cards', title, cards, pick, hint, indices };
}

function sortedDeck() {
  return run.deck.map((inst, i) => [inst, i])
    .sort((a, b) => cardDef(a[0]).name.localeCompare(cardDef(b[0]).name));
}

function onAction(action, data) {
  if (shot) return;
  const c = run.combat;
  switch (action) {
    case 'difficulty':
      run.difficulty = DIFFICULTIES.find((d) => d.id === data);
      sfx.click(); break;
    case 'start':
      run.screen = 'map'; sfx.pick();
      say('Choose your first room.');
      break;
    case 'help':
      run.overlay = { kind: 'help', title: 'How to play' }; break;
    case 'deck': {
      const sorted = sortedDeck();
      openDeckOverlay(`Your deck (${run.deck.length} cards)`, sorted.map(([inst]) => inst));
      break;
    }
    case 'pile': {
      if (!c) break;
      const pile = data === 'draw' ? c.drawPile : data === 'discard' ? c.discard : c.exhaust;
      const label = data === 'draw' ? 'Draw pile (order hidden)' : data === 'discard' ? 'Discard pile' : 'Exhausted';
      const cards = [...pile].sort((a, b) => cardDef(a).name.localeCompare(cardDef(b).name));
      openDeckOverlay(`${label} (${pile.length})`, cards);
      break;
    }
    case 'closeOverlay': run.overlay = null; break;
    case 'escape':
      if (run.overlay) run.overlay = null;
      else if (c) c.selected = null;
      break;
    case 'mute': setMuted(!isMuted()); toast(isMuted() ? 'Sound off' : 'Sound on'); break;
    case 'node': {
      const node = reachableNodes(run).find((n) => n.row === data.row && n.col === data.col);
      if (node) { sfx.pick(); enterNode(node); }
      break;
    }
    case 'card': case 'cardKey': {
      if (!c || c.phase !== 'player' || run.screen !== 'combat') break;
      const inst = c.hand[data];
      if (!inst) break;
      const def = cardDef(inst);
      if (def.type === 'curse') { toast('Silt is unplayable — it only weighs the hand down.'); break; }
      if (!playable(run, inst)) { toast(`Not enough light: ${def.name} costs ${def.cost}.`); break; }
      if (def.target === 'enemy') {
        c.selected = c.selected === data ? null : data;
        sfx.click();
      } else {
        playCard(run, data);
        drainEvents();
      }
      break;
    }
    case 'enemy': {
      if (!c || c.phase !== 'player' || c.selected == null) break;
      playCard(run, c.selected, data);
      drainEvents();
      break;
    }
    case 'endTurn': {
      if (!c || run.screen !== 'combat' || run.overlay) break;
      endTurn(run);
      enemyTimer = 0;
      drainEvents();
      sfx.turn();
      break;
    }
    case 'rewardCard': {
      const inst = run.reward.cards[data];
      run.deck.push(inst);
      toast(`${cardDef(inst).name} added to your deck`);
      sfx.pick();
      toMap();
      break;
    }
    case 'skipReward': addScore(run, 15); toMap(); break;
    case 'shopCard': {
      const item = run.shop.cards[data];
      if (item.sold || run.gold < item.price) break;
      run.gold -= item.price; item.sold = true;
      run.deck.push(item.inst);
      toast(`${cardDef(item.inst).name} added to your deck`);
      sfx.coin();
      break;
    }
    case 'shopRelic': {
      const item = run.shop.relics[data];
      if (item.sold || run.gold < item.price) break;
      run.gold -= item.price; item.sold = true;
      gainRelic(run, item.id);
      toast(`Relic gained: ${RELIC_BY_ID[item.id].name}`);
      sfx.coin();
      break;
    }
    case 'shopRemove': {
      if (run.shop.removed || run.gold < run.shop.removePrice) break;
      const sorted = sortedDeck();
      openDeckOverlay('Forget a card', sorted.map(([inst]) => inst), 'remove',
        'Click a card to remove it from your deck for good.', sorted.map(([, i]) => i));
      break;
    }
    case 'restHeal': {
      const n = heal(run, Math.floor(run.maxHp * 0.3));
      toast(`You rest by the fire. Healed ${n} HP.`);
      sfx.pick();
      toMap();
      break;
    }
    case 'restUpgrade': {
      const sorted = sortedDeck().filter(([inst]) => !inst.up && inst.id !== 'silt');
      if (!sorted.length) { toast('Every card is already sharpened.'); break; }
      openDeckOverlay('Sharpen a card', sorted.map(([inst]) => inst), 'upgrade',
        'Click a card to upgrade it for the rest of the run.', sorted.map(([, i]) => i));
      break;
    }
    case 'overlayCard': {
      const o = run.overlay;
      if (!o || !o.pick) break;
      const deckIndex = o.indices[data];
      if (o.pick === 'upgrade') {
        run.deck[deckIndex].up = true;
        toast(`${cardDef(run.deck[deckIndex]).name} — sharpened!`);
        run.overlay = null;
        sfx.pick();
        toMap();
      } else if (o.pick === 'remove') {
        const [gone] = run.deck.splice(deckIndex, 1);
        run.gold -= run.shop.removePrice;
        run.shop.removed = true;
        toast(`Forgot ${cardDef(gone).name}. The deck feels lighter.`);
        run.overlay = null;
        sfx.coin();
      }
      break;
    }
    case 'eventChoice': {
      const choice = run.event.def.choices[data];
      run.event.result = choice.apply(run);
      sfx.pick();
      break;
    }
    case 'treasureTake': {
      if (run.treasure.relic) gainRelic(run, run.treasure.relic);
      run.gold += run.treasure.gold;
      run.stats.goldEarned += run.treasure.gold;
      toast('Cache claimed.');
      sfx.coin();
      toMap();
      break;
    }
    case 'leave': toMap(); break;
    case 'again': {
      const difficulty = run.difficulty.id;
      run = newRun((seed + Math.floor(ui.time) + 1) >>> 0, difficulty);
      run.screen = 'map';
      break;
    }
    case 'title': {
      run = newRun(seed, run.difficulty.id);
      break;
    }
    case 'empty':
      if (c) c.selected = null;
      break;
  }
}

attachInput(canvas, ui, onAction);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    ui.time += dt;
    ui.heroFlash = Math.max(0, ui.heroFlash - dt);
    for (const f of ui.floaters) f.age += dt;
    ui.floaters = ui.floaters.filter((f) => f.age < f.life);
    for (const p of ui.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; }
    ui.particles = ui.particles.filter((p) => p.age < p.life);
    const c = run.combat;
    if (c) {
      for (const e of c.enemies) e.flash = Math.max(0, e.flash - dt * 3);
      if (run.screen === 'combat' && c.phase === 'enemy') {
        enemyTimer += dt;
        if (enemyTimer > 0.85) {
          enemyTimer = 0;
          stepEnemy(run);
          drainEvents();
        }
      }
      if (run.screen === 'combat' && (c.phase === 'won' || c.phase === 'lost')) {
        endTimer += dt;
        if (endTimer > 1.15) {
          endTimer = 0;
          if (c.phase === 'won') combatWon();
          else { run.screen = 'defeat'; sfx.lose(); }
        }
      } else endTimer = 0;
    }
  }
  ctx.setTransform(canvas.width / 1280, 0, 0, canvas.height / 840, 0, 0);
  render(ctx, run, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A handle for headless balance tests; harmless in the browser.
window.__saltspire = { get run() { return run; }, onAction };
