# Saltspire

![make.fun competition](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ydankn-dot/saltspire-entry/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ydankn-dot/saltspire-entry/reward.svg)

A roguelike deckbuilder about one keeper, one lantern, and a lighthouse-spire
the sea took. Climb a branching map of 15 rooms — battles, elites, rests,
shops, unknown doors and a cache above the tide line — reading every enemy's
intent before you commit your light, drafting cards and relics as you go,
until the Mother of Low Water decides what the sea gives back.

Built for make.fun's [Make the best roguelike deckbuilder game](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600?ref=0a3zgsxr)
bounty (100 USDC prize pool).

## How it plays

- **The map** is a tide chart: six winding paths up 15 floors, generated from
  the run seed, so the same seed climbs the same spire. Choose your route —
  elites pay relics, rests heal or sharpen, shops sell forgetting.
- **Combat** is energy, a hand of five, and intents you can read: attack,
  defend, buff, weaken, or clog your deck with Silt. Block fades, Burn ticks,
  Vulnerable and Weak bend the maths, and the boss charges a blow you must
  answer or absorb.
- **Deckbuilding**: 36 original cards (attacks, skills, powers) that combine —
  set them Burning, then Grapple; read the incoming damage, then Mirror Sea —
  plus 10 relics, card upgrades, removal, events and three tide difficulties.
- **Feel**: cards lift and glow, damage numbers land, enemies flash and burst,
  and every cue is synthesised WebAudio. No image, font or sound files at all:
  every figure is drawn from shapes in `game/src/art.js`.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server. It plays offline with no
network request. Add `?seed=1234` for a chosen spire.

Mouse: click cards, enemies and rooms. Keys: `1`–`9` pick a card, `E` end
turn, `D` deck, `H` help, `Esc` close/deselect.

## Layout

- `game/index.html` — the page; `game/src/` splits the game by job:
  `cards.js` and `enemies.js` (data), `state.js` (run + map), `combat.js`
  (the fight engine), `art.js` (figures and card faces), `render.js`
  (screens), `input.js`, `audio.js`, `shots.js` (screenshot states), `main.js`.
- `main.ts` hands the game in: copies `game/` and `screenshots/` to `/output`
  and writes `dossier.json` via the kit's `vendor/makefun-game.ts`.

MIT licensed. An original game: its own names, art, sounds and spire.
