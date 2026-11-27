# VAULTBREAK — agent context

VAULTBREAK is a browser FPS for desktop and landscape phones, built with Babylon.js, TypeScript and Vite. Two modes share one game: a three-chamber dungeon run ending in the Warden boss, and endless zombie survival with walkers, runners, brutes and ranged Spitters. CC0 GLB soldiers and infected keep their original rigs and animation clips; weapons, dungeon geometry and hitboxes are procedural, and a failed asset load leaves the procedural rig in place. Solo play is entirely client-side. Online co-op (2–4 players in a room) adds a Node WebSocket server that owns enemy AI, health, damage, waves, equipment and results. Leaving the room code blank means offline play.

## Stack

- Babylon.js 8 (`@babylonjs/core`, `@babylonjs/loaders`) — no React, no framework, one canvas
- TypeScript 5.8 (`strict`, `noEmit`) · Vite 7 · `"type": "module"`
- `ws` for co-op, executed by `tsx`; there is no separate server build output
- No test runner and no linter: `scripts/check-coop-perks.mjs` is the only automated check

## Client / server split

`server/index.ts` is authoritative **in co-op only**. It imports its rules straight from `src/` — `weapons`, `network`, `dungeon`, `modes`, `perks`, `equipment` — and owns the room, the 50 ms tick, enemy AI and movement, damage, waves, stage gates, grenades, spitter acid, revives, supplies, medkits, kills and the win/lose result. Keep those shared modules free of Babylon and DOM imports, or the server stops loading.

The client owns its own movement and camera. It sends `state` (position/yaw/pitch) plus intent: `shoot` with `enemyId`, `hitRegion`, `pellets`; `heal`; `grenade`; `supply`; `revive`; `loadout`. The server clamps the position, rejects out-of-stage/out-of-range/no-line-of-sight shots, re-derives damage from `getWeapon` and re-applies the hit multiplier, so client damage numbers never travel over the wire.

## Non-negotiables

- **Hit regions stay in sync.** Client meshes carry `metadata.multiplier` (head 2, torso 1, limbs 0.65); the server maps `hitRegion === 2 ? 2 : hitRegion === 0.65 ? 0.65 : 1`. Change one side only and co-op damage silently diverges from solo.
- **The protocol is one file.** Message shapes live in `src/network.ts` (`WorldState`, `ServerMessage`). Add a field there, then in the server's `tick()`/`send()` and the client's handler in `src/game.ts`.
- **Asset loading must degrade, not throw.** `loadCharacter` caches one container per GLB, instantiates per character, and clones per-class materials; call sites catch failures and log that procedural fallbacks remain active. New characters must keep that path.
- **No test suite.** Do not claim correctness from tests — as there are none. Verify in the browser and with `check:coop`.
- **Solo and co-op are two code paths.** The server tick and the client's own enemy/wave update mirror each other; a gameplay change usually needs the same change on both sides (see `game.ts` `isCoop` branches).

## Commands

| Command | Does |
| --- | --- |
| `npm run dev` | Vite dev server, `--host 0.0.0.0` (port 5173 unless taken) |
| `npm run server` | co-op server via `tsx server/index.ts`, `PORT ?? 2567` |
| `npm run build` | `tsc --noEmit && vite build`, writes `dist/` |
| `npm run preview` | serves `dist/` on `--host 0.0.0.0` |
| `npm run check:coop` | two simulated clients against an already-running server |

**The gate is `npm run server` in one terminal, then `npm run build` and `npm run check:coop`.** `dev` is for iterating, not verifying; `preview` only makes sense after a build.

## Layout

```
index.html                 # one page: welcome, deployment, HUD, mobile controls, entry script
src/main.ts                # DOM wiring, settings, event → HUD
src/game.ts                # Game: scene, player, weapons, enemies, solo/co-op branches
src/assets.ts              # GLB containers, per-class materials, animation clips
src/network.ts             # shared protocol types
src/weapons.ts · perks.ts · modes.ts · dungeon.ts · equipment.ts   # shared with the server
src/weaponModels.ts · audio.ts · style.css
server/index.ts            # authoritative co-op room server (single file)
scripts/check-coop-perks.mjs
public/assets/             # characters/*.glb + ATTRIBUTION.md, served as /assets/
dist/                      # build output, gitignored
```

## Verification

- Watch the browser console. A missing model logs one fallback warning; anything else is a defect.
- Open `http://localhost:5173/#debug` for the live readout: FPS, active meshes, draw calls, triangles, loaded rigs.
- Compare against the last recorded profile in the README (~175–180 draw calls, ~19–20k triangles on desktop; ~300 calls in a zombie wave). Re-measure and report real numbers — those figures are a reference, not a target to assert.
- `check:coop` proves room join and perk round-trip: two clients (`medic`/`smg`, `juggernaut`/`ak`) must both receive a `state` whose players carry both perks. It proves nothing about weapons, damage, movement, revives or loadout.

## Known traps

- `tsconfig.json` includes only `src`, so `tsc --noEmit` never sees `server/` or `scripts/`. Server type errors surface only when `npm run server` runs.
- `check:coop` hardcodes `ws://localhost:2567` with a 5-second timeout. Start the server first; a `PORT` override makes the check fail.
- Co-op state arrives at 20 Hz and the client interpolates, so a single stuttering frame is not evidence of a performance change.
- `dist/` is gitignored. Never commit it, and never hand-edit generated files there.

## Git

Small focused commits, docs in the same commit as the change. Never commit or push without explicit approval in the current session. Run the gate above before proposing a commit, and resolve a dirty tree before starting new work.
