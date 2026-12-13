// enemies.js — the drowned things that keep the Saltspire. Each has a small
// move list; the combat engine rolls the next intent from it (never the same
// move three times running) and shows it before the player commits.

const E = (id, name, kind, hp, hue, moves, blurb) => ({ id, name, kind, hp, hue, moves, blurb });
// move: { kind:'attack'|'multi'|'defend'|'buff'|'debuff'|'silt'|'charge'|'summonless', dmg, hits, block, status, n, weight }

export const ENEMIES = [
  E('brute', 'Barnacle Brute', 'brute', [30, 36], 160, [
    { kind: 'attack', dmg: 8, weight: 3 },
    { kind: 'defend', block: 9, weight: 1 },
    { kind: 'attack', dmg: 11, weight: 1 },
  ], 'A dockhand the sea kept.'),
  E('moth', 'Lantern Moth', 'moth', [22, 27], 48, [
    { kind: 'multi', dmg: 3, hits: 2, weight: 3 },
    { kind: 'debuff', status: 'weak', n: 1, weight: 1 },
    { kind: 'attack', dmg: 7, weight: 2 },
  ], 'It wants your light, all of it.'),
  E('acolyte', 'Drowned Acolyte', 'acolyte', [26, 32], 265, [
    { kind: 'buff', status: 'strength', n: 2, weight: 1 },
    { kind: 'attack', dmg: 6, weight: 3 },
    { kind: 'defend', block: 7, weight: 1 },
  ], 'Still chanting to a tide that left.'),
  E('crab', 'Rust Crab', 'crab', [34, 40], 12, [
    { kind: 'attack', dmg: 7, weight: 2 },
    { kind: 'defend', block: 12, weight: 2 },
    { kind: 'multi', dmg: 4, hits: 2, weight: 2 },
  ], 'Its shell is a shipwreck in miniature.'),
  E('eel', 'Gloom Eel', 'eel', [24, 29], 190, [
    { kind: 'attack', dmg: 10, weight: 3 },
    { kind: 'debuff', status: 'vuln', n: 1, weight: 1 },
    { kind: 'multi', dmg: 2, hits: 3, weight: 2 },
  ], 'A ribbon of cold water with teeth.'),
  E('siltmother', 'Siltmother', 'siltmother', [38, 44], 45, [
    { kind: 'silt', n: 1, weight: 2 },
    { kind: 'attack', dmg: 9, weight: 3 },
    { kind: 'defend', block: 8, weight: 1 },
  ], 'She packs your pockets with riverbed.'),
  E('wraith', 'Bell Wraith', 'wraith', [56, 64], 230, [
    { kind: 'multi', dmg: 4, hits: 3, weight: 3 },
    { kind: 'debuff', status: 'weak', n: 2, weight: 1 },
    { kind: 'attack', dmg: 14, weight: 2 },
    { kind: 'buff', status: 'strength', n: 2, weight: 1 },
  ], 'The fog bell learned to hate.'),
  E('shade', "Harbormaster's Shade", 'shade', [62, 70], 320, [
    { kind: 'attack', dmg: 13, weight: 3 },
    { kind: 'defend', block: 14, weight: 1 },
    { kind: 'debuff', status: 'vuln', n: 2, weight: 1 },
    { kind: 'multi', dmg: 5, hits: 2, weight: 2 },
  ], 'He still stamps papers no ship will read.'),
  E('mother', 'Mother of Low Water', 'mother', [126, 126], 275, [
    { kind: 'attack', dmg: 12, weight: 3 },
    { kind: 'multi', dmg: 4, hits: 3, weight: 2 },
    { kind: 'charge', weight: 1 },
    { kind: 'debuff', status: 'weak', n: 1, weight: 1 },
    { kind: 'buff', status: 'strength', n: 1, weight: 1 },
  ], 'She decides what the sea gives back.'),
];
export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

const EARLY = [['brute'], ['moth', 'moth'], ['acolyte'], ['crab'], ['eel'], ['moth', 'acolyte']];
const LATE = [['siltmother'], ['eel', 'moth'], ['brute', 'acolyte'], ['crab', 'eel'], ['siltmother', 'moth'], ['brute', 'brute']];
const ELITES = [['wraith'], ['shade'], ['wraith', 'moth']];

export function encounterFor(rng, floor, nodeType) {
  if (nodeType === 'boss') return ['mother'];
  if (nodeType === 'elite') return [...rng.pick(ELITES)];
  return [...rng.pick(floor <= 5 ? EARLY : LATE)];
}

export function intentLabel(move, enemy) {
  if (!move) return '';
  const str = enemy.status.strength || 0;
  switch (move.kind) {
    case 'attack': return `⚔ ${Math.max(0, move.dmg + str)}`;
    case 'multi': return `⚔ ${Math.max(0, move.dmg + str)}×${move.hits}`;
    case 'defend': return `⛨ ${move.block}`;
    case 'buff': return '↑ Strength';
    case 'debuff': return move.status === 'weak' ? '↓ Weak' : '◎ Vulnerable';
    case 'silt': return '≋ Silt';
    case 'charge': return '✹ Charging…';
    case 'unleash': return `⚔ ${Math.max(0, move.dmg + str)}!`;
    default: return '?';
  }
}

export function intentDamage(move, enemy) {
  if (!move || !['attack', 'multi', 'unleash'].includes(move.kind)) return 0;
  const per = Math.max(0, move.dmg + (enemy.status.strength || 0));
  const weakened = enemy.status.weak > 0 ? Math.floor(per * 0.75) : per;
  return weakened * (move.hits || 1);
}
