// cards.js — every card and relic in Saltspire, as data. Effects are small
// instruction lists the combat engine interprets, so a card reads like its text:
//   { dmg: 6 } { dmg: 3, hits: 2 } { block: 5 } { draw: 1 } { energy: 1 }
//   { status: 'burn', n: 2, on: 'enemy'|'all'|'self' } { heal: 3 } { exhaust: true }
// Upgraded copies carry an `up` patch merged over the base definition.

export const RARITY = {
  starter: { label: 'Starter', color: '#9db4c0', weight: 0 },
  common: { label: 'Common', color: '#cfe3ec', weight: 62 },
  uncommon: { label: 'Uncommon', color: '#7fd4c1', weight: 30 },
  rare: { label: 'Rare', color: '#f2c14e', weight: 8 },
  curse: { label: 'Silt', color: '#8a7f6a', weight: 0 },
};

const C = (id, name, cost, type, rarity, target, glyph, hue, text, fx, up = {}) =>
  ({ id, name, cost, type, rarity, target, glyph, hue, text, fx, up });

export const CARDS = [
  // ---- starter deck ----
  C('jab', 'Lantern Jab', 1, 'attack', 'starter', 'enemy', '✦', 38, 'Deal 6 damage.', [{ dmg: 6 }], { text: 'Deal 9 damage.', fx: [{ dmg: 9 }] }),
  C('brace', 'Brace', 1, 'skill', 'starter', 'self', '⛨', 205, 'Gain 5 Block.', [{ block: 5 }], { text: 'Gain 8 Block.', fx: [{ block: 8 }] }),
  C('flare', 'Flare Toss', 1, 'attack', 'starter', 'enemy', '✺', 18, 'Deal 4 damage. Apply 2 Burn.', [{ dmg: 4 }, { status: 'burn', n: 2, on: 'enemy' }], { text: 'Deal 6 damage. Apply 3 Burn.', fx: [{ dmg: 6 }, { status: 'burn', n: 3, on: 'enemy' }] }),
  C('breath', 'Deep Breath', 0, 'skill', 'starter', 'self', '≈', 190, 'Draw 1 card. Gain 2 Block.', [{ draw: 1 }, { block: 2 }], { text: 'Draw 2 cards. Gain 2 Block.', fx: [{ draw: 2 }, { block: 2 }] }),
  // ---- commons ----
  C('harpoon', 'Harpoon Hook', 1, 'attack', 'common', 'enemy', '⚓', 210, 'Deal 7 damage. Apply 1 Vulnerable.', [{ dmg: 7 }, { status: 'vuln', n: 1, on: 'enemy' }], { text: 'Deal 9 damage. Apply 2 Vulnerable.', fx: [{ dmg: 9 }, { status: 'vuln', n: 2, on: 'enemy' }] }),
  C('twinflare', 'Twin Flares', 1, 'attack', 'common', 'enemy', '✦✦', 30, 'Deal 3 damage twice.', [{ dmg: 3, hits: 2 }], { text: 'Deal 4 damage twice.', fx: [{ dmg: 4, hits: 2 }] }),
  C('shoulder', 'Shoulder the Tide', 1, 'skill', 'common', 'self', '≈', 200, 'Gain 8 Block.', [{ block: 8 }], { text: 'Gain 11 Block.', fx: [{ block: 11 }] }),
  C('quickstep', 'Quickstep', 0, 'skill', 'common', 'self', '➤', 160, 'Gain 3 Block. Draw 1 card.', [{ block: 3 }, { draw: 1 }], { text: 'Gain 5 Block. Draw 1 card.', fx: [{ block: 5 }, { draw: 1 }] }),
  C('emberdart', 'Ember Dart', 0, 'attack', 'common', 'enemy', '➶', 12, 'Deal 3 damage. Apply 1 Burn.', [{ dmg: 3 }, { status: 'burn', n: 1, on: 'enemy' }], { text: 'Deal 5 damage. Apply 1 Burn.', fx: [{ dmg: 5 }, { status: 'burn', n: 1, on: 'enemy' }] }),
  C('oilslick', 'Oil Slick', 1, 'skill', 'common', 'enemy', '●', 45, 'Apply 3 Burn and 1 Weak.', [{ status: 'burn', n: 3, on: 'enemy' }, { status: 'weak', n: 1, on: 'enemy' }], { text: 'Apply 5 Burn and 1 Weak.', fx: [{ status: 'burn', n: 5, on: 'enemy' }, { status: 'weak', n: 1, on: 'enemy' }] }),
  C('netcast', 'Net Cast', 1, 'skill', 'common', 'enemy', '▦', 150, 'Apply 2 Weak. Gain 4 Block.', [{ status: 'weak', n: 2, on: 'enemy' }, { block: 4 }], { text: 'Apply 3 Weak. Gain 6 Block.', fx: [{ status: 'weak', n: 3, on: 'enemy' }, { block: 6 }] }),
  C('bell', 'Rallying Bell', 1, 'skill', 'common', 'self', '♫', 48, 'Gain 1 Strength.', [{ status: 'strength', n: 1, on: 'self' }], { text: 'Gain 2 Strength.', fx: [{ status: 'strength', n: 2, on: 'self' }] }),
  C('patch', 'Patch the Hull', 1, 'skill', 'common', 'self', '✚', 120, 'Gain 6 Block. Draw 1 card.', [{ block: 6 }, { draw: 1 }], { cost: 0 }),
  C('cleave', 'Sweeping Oar', 1, 'attack', 'common', 'all', '⟳', 220, 'Deal 5 damage to ALL enemies.', [{ dmg: 5, all: true }], { text: 'Deal 7 damage to ALL enemies.', fx: [{ dmg: 7, all: true }] }),
  C('siphon', 'Siphon Glow', 1, 'attack', 'common', 'enemy', '☾', 275, 'Deal 5 damage. Heal 3 HP.', [{ dmg: 5 }, { heal: 3 }], { text: 'Deal 7 damage. Heal 4 HP.', fx: [{ dmg: 7 }, { heal: 4 }] }),
  // ---- uncommons ----
  C('stormlash', 'Storm Lash', 2, 'attack', 'uncommon', 'all', '⚡', 255, 'Deal 10 damage to ALL enemies.', [{ dmg: 10, all: true }], { text: 'Deal 13 damage to ALL enemies.', fx: [{ dmg: 13, all: true }] }),
  C('keg', 'Powder Keg', 2, 'attack', 'uncommon', 'enemy', '✹', 8, 'Deal 16 damage. Gain 1 Weak.', [{ dmg: 16 }, { status: 'weak', n: 1, on: 'self' }], { text: 'Deal 20 damage. Gain 1 Weak.', fx: [{ dmg: 20 }, { status: 'weak', n: 1, on: 'self' }] }),
  C('fortify', 'Fortify', 2, 'skill', 'uncommon', 'self', '♜', 215, 'Gain 14 Block.', [{ block: 14 }], { text: 'Gain 18 Block.', fx: [{ block: 18 }] }),
  C('secondwind', 'Second Wind', 1, 'skill', 'uncommon', 'self', '↻', 175, 'Draw 3 cards. Exhaust.', [{ draw: 3 }, { exhaust: true }], { text: 'Draw 4 cards. Exhaust.', fx: [{ draw: 4 }, { exhaust: true }] }),
  C('cinderrain', 'Cinder Rain', 2, 'attack', 'uncommon', 'all', '☂', 22, 'Deal 4 damage and apply 2 Burn to ALL enemies.', [{ dmg: 4, all: true }, { status: 'burn', n: 2, on: 'all' }], { text: 'Deal 6 damage and apply 3 Burn to ALL enemies.', fx: [{ dmg: 6, all: true }, { status: 'burn', n: 3, on: 'all' }] }),
  C('riposte', 'Riposte', 1, 'skill', 'uncommon', 'self', '⚔', 340, 'Gain 7 Block and 3 Thorns.', [{ block: 7 }, { status: 'thorns', n: 3, on: 'self' }], { text: 'Gain 9 Block and 5 Thorns.', fx: [{ block: 9 }, { status: 'thorns', n: 5, on: 'self' }] }),
  C('anchor', 'Anchor Drop', 2, 'attack', 'uncommon', 'enemy', '⚓', 230, 'Deal 12 damage. Apply 1 Weak and 1 Vulnerable.', [{ dmg: 12 }, { status: 'weak', n: 1, on: 'enemy' }, { status: 'vuln', n: 1, on: 'enemy' }], { text: 'Deal 15 damage. Apply 2 Weak and 1 Vulnerable.', fx: [{ dmg: 15 }, { status: 'weak', n: 2, on: 'enemy' }, { status: 'vuln', n: 1, on: 'enemy' }] }),
  C('lanternheart', 'Lantern Heart', 1, 'power', 'uncommon', 'self', '♥', 350, 'Gain 2 Regen.', [{ status: 'regen', n: 2, on: 'self' }], { text: 'Gain 3 Regen.', fx: [{ status: 'regen', n: 3, on: 'self' }] }),
  C('stoking', 'Stoking the Wick', 1, 'power', 'uncommon', 'self', '♨', 28, 'Gain 2 Strength.', [{ status: 'strength', n: 2, on: 'self' }], { text: 'Gain 3 Strength.', fx: [{ status: 'strength', n: 3, on: 'self' }] }),
  C('tarcoat', 'Tarred Coat', 2, 'power', 'uncommon', 'self', '⛨', 90, 'Gain 4 Plating: Block at each turn start.', [{ status: 'plating', n: 4, on: 'self' }], { cost: 1 }),
  C('mirrorsea', 'Mirror Sea', 1, 'skill', 'uncommon', 'self', '◐', 195, 'Gain Block equal to the enemies\' total intended damage.', [{ blockFromIntents: true }], { cost: 0 }),
  C('kindling', 'Kindling', 0, 'skill', 'uncommon', 'self', '♧', 40, 'Gain 1 Energy. Exhaust.', [{ energy: 1 }, { exhaust: true }], { text: 'Gain 2 Energy. Exhaust.', fx: [{ energy: 2 }, { exhaust: true }] }),
  C('grapple', 'Grapple Line', 1, 'attack', 'uncommon', 'enemy', '⌁', 185, 'Deal 4 damage 3 times if the enemy is Burning, else once.', [{ dmg: 4, hitsIfBurning: 3 }], { text: 'Deal 5 damage 3 times if the enemy is Burning, else once.', fx: [{ dmg: 5, hitsIfBurning: 3 }] }),
  // ---- rares ----
  C('whiteout', 'Whiteout Flare', 3, 'attack', 'rare', 'all', '☀', 50, 'Deal 24 damage to ALL enemies. Exhaust.', [{ dmg: 24, all: true }, { exhaust: true }], { text: 'Deal 30 damage to ALL enemies. Exhaust.', fx: [{ dmg: 30, all: true }, { exhaust: true }] }),
  C('aegis', 'Aegis of Dawn', 2, 'skill', 'rare', 'self', '✪', 46, 'Gain 20 Block. Draw 1 card.', [{ block: 20 }, { draw: 1 }], { text: 'Gain 26 Block. Draw 1 card.', fx: [{ block: 26 }, { draw: 1 }] }),
  C('frenzy', 'Frenzy of Sparks', 0, 'skill', 'rare', 'self', '✧', 55, 'Gain 2 Energy. Draw 2 cards. Exhaust.', [{ energy: 2 }, { draw: 2 }, { exhaust: true }], { text: 'Gain 2 Energy. Draw 3 cards. Exhaust.', fx: [{ energy: 2 }, { draw: 3 }, { exhaust: true }] }),
  C('gallows', 'Gallows Hook', 2, 'attack', 'rare', 'enemy', '†', 320, 'Deal 10 damage. Double it if the enemy is Vulnerable.', [{ dmg: 10, doubleIfVuln: true }], { text: 'Deal 14 damage. Double it if the enemy is Vulnerable.', fx: [{ dmg: 14, doubleIfVuln: true }] }),
  C('salvo', 'Grand Salvo', 2, 'attack', 'rare', 'enemy', '✸', 15, 'Deal 5 damage 3 times.', [{ dmg: 5, hits: 3 }], { text: 'Deal 6 damage 3 times.', fx: [{ dmg: 6, hits: 3 }] }),
  C('phoenix', 'Phoenix Ash', 2, 'power', 'rare', 'self', '♆', 5, 'The next time you would die, heal to 20 HP instead.', [{ status: 'phoenix', n: 1, on: 'self' }], { cost: 1 }),
  C('tidereversal', 'Tide Reversal', 1, 'skill', 'rare', 'self', '⇄', 205, 'Gain 4 Block per Burn on all enemies. Draw 1 card.', [{ blockPerBurn: 4 }, { draw: 1 }], { text: 'Gain 6 Block per Burn on all enemies. Draw 1 card.', fx: [{ blockPerBurn: 6 }, { draw: 1 }] }),
  // ---- silt (clog) ----
  C('silt', 'Silt', 99, 'curse', 'curse', 'none', '≋', 45, 'Unplayable. It only weighs the hand down.', [], {}),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function cardDef(inst) {
  const base = CARD_BY_ID[inst.id];
  if (!inst.up) return base;
  return { ...base, ...base.up, name: base.name + '+' };
}

export function starterDeck() {
  return ['jab', 'jab', 'jab', 'jab', 'brace', 'brace', 'brace', 'brace', 'flare', 'breath']
    .map((id) => ({ id, up: false }));
}

export function rewardPool() {
  return CARDS.filter((c) => ['common', 'uncommon', 'rare'].includes(c.rarity));
}

export const RELICS = [
  { id: 'emberwick', name: 'Ember Wick', glyph: '✧', text: 'Gain 1 extra Energy on your first turn of each fight.' },
  { id: 'saltcharm', name: 'Salt Charm', glyph: '✦', text: 'Start each fight with 6 Block.' },
  { id: 'compass', name: 'Brass Compass', glyph: '✛', text: 'Draw 1 extra card on your first turn of each fight.' },
  { id: 'gullfeather', name: 'Gull Feather', glyph: '❧', text: 'Heal 3 HP after each fight you win.' },
  { id: 'ironanchor', name: 'Iron Anchor', glyph: '⚓', text: 'Start each fight with 1 Strength.' },
  { id: 'tidepearl', name: 'Tide Pearl', glyph: '○', text: 'Earn 40% more gold from fights.' },
  { id: 'lanternoil', name: 'Lantern Oil', glyph: '♨', text: 'Your Burn applies 1 extra stack.' },
  { id: 'drownedcrown', name: 'Drowned Crown', glyph: '♛', text: '+12 Max HP, and heal 12 now.' },
  { id: 'stormglass', name: 'Storm Glass', glyph: '◍', text: 'Enemies start each fight with 1 Weak.' },
  { id: 'keepsake', name: 'Keeper\'s Keepsake', glyph: '♥', text: 'Heal 6 HP whenever you climb to a new room.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const STATUS_INFO = {
  burn: { label: 'Burn', glyph: '♨', color: '#ff9a3c', text: 'Takes this much damage at turn start, then Burn falls by 1.' },
  vuln: { label: 'Vulnerable', glyph: '◎', color: '#f2c14e', text: 'Takes 50% more attack damage.' },
  weak: { label: 'Weak', glyph: '↓', color: '#9db4c0', text: 'Deals 25% less attack damage.' },
  strength: { label: 'Strength', glyph: '✊', color: '#ff7a6b', text: 'Attacks deal this much extra damage per hit.' },
  thorns: { label: 'Thorns', glyph: '✵', color: '#7fd4c1', text: 'Attackers take this much damage back.' },
  regen: { label: 'Regen', glyph: '♥', color: '#8fe388', text: 'Heals this much at the end of your turn.' },
  plating: { label: 'Plating', glyph: '⛨', color: '#a8c8e8', text: 'Gain this much Block at the start of your turn.' },
  phoenix: { label: 'Phoenix Ash', glyph: '♆', color: '#ffb3a0', text: 'Revive at 20 HP instead of dying, once.' },
};
