// state.js — a whole run of the spire: the keeper, the deck, the branching map
// of rooms, and the score. Pure data and rules; rendering lives in render.js.

import { makeRng } from './random.js';
import { starterDeck, rewardPool, RARITY, RELICS } from './cards.js';

export const DIFFICULTIES = [
  { id: 'calm', name: 'Calm Tide', hpMul: 0.9, dmgMul: 0.9, scoreMul: 1, text: 'A gentle climb. Learn the cards.' },
  { id: 'storm', name: 'Storm Tide', hpMul: 1, dmgMul: 1, scoreMul: 1.5, text: 'The spire as it was meant to be climbed.' },
  { id: 'abyss', name: 'Abyss Tide', hpMul: 1.15, dmgMul: 1.15, scoreMul: 2.25, text: 'The water is already at your knees.' },
];

export const FLOORS = 15; // rows 0..13 of rooms, row 14 is the Mother
export const COLS = 7;

export const NODE_INFO = {
  battle: { label: 'Battle', glyph: '⚔', color: '#e8b34b' },
  elite: { label: 'Elite', glyph: '♞', color: '#ff7a6b' },
  rest: { label: 'Rest', glyph: '♨', color: '#8fe388' },
  shop: { label: 'Shop', glyph: '◉', color: '#f2c14e' },
  event: { label: 'Unknown', glyph: '?', color: '#b79ced' },
  treasure: { label: 'Treasure', glyph: '✦', color: '#7fd4c1' },
  boss: { label: 'The Mother', glyph: '♛', color: '#ff5d8f' },
};

export function newRun(seed, difficultyId = 'storm') {
  const rng = makeRng(seed);
  const run = {
    seed, rng,
    difficulty: DIFFICULTIES.find((d) => d.id === difficultyId) || DIFFICULTIES[1],
    screen: 'title',
    hp: 76, maxHp: 76, gold: 99,
    deck: starterDeck(),
    relics: [],
    map: generateMap(rng),
    at: null, // {row, col} of the room just cleared; null before the first
    floor: 0,
    score: 0,
    stats: { kills: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, rooms: 0, turns: 0, elites: 0 },
    combat: null, reward: null, shop: null, event: null, overlay: null,
    log: [],
    won: false,
  };
  return run;
}

function generateMap(rng) {
  // Six winding paths up a 15x7 grid, merged where they cross, like a tide chart.
  const nodes = new Map();
  const key = (r, c) => r + ',' + c;
  const add = (r, c) => {
    if (!nodes.has(key(r, c))) nodes.set(key(r, c), { row: r, col: c, type: 'battle', next: [] });
    return nodes.get(key(r, c));
  };
  for (let p = 0; p < 6; p++) {
    let col = rng.int(0, COLS - 1);
    if (p === 0) col = 1; if (p === 1) col = 5; // keep the foot of the spire wide
    let prev = add(0, col);
    for (let row = 1; row < FLOORS - 1; row++) {
      col = Math.max(0, Math.min(COLS - 1, col + rng.int(-1, 1)));
      const node = add(row, col);
      if (!prev.next.includes(key(row, col))) prev.next.push(key(row, col));
      prev = node;
    }
    const boss = add(FLOORS - 1, 3);
    if (!prev.next.includes(key(FLOORS - 1, 3))) prev.next.push(key(FLOORS - 1, 3));
  }
  for (const node of nodes.values()) node.type = typeFor(rng, node.row);
  nodes.get(key(FLOORS - 1, 3)).type = 'boss';
  return { nodes, key };
}

function typeFor(rng, row) {
  if (row === 0) return 'battle';
  if (row === 8) return 'treasure'; // the mid-spire cache, every run
  if (row === FLOORS - 2) return 'rest'; // one last fire before the Mother
  return rng.weighted([
    ['battle', 46], ['event', 16], ['elite', row >= 4 ? 12 : 0],
    ['rest', 11], ['shop', 9], ['treasure', 3],
  ]);
}

export function reachableNodes(run) {
  const { nodes, key } = run.map;
  if (!run.at) return [...nodes.values()].filter((n) => n.row === 0);
  const here = nodes.get(key(run.at.row, run.at.col));
  return here.next.map((k) => nodes.get(k));
}

export function hasRelic(run, id) { return run.relics.includes(id); }

