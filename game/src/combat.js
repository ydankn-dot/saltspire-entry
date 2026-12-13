// combat.js — the fight itself: energy, hand, piles, intents, statuses.
// Logic is synchronous and deterministic; it records an event list that the
// presentation layer turns into damage numbers, flashes and sound.

import { cardDef } from './cards.js';
import { ENEMY_BY_ID, encounterFor, intentDamage } from './enemies.js';
import { hasRelic, heal } from './state.js';

export function startCombat(run, nodeType) {
  const rng = run.rng;
  const ids = encounterFor(rng, run.floor, nodeType);
  const enemies = ids.map((id) => {
    const def = ENEMY_BY_ID[id];
    const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * run.difficulty.hpMul * (1 + run.floor * 0.008));
    return {
      id, name: def.name, kind: def.kind, hue: def.hue, blurb: def.blurb,
      hp, maxHp: hp, block: 0, status: {}, intent: null, lastMoves: [], dead: false, flash: 0,
    };
  });
  const combat = {
    nodeType, enemies, turn: 0, phase: 'player',
    drawPile: rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaust: [],
    energy: 0, maxEnergy: 3, heroBlock: 0, heroStatus: {},
    selected: null, events: [], enemyQueue: [],
  };
  run.combat = combat;
  if (hasRelic(run, 'saltcharm')) combat.heroBlock += 6;
  if (hasRelic(run, 'ironanchor')) combat.heroStatus.strength = 1;
  if (hasRelic(run, 'stormglass')) for (const e of enemies) e.status.weak = 1;
  for (const e of enemies) rollIntent(run, e);
  startPlayerTurn(run, true);
  return combat;
}

function ev(run, event) { run.combat.events.push(event); }

export function rollIntent(run, enemy) {
  const def = ENEMY_BY_ID[enemy.id];
  if (enemy.intent && enemy.intent.kind === 'charge') {
    enemy.intent = { kind: 'unleash', dmg: 26 };
    return;
  }
  let move = run.rng.weighted(def.moves.map((m) => [m, m.weight]));
  const last = enemy.lastMoves;
  if (last.length >= 2 && last[last.length - 1] === move.kind && last[last.length - 2] === move.kind) {
    const others = def.moves.filter((m) => m.kind !== move.kind);
    if (others.length) move = run.rng.weighted(others.map((m) => [m, m.weight]));
  }
  enemy.lastMoves.push(move.kind);
  enemy.intent = { ...move };
}

export function startPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn++;
  run.stats.turns++;
  c.phase = 'player';
  c.selected = null;
  if (!first) {
    tickBurn(run, null); // hero burn
    if (checkEnd(run)) return;
    c.heroBlock = 0;
  }
  if (c.heroStatus.plating) c.heroBlock += c.heroStatus.plating;
  c.energy = c.maxEnergy + (first && hasRelic(run, 'emberwick') ? 1 : 0);
  drawCards(run, 5 + (first && hasRelic(run, 'compass') ? 1 : 0));
  decay(c.heroStatus, ['vuln', 'weak']);
}

export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = run.rng.shuffle(c.discard);
      c.discard = [];
      ev(run, { t: 'shuffle' });
    }
    if (c.hand.length >= 10) { c.discard.push(c.drawPile.pop()); continue; }
    c.hand.push(c.drawPile.pop());
  }
}

function decay(status, keys) {
  for (const k of keys) if (status[k] > 0) { status[k]--; if (!status[k]) delete status[k]; }
}

function tickBurn(run, enemy) {
  const status = enemy ? enemy.status : run.combat.heroStatus;
  if (!status.burn) return;
  const n = status.burn;
  status.burn--;
  if (!status.burn) delete status.burn;
  if (enemy) damageEnemy(run, enemy, n, { raw: true, burn: true });
  else damageHero(run, n, { raw: true, burn: true });
}

export function playable(run, inst) {
  const c = run.combat;
  const def = cardDef(inst);
  return c.phase === 'player' && def.type !== 'curse' && def.cost <= c.energy;
}

export function playCard(run, handIndex, targetIndex = null) {
  const c = run.combat;
  const inst = c.hand[handIndex];
  if (!inst || !playable(run, inst)) return false;
  const def = cardDef(inst);
  const target = targetIndex != null ? c.enemies[targetIndex] : null;
  if (def.target === 'enemy' && (!target || target.dead)) return false;
  c.energy -= def.cost;
  c.hand.splice(handIndex, 1);
  c.selected = null;
  run.stats.cardsPlayed++;
  ev(run, { t: 'play', card: def, target: targetIndex });
  let exhausted = false;
  for (const fx of def.fx) {
    if (fx.exhaust) exhausted = true;
    else applyFx(run, fx, target);
    if (checkEnd(run)) break;
  }
  if (def.type === 'power' || exhausted) c.exhaust.push(inst);
  else c.discard.push(inst);
  checkEnd(run);
  return true;
}

