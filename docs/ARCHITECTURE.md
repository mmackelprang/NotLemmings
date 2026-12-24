# Grunion Run: architecture and decisions

Status: draft for the build team, 22 December 2026. Read [SPEC.md](SPEC.md) first.

Mark asked for an "ARD". This reads that as an architecture document that records each key decision and its reason.

## 1. What shapes the design

- It is a browser game shared by link with one family. There is no server and no budget for one.
- Play is a crowd simulation on land that changes at the level of single units.
- Undo, Show me and automated level tests all need the same thing: a simulation that plays out identically every time.
- Several agents will build it at once, so the parts need narrow, stable boundaries.

## 2. Parts

```
levels (data) ──> sim (rules) ──events──> audio
                     │  │
                     │  └────state─────> view (canvas)
                     ▲
         commands    │
input / HUD ──> session (clock, command log, undo, show me) ──> storage
```

| Part | Owns | Must not |
|---|---|---|
| `sim` | Rules, land, crowd, commands, events | Touch the page, canvas, clock, storage or `Math.random` |
| `levels` | Level data and worked solutions | Contain logic |
| `planner` | Turning a worked solution into commands | Change simulation state directly |
| `session` | Fixed-step clock, pause, speed, command log, undo | Know how anything is drawn |
| `view` | Sky, land, props, Grunions, camera, particles | Change simulation state |
| `themes` | Who walks: the animal, props, backgrounds, words and choice of tunes | Change the rules, the land or the levels |
| `audio` | Tunes and effects made in the browser | Be needed for play |
| `ui` | Screens, buttons, pointer and keyboard input | Contain game rules |
| `storage` | Stars and settings, with a version number | Throw when storage is blocked |

## 3. The interfaces to agree first

Freeze these before parallel work begins. The prototype's `src/sim.ts` has working versions.

```ts
type Command =
  | { t: number; do: 'job'; id: number; job: Job | 'free' }
  | { t: number; do: 'pace'; value: number }
  | { t: number; do: 'wake' };          // Give up

class Sim {
  constructor(level: Level, relaxed?: boolean);
  run(command: Command): void;          // applied when tick === t, before the next step
  step(): void;                         // exactly one tick
  can(grunion: Grunion, job: Job | 'free'): boolean;
  readonly land: Uint8Array;            // 0 empty, 1 soft, 2 sea glass, 3 plank
  readonly crowd: Grunion[];            // index is the id, never reordered
  readonly edits: Edit[];               // every hole and plank, in order
  events: SimEvent[];                   // drained by view and audio
}
```

**Order within a tick.** This is part of the contract, because changing it changes level outcomes:

1. Raise the tick count, then release a new Grunion if one is due.
2. Count down busy crabs.
3. For each Grunion in id order: sneeze countdown, then its behaviour, then falling out, urchins, pool, crabs and blowholes.
4. Decide whether the level is over.

**Between the controls and the clock.** `Session` in `src/session/session.ts` plays one level. Controls call `give`, `changePace`, `giveUp` and `undo`, and set `paused` and `fast`. A session made with `show` plays the worked solution and ignores the player. Undo replaces `session.sim`, so read it every frame and never keep it. The main loop calls `advance`, then `takeEvents` once, and passes that list to the view and the sound.

## 4. Decisions

### D1. Write our own small engine
**Choice:** TypeScript and Canvas 2D, with no game framework.
**Why:** The hard part is land that changes unit by unit, which general physics engines do not suit. About 20 characters and a few image layers are well within Canvas 2D.
**Rejected:** Phaser and PixiJS, which add size and concepts for features this game does not use. Revisit if the frame-rate target is missed on real phones.

### D2. Deterministic simulation in fixed ticks
**Choice:** 30 ticks a second, whole-unit positions, no randomness, no clock access.
**Why:** The same commands always give the same result. That makes undo, Show me and level tests simple and trustworthy.
**Cost:** Any rule change can break levels. The level tests catch it.

### D3. Undo by replay
**Choice:** Keep only the command log. To undo, rebuild the level and replay to the earlier tick.
**Why:** There are no snapshots to keep in step, and a replay takes a small fraction of real time.
**Revisit if:** Undo late in a long level takes over 150 milliseconds on a phone. Then add a snapshot every 30 seconds.

### D4. Land is stored twice
**Choice:** The simulation keeps a grid of materials. The view keeps higher-resolution canvases and applies the same `edits` list to them.
**Why:** Rules stay simple and testable without a browser, while curves look smooth.
**Risk:** The two could drift apart. Both must use the shapes in `edits`. The view wears edges away a little (`src/view/outline.ts`), only inwards, and a visual test checks every level: nothing may look solid that is not.
**Speed:** The layers of land are put together in one canvas, and only the part around a new edit is painted again. Sky, clouds and hills are painted once for each size of page. Each level's landmark and whatever moves past it are drawn every frame, between the two.

### D5. Levels are typed data with a solution attached
**Choice:** Each level carries its shapes, limits and a worked solution in the same file.
**Why:** A level cannot be merged unless the test shows it can be won. Show me uses the same solution, so it cannot go stale.

### D6. HTML controls around a canvas
**Choice:** Buttons, dialogs and text are HTML. Only the beach is canvas.
**Why:** Focus, spoken names, text scaling and touch targets come built in.
**Rejected:** A UI framework. There are three simple screens.

### D7. Art and sound made in code
**Choice:** Draw characters with canvas paths and make sound with Web Audio.
**Why:** Nothing to license, tiny downloads, sharp at any size, and a clear record that it is original.
**Revisit if:** Mark wants illustrated or recorded assets. Keep `view` and `audio` replaceable, and record the origin of every file added.

### D8. Static hosting
**Choice:** Build to static files and deploy to GitHub Pages from the main branch.
**Why:** No server, and one link for the family.
**Confirmed:** Mark approved the public repository and the open link on 22 December 2026. `.github/workflows/deploy.yml` publishes every merge to main, and the page shows the commit it was built from.

### D9. Tooling
**Choice:** Vite, strict TypeScript, Vitest for rules and levels, Playwright for the browser, ESLint and Prettier. Use current stable versions at setup and commit the lockfile.
**Why:** Common, quick and well understood by agents. The prototype uses only esbuild and Node's test runner to stay small.

## 5. Performance limits

| Item | Limit |
|---|---|
| Simulation step, 20 Grunions, mid-range phone | 1 ms |
| Drawing a frame | 10 ms |
| Download, compressed, without fonts | 200 KB |
| Device pixel ratio used | 2 at most |

Draw layers that do not change once and reuse them. Do not animate blurs or filters.

## 6. Tests

| Layer | What it proves |
|---|---|
| Rules | Each job, hazard and limit in SPEC section 3, on tiny hand-made maps |
| Levels | The solution earns three stars, idling loses, and a replay is identical |
| Browser | Win a level by mouse and by touch, undo, pause, give up, settings survive a reload |
| Visual | Screenshots of each world and screen at phone, tablet and desktop sizes |
| Devices | A person plays on a real iPhone, iPad and Android phone before release |

## 7. Suggested repository

```
src/sim/      rules, land, planner
src/levels/   one file per world
src/session/  clock, commands, undo
src/view/     land, scenery, landmarks, movers, characters, camera
src/themes/   grunions, dodos, meerkats, and the scene behind each level
src/audio/    tunes (one file per animal), effects (as lists of notes), and the player
src/ui/       screens, input, storage
tests/        rules, levels, browser
docs/         these four documents
prototype/    reference only, not shipped
```
