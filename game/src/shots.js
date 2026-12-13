// shots.js — deterministic staged states for the entry screenshots
// (?shot=combat|map|reward|boss&seed=N). Each builds a real mid-run moment
// through the same state and combat code the game itself uses, then freezes
// time so the render is a still of the game's own code.

import { newRun, gainRelic } from './state.js';
import { startCombat } from './combat.js';
import { ENEMY_BY_ID } from './enemies.js';

function seasonedRun(seed) {
  const run = newRun(seed, 'storm');
  run.floor = 7;
  run.hp = 54; run.maxHp = 76; run.gold = 168; run.score = 1240;
  run.deck.push(
    { id: 'stormlash', up: false }, { id: 'grapple', up: true },
    { id: 'riposte', up: false }, { id: 'cinderrain', up: false },
    { id: 'aegis', up: false }, { id: 'harpoon', up: true },
  );
  gainRelic(run, 'emberwick');
  gainRelic(run, 'saltcharm');
  gainRelic(run, 'lanternoil');
  return run;
}

function foe(id, hp, status, intent) {
  const def = ENEMY_BY_ID[id];
  return {
    id, name: def.name, kind: def.kind, hue: def.hue, blurb: def.blurb,
    hp, maxHp: def.hp[1], block: 0, status, intent, lastMoves: [], dead: false, flash: 0,
  };
}

export function applyShot(name, seed) {
  const run = seasonedRun(seed);
  const ui = { time: 2.35, mouse: { x: -99, y: -99 }, hits: [], hoverHit: null, floaters: [], particles: [], toast: null, heroFlash: 0 };
  if (name === 'map') {
    const node = [...run.map.nodes.values()].find((n) => n.row === 5);
    run.at = { row: node.row, col: node.col };
    run.floor = 6;
    run.screen = 'map';
    return { run, ui };
  }
  run.screen = 'combat';
  startCombat(run, name === 'boss' ? 'boss' : 'battle');
  const c = run.combat;
  c.turn = 3;
  c.heroBlock = 9;
  c.heroStatus = { strength: 1, thorns: 3 };
  c.energy = 3;
  c.hand = [
    { id: 'grapple', up: true }, { id: 'cinderrain', up: false },
    { id: 'aegis', up: false }, { id: 'quickstep', up: false },
    { id: 'harpoon', up: true },
  ];
  c.drawPile = run.deck.slice(0, 8).map((x) => ({ ...x }));
  c.discard = run.deck.slice(8, 12).map((x) => ({ ...x }));
  if (name === 'boss') {
    run.floor = 15; run.hp = 41; run.score = 3860;
    c.enemies = [foe('mother', 86, { burn: 4, vuln: 1 }, { kind: 'charge' })];
    c.enemies[0].maxHp = 126;
    c.hand = [
      { id: 'whiteout', up: false }, { id: 'gallows', up: true },
      { id: 'aegis', up: false }, { id: 'frenzy', up: false },
      { id: 'salvo', up: false },
    ];
    ui.floaters = [
      { x: 806, y: 428, text: '-18', color: '#ffd97a', size: 34, age: 0.25, life: 1.1 },
      { x: 968, y: 472, text: 'Burn 4', color: '#ff9a3c', size: 21, age: 0.4, life: 1.1 },
    ];
  } else {
    c.enemies = [
      foe('crab', 27, { burn: 3 }, { kind: 'multi', dmg: 4, hits: 2 }),
      foe('moth', 19, { vuln: 2 }, { kind: 'attack', dmg: 7 }),
    ];
    c.enemies[0].block = 6;
    ui.floaters = [
      { x: 690, y: 428, text: '-9', color: '#ffd97a', size: 32, age: 0.25, life: 1.1 },
      { x: 1086, y: 452, text: 'Vulnerable', color: '#f2c14e', size: 20, age: 0.45, life: 1.1 },
    ];
  }
  if (name === 'reward') {
    ui.floaters = [];
    run.screen = 'reward';
    c.phase = 'won';
    run.reward = {
      title: 'Room cleared!', gold: 34, relic: 'stormglass', healed: 3,
      cards: [{ id: 'salvo', up: false }, { id: 'lanternheart', up: false }, { id: 'mirrorsea', up: false }],
    };
  }
  c.events = [];
  return { run, ui };
}