function applyFx(run, fx, target) {
  const c = run.combat;
  if (fx.dmg != null) {
    let hits = fx.hits || 1;
    if (fx.hitsIfBurning) hits = target && target.status.burn ? fx.hitsIfBurning : 1;
    const targets = fx.all ? c.enemies.filter((e) => !e.dead) : [target];
    for (const t of targets) {
      if (!t || t.dead) continue;
      let per = fx.dmg + (c.heroStatus.strength || 0);
      if (fx.doubleIfVuln && t.status.vuln) per *= 2;
      if (c.heroStatus.weak) per = Math.floor(per * 0.75);
      for (let h = 0; h < hits && !t.dead; h++) damageEnemy(run, t, per, {});
    }
  }
  if (fx.block) gainBlock(run, fx.block);
  if (fx.blockFromIntents) gainBlock(run, c.enemies.filter((e) => !e.dead).reduce((s, e) => s + intentDamage(e.intent, e), 0));
  if (fx.blockPerBurn) gainBlock(run, fx.blockPerBurn * c.enemies.reduce((s, e) => s + (e.status.burn || 0), 0));
  if (fx.draw) drawCards(run, fx.draw);
  if (fx.energy) { c.energy += fx.energy; ev(run, { t: 'energy', n: fx.energy }); }
  if (fx.heal) { const n = heal(run, fx.heal); if (n) ev(run, { t: 'heal', n }); }
  if (fx.status) {
    const bonus = fx.status === 'burn' && hasRelic(run, 'lanternoil') ? 1 : 0;
    const n = fx.n + bonus;
    if (fx.on === 'self') { c.heroStatus[fx.status] = (c.heroStatus[fx.status] || 0) + n; ev(run, { t: 'status', who: 'hero', status: fx.status, n }); }
    else if (fx.on === 'all') for (const e of c.enemies) if (!e.dead) addStatus(run, e, fx.status, n);
    else if (target && !target.dead) addStatus(run, target, fx.status, n);
  }
}

function addStatus(run, enemy, status, n) {
  enemy.status[status] = (enemy.status[status] || 0) + n;
  ev(run, { t: 'status', who: run.combat.enemies.indexOf(enemy), status, n });
}

function gainBlock(run, n) {
  if (n <= 0) return;
  run.combat.heroBlock += n;
  ev(run, { t: 'block', who: 'hero', n });
}

export function damageEnemy(run, enemy, amount, { raw = false, burn = false } = {}) {
  if (enemy.dead || amount <= 0) return;
  let dmg = amount;
  if (!raw && enemy.status.vuln) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  dmg -= blocked;
  enemy.hp -= dmg;
  enemy.flash = 1;
  run.stats.damageDealt += dmg;
  ev(run, { t: 'dmg', who: run.combat.enemies.indexOf(enemy), n: dmg, blocked, burn });
  if (enemy.hp <= 0) {
    enemy.hp = 0; enemy.dead = true; enemy.intent = null;
    run.stats.kills++;
    ev(run, { t: 'die', who: run.combat.enemies.indexOf(enemy) });
  }
}

export function damageHero(run, amount, { raw = false, burn = false } = {}) {
  const c = run.combat;
  if (amount <= 0 || c.phase === 'lost') return;
  let dmg = amount;
  if (!raw && c.heroStatus.vuln) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(c.heroBlock, dmg);
  c.heroBlock -= blocked;
  dmg -= blocked;
  run.hp -= dmg;
  ev(run, { t: 'dmg', who: 'hero', n: dmg, blocked, burn });
  if (run.hp <= 0) {
    if (c.heroStatus.phoenix) {
      delete c.heroStatus.phoenix;
      run.hp = 20;
      ev(run, { t: 'phoenix' });
    } else {
      run.hp = 0;
      c.phase = 'lost';
      ev(run, { t: 'heroDie' });
    }
  }
}

export function checkEnd(run) {
  const c = run.combat;
  if (c.phase === 'won' || c.phase === 'lost') return true;
  if (c.enemies.every((e) => e.dead)) {
    c.phase = 'won';
    ev(run, { t: 'won' });
    return true;
  }
  return false;
}