export function gainRelic(run, id) {
  if (hasRelic(run, id)) return false;
  run.relics.push(id);
  if (id === 'drownedcrown') { run.maxHp += 12; heal(run, 12); }
  return true;
}

export function randomRelic(run) {
  const left = RELICS.filter((r) => !hasRelic(run, r.id));
  return left.length ? run.rng.pick(left).id : null;
}

export function heal(run, n) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + n);
  return run.hp - before;
}

export function rollCardRewards(run, count = 3, rareBoost = 0) {
  const pool = rewardPool();
  const out = [];
  const used = new Set();
  while (out.length < count) {
    const rarity = run.rng.weighted([
      ['common', RARITY.common.weight],
      ['uncommon', RARITY.uncommon.weight],
      ['rare', RARITY.rare.weight + rareBoost],
    ]);
    const options = pool.filter((c) => c.rarity === rarity && !used.has(c.id));
    if (!options.length) continue;
    const card = run.rng.pick(options);
    used.add(card.id);
    out.push({ id: card.id, up: false });
  }
  return out;
}

export function addScore(run, n) {
  run.score += Math.round(n * run.difficulty.scoreMul);
}

export const EVENTS = [
  {
    id: 'shrine', title: 'The Salt Shrine',
    text: 'A shrine of packed salt and gull feathers. Something in it is still listening.',
    choices: [
      { label: 'Pray (−8 HP, gain a relic)', apply(run) { run.hp = Math.max(1, run.hp - 8); const r = randomRelic(run); if (r) gainRelic(run, r); return r ? 'The salt gives up a keepsake.' : 'The shrine is empty. It keeps your blood anyway.'; } },
      { label: 'Take the offering coins (+60 gold)', apply(run) { run.gold += 60; run.stats.goldEarned += 60; return 'The gulls watch you leave. They remember faces.'; } },
      { label: 'Walk on', apply() { return 'Some doors are better left shut.'; } },
    ],
  },
  {
    id: 'tidepool', title: 'The Tide Pool',
    text: 'A pool of impossible stillness. Your reflection is holding a card you do not own.',
    choices: [
      { label: 'Reach in (gain a random rare card)', apply(run) { const rares = rewardPool().filter((c) => c.rarity === 'rare'); const c = run.rng.pick(rares); run.deck.push({ id: c.id, up: false }); return `You pull out ${c.name}, dripping and warm.`; } },
      { label: 'Drink (heal 18 HP)', apply(run) { heal(run, 18); return 'It tastes of rain on hot stone. You feel mended.'; } },
      { label: 'Walk on', apply() { return 'Your reflection keeps the card. For now.'; } },
    ],
  },
  {
    id: 'wreck', title: 'The Wrecked Lift',
    text: 'A brass lift cage, jammed between floors, its counterweight groaning over the drop.',
    choices: [
      { label: 'Climb the cable (upgrade a random card)', apply(run) { const up = run.deck.filter((c) => !c.up && c.id !== 'silt'); if (!up.length) return 'Nothing left to sharpen.'; const c = run.rng.pick(up); c.up = true; return 'At the top, your hands remember a better grip.'; } },
      { label: 'Strip the brass (+45 gold, take 6 damage)', apply(run) { run.gold += 45; run.stats.goldEarned += 45; run.hp = Math.max(1, run.hp - 6); return 'Heavy pockets, heavier bruises.'; } },
      { label: 'Walk on', apply() { return 'The cage groans on without you.'; } },
    ],
  },
  {
    id: 'keeper', title: 'The Old Keeper',
    text: 'An old keeper tends a lamp that burns blue. "Trade you," she says. "Memories for light."',
    choices: [
      { label: 'Forget a card (remove a random card)', apply(run) { if (run.deck.length <= 5) return 'She shakes her head. "Too little left of you."'; const i = run.rng.int(0, run.deck.length - 1); const [gone] = run.deck.splice(i, 1); return `She burns the memory of ${gone.id}. The deck feels lighter.`; } },
      { label: 'Buy lamp oil (−40 gold, +10 Max HP)', apply(run) { if (run.gold < 40) return 'She looks at your purse and says nothing.'; run.gold -= 40; run.maxHp += 10; heal(run, 10); return 'The blue flame settles into your chest.'; } },
      { label: 'Walk on', apply() { return '"Next keeper, then," she says to the dark.'; } },
    ],
  },
];