// End turn, then main.js calls stepEnemy() on a timer so each foe acts in view.
export function endTurn(run) {
  const c = run.combat;
  if (c.phase !== 'player') return;
  c.selected = null;
  c.discard.push(...c.hand);
  c.hand = [];
  if (c.heroStatus.regen) { const n = heal(run, c.heroStatus.regen); if (n) ev(run, { t: 'heal', n }); }
  c.phase = 'enemy';
  c.enemyQueue = c.enemies.filter((e) => !e.dead);
  ev(run, { t: 'enemyTurn' });
}

export function stepEnemy(run) {
  const c = run.combat;
  if (c.phase !== 'enemy') return false;
  const enemy = c.enemyQueue.shift();
  if (!enemy) { startPlayerTurn(run); return false; }
  if (enemy.dead) return c.enemyQueue.length > 0;
  enemy.block = 0;
  tickBurn(run, enemy);
  if (!enemy.dead && c.phase !== 'lost') actEnemy(run, enemy);
  decay(enemy.status, ['vuln', 'weak']);
  if (!enemy.dead) rollIntent(run, enemy);
  if (checkEnd(run)) return false;
  if (!c.enemyQueue.length) { startPlayerTurn(run); return false; }
  return true;
}

function actEnemy(run, enemy) {
  const c = run.combat;
  const move = enemy.intent;
  if (!move) return;
  ev(run, { t: 'enemyAct', who: c.enemies.indexOf(enemy), move: move.kind });
  const dmgMul = run.difficulty.dmgMul * (1 + run.floor * 0.005);
  if (['attack', 'multi', 'unleash'].includes(move.kind)) {
    let per = Math.round((move.dmg + (enemy.status.strength || 0)) * dmgMul);
    if (enemy.status.weak) per = Math.floor(per * 0.75);
    for (let h = 0; h < (move.hits || 1); h++) {
      damageHero(run, per, {});
      if (c.heroStatus.thorns && !enemy.dead) damageEnemy(run, enemy, c.heroStatus.thorns, { raw: true });
      if (c.phase === 'lost') break;
    }
  } else if (move.kind === 'defend') {
    enemy.block += move.block;
    ev(run, { t: 'block', who: c.enemies.indexOf(enemy), n: move.block });
  } else if (move.kind === 'buff') {
    addStatus(run, enemy, move.status, move.n);
  } else if (move.kind === 'debuff') {
    c.heroStatus[move.status] = (c.heroStatus[move.status] || 0) + move.n;
    ev(run, { t: 'status', who: 'hero', status: move.status, n: move.n });
  } else if (move.kind === 'silt') {
    for (let i = 0; i < move.n; i++) c.discard.push({ id: 'silt', up: false });
    ev(run, { t: 'silt', n: move.n });
  }
  // 'charge' does nothing this turn; rollIntent turns it into 'unleash'.
}

// A blunt pilot for headless balance tests: block when threatened, else hit hard.
export function autoPlayCombat(run, maxTurns = 60) {
  const c = run.combat;
  let guard = 0;
  while (c.phase !== 'won' && c.phase !== 'lost' && guard++ < maxTurns * 20) {
    if (c.phase === 'enemy') { stepEnemy(run); continue; }
    const threat = c.enemies.filter((e) => !e.dead).reduce((s, e) => s + intentDamage(e.intent, e), 0);
    let acted = false;
    const order = c.hand.map((inst, i) => [cardDef(inst), i])
      .sort((a, b) => scoreCard(b[0], threat, c) - scoreCard(a[0], threat, c));
    for (const [def, i] of order) {
      if (!playable(run, c.hand[i])) continue;
      if (scoreCard(def, threat, c) <= 0) continue;
      const target = c.enemies.findIndex((e) => !e.dead);
      if (playCard(run, i, def.target === 'enemy' ? target : null)) { acted = true; break; }
    }
    if (!acted) endTurn(run);
  }
  return c.phase;
}

function scoreCard(def, threat, c) {
  let s = 0;
  for (const fx of def.fx) {
    if (fx.dmg) s += fx.dmg * (fx.hits || 1) * (fx.all ? 1.6 : 1);
    if (fx.block) s += Math.min(fx.block, Math.max(0, threat - c.heroBlock)) * 1.1;
    if (fx.draw) s += fx.draw * 2;
    if (fx.energy) s += fx.energy * 3;
    if (fx.status === 'burn') s += fx.n * 2;
    if (fx.status === 'strength') s += fx.n * 4;
    if (fx.heal) s += fx.heal;
  }
  return s - def.cost * 0.5;
}
