import {
  BALLOON_OPENS,
  HEIGHT,
  MAX_PACE,
  PLANKS,
  SAFE_FALL,
  SNEEZE_TICKS,
  TALL,
  TICKS,
  TOSS_HIGH,
} from './constants.ts';
import { paintLand } from './land.ts';
import {
  LAND,
  type Command,
  type Edit,
  type Grunion,
  type Job,
  type Level,
  type Lost,
  type SimEvent,
  type State,
} from './types.ts';

const FIRST_ARRIVAL = 45;
/** Tallest step a walker takes, up or down. */
const STEP = 5;
const FALL_SPEED = 3;
const FLOAT_SPEED = 1;
/** Digging and climbing move once in this many ticks. */
const WORK_TICKS = 2;
/** Half the height of a tunnel. */
const TUNNEL_RADIUS = 8;
const PLANK_TICKS = 14;
const PLANK_WIDTH = 8;
const PLANK_HEIGHT = 2;
const PLANK_FORWARD = 4;
/** Planks that make the warning sound. */
const WARNING_PLANKS = 2;
const SHRUG_TICKS = 40;
const SNEEZE_RADIUS = 20;
/** After giving up: ticks to the first sneeze, then between sneezes. */
const WAKE_DELAY = 30;
const WAKE_GAP = 4;
const CRAB_REST = 90;
const TOSS_SPEED = 3;

/** The rules of the game. The same level and the same commands always play out the same way. */
export class Sim {
  readonly level: Level;
  /** No time limit. */
  readonly relaxed: boolean;
  /** `LAND` values, row by row from the top. */
  readonly land: Uint8Array;
  /** Everyone who has arrived. The index is the id, and the order never changes. */
  readonly crowd: Grunion[] = [];
  /** Every hole and plank, in order. */
  readonly edits: Edit[] = [];
  /** Jobs still to give. */
  readonly left: Record<Job, number>;
  /** Ticks until each crab in `level.crabs` can grab again. */
  readonly crabRest: number[];
  /**
   * Added to by `step` and `run`. Only the owner of the clock (session) empties it, after passing
   * the list to both the view and the sound. Events from a replay are thrown away.
   */
  events: SimEvent[] = [];
  tick = 0;
  pace: number;
  home = 0;
  gone = 0;
  /** The player has given up. */
  waking = false;
  over = false;
  private nextArrival = FIRST_ARRIVAL;

  constructor(level: Level, relaxed = false) {
    this.level = level;
    this.relaxed = relaxed;
    this.pace = level.pace;
    this.left = {
      tunnel: 0,
      dig: 0,
      slope: 0,
      stairs: 0,
      guard: 0,
      suckers: 0,
      balloon: 0,
      sneeze: 0,
      ...level.jobs,
    };
    this.crabRest = (level.crabs ?? []).map(() => 0);
    this.land = paintLand(level);
  }

  /** What is in a cell. Beyond the sides is sea glass, and above and below is open. */
  at(x: number, y: number): number {
    if (x < 0 || x >= this.level.width) return LAND.crystal;
    if (y < 0 || y >= HEIGHT) return LAND.empty;
    return this.land[y * this.level.width + x];
  }

  get spawned(): number {
    return this.crowd.length;
  }

  /** How many are on the land now. */
  get out(): number {
    return this.spawned - this.home - this.gone;
  }

  get secondsLeft(): number {
    return Math.max(0, this.level.seconds - this.tick / TICKS);
  }

  /** Whether this Grunion can take this job right now. */
  can(c: Grunion, job: Job | 'free'): boolean {
    if (c.state === 'home' || c.state === 'lost') return false;
    if (job === 'free') return c.state === 'guard';
    if (this.left[job] <= 0) return false;
    if (job === 'sneeze') return c.sneeze === 0;
    if (c.state === 'guard') return false;
    if (job === 'suckers') return !c.suckers;
    if (job === 'balloon') return !c.balloon;
    if (c.state === 'fall' || c.state === 'toss' || c.state === 'climb') return false;
    if (job === 'tunnel') return !c.eager && c.state !== 'tunnel';
    return c.state !== job;
  }

  /**
   * Carries out a command. Call it when `sim.tick === command.t`, before the next `step`, so a
   * command at tick 0 comes before the first step. One that is not allowed does nothing.
   */
  run(command: Command): void {
    if (this.over) return;
    switch (command.do) {
      case 'pace':
        this.pace = Math.max(this.level.pace, Math.min(MAX_PACE, command.value));
        // A faster pace also shortens the wait already under way, but never brings the first one early.
        if (this.spawned > 0) this.nextArrival = Math.min(this.nextArrival, this.tick + this.gap());
        return;
      case 'wake':
        this.wake();
        return;
      case 'job':
        this.give(this.crowd[command.id], command.job);
    }
  }

  /**
   * Moves on by exactly one tick. The order is part of the contract, because it changes outcomes:
   *
   * 1. Raise the tick count, then release a new Grunion if one is due.
   * 2. Count down busy crabs.
   * 3. For each Grunion in id order: sneeze countdown, then its behaviour, then
   *    falling out, urchins, pool, crabs and blowholes.
   * 4. Decide whether the level is over.
   *
   * Those who are home or lost only have `t` raised, which the view needs for their last
   * animation. Once `over` is true, this does nothing at all.
   */
  step(): void {
    if (this.over) return;
    this.tick++;
    if (!this.waking && this.spawned < this.level.count && this.tick >= this.nextArrival) this.arrive();
    for (let i = 0; i < this.crabRest.length; i++) if (this.crabRest[i] > 0) this.crabRest[i]--;
    for (const c of this.crowd) {
      c.t++;
      if (c.state !== 'home' && c.state !== 'lost') this.live(c);
    }
    const everyoneOut = this.waking || this.spawned === this.level.count;
    this.over = (everyoneOut && this.out === 0) || (!this.relaxed && this.secondsLeft <= 0);
  }

  // ---------- Arriving, jobs and leaving ----------

  /** Ticks between arrivals at the current pace. */
  private gap(): number {
    return Math.round(8 + (99 - this.pace) * 0.85);
  }

  private arrive(): void {
    const { x, y, dir } = this.level.spawn;
    const c: Grunion = {
      id: this.spawned,
      x,
      y,
      dir,
      state: 'fall',
      t: 0,
      fallen: 0,
      suckers: false,
      balloon: false,
      eager: false,
      planks: 0,
      sneeze: 0,
    };
    this.crowd.push(c);
    this.nextArrival = this.tick + this.gap();
    this.say('spawn', c);
  }

  private give(c: Grunion | undefined, job: Job | 'free'): void {
    if (!c || !this.can(c, job)) return;
    this.say('job', c);
    if (job === 'free') {
      this.become(c, 'walk');
      return;
    }
    this.left[job]--;
    switch (job) {
      case 'suckers':
        c.suckers = true;
        return;
      case 'balloon':
        c.balloon = true;
        return;
      case 'sneeze':
        c.sneeze = SNEEZE_TICKS;
        return;
      case 'tunnel':
        c.eager = true;
        this.become(c, 'walk');
        return;
      default:
        c.eager = false;
        c.planks = job === 'stairs' ? PLANKS : 0;
        this.become(c, job);
    }
  }

  private wake(): void {
    if (this.waking) return;
    this.waking = true;
    let n = 0;
    for (const c of this.crowd) {
      if (c.state !== 'home' && c.state !== 'lost' && c.sneeze === 0) c.sneeze = WAKE_DELAY + WAKE_GAP * n++;
    }
  }

  private say(kind: SimEvent['kind'], c: Grunion): void {
    this.events.push({ kind, x: c.x, y: c.y });
  }

  private become(c: Grunion, state: State): void {
    c.state = state;
    c.t = 0;
    if (state === 'fall') c.fallen = 0;
  }

  private lose(c: Grunion, why: Lost): void {
    c.lost = why;
    this.become(c, 'lost');
    this.gone++;
    this.say(why, c);
  }

  // ---------- One Grunion, one tick ----------

  private live(c: Grunion): void {
    if (c.sneeze > 0 && --c.sneeze === 0) {
      this.hole(c.x, c.y - 6, SNEEZE_RADIUS);
      this.say('boom', c);
      this.lose(c, 'sneeze');
      return;
    }
    if (this.act(c) === 'bump') this.lose(c, 'bump');
    else if (c.y >= HEIGHT) this.lose(c, 'bottom');
    else if (this.inUrchins(c)) this.lose(c, 'urchin');
    else if (c.state !== 'guard') this.meet(c);
  }

  private inUrchins(c: Grunion): boolean {
    return (this.level.urchins ?? []).some(
      ([x, y, w, h]) => c.x >= x && c.x < x + w && c.y > y + 4 && c.y <= y + h,
    );
  }

  /** Planks over a blowhole lift walkers clear of it, and digging away the land it stands on stops it for good. */
  private onVent(c: Grunion): boolean {
    return (this.level.vents ?? []).some(
      ({ x, y }) => Math.abs(c.x - x) <= 1 && Math.abs(c.y - y) <= 1 && this.at(x, y) === LAND.soft,
    );
  }

  /** The pool, then the crabs, then the blowholes. */
  private meet(c: Grunion): void {
    const { pool, crabs = [] } = this.level;
    if (Math.abs(c.x - pool.x) <= 4 && Math.abs(c.y - pool.y) <= 6) {
      this.become(c, 'home');
      this.home++;
      this.say('home', c);
      return;
    }
    const i = crabs.findIndex(
      (crab, n) => this.crabRest[n] === 0 && Math.abs(c.x - crab.x) <= 5 && Math.abs(c.y - crab.y) <= 8,
    );
    if (i >= 0) {
      this.crabRest[i] = CRAB_REST;
      this.lose(c, 'crab');
    } else if (c.state === 'walk' && this.onVent(c)) {
      this.become(c, 'toss');
      this.say('toss', c);
    }
  }

  /** Does what its state says. Reports a landing that was too hard. */
  private act(c: Grunion): 'bump' | undefined {
    switch (c.state) {
      case 'walk':
        this.walk(c);
        break;
      case 'fall':
        return this.fall(c);
      case 'toss':
        this.toss(c);
        break;
      case 'climb':
        this.climb(c);
        break;
      case 'tunnel':
        this.tunnel(c);
        break;
      case 'dig':
        this.dig(c);
        break;
      case 'slope':
        this.slope(c);
        break;
      case 'stairs':
        this.stairs(c);
        break;
      case 'shrug':
        if (!this.onGround(c)) this.become(c, 'fall');
        else if (c.t > SHRUG_TICKS) this.become(c, 'walk');
        break;
      case 'guard':
        if (!this.onGround(c)) this.become(c, 'fall');
        break;
      case 'home':
      case 'lost':
    }
    return undefined;
  }

  private onGround(c: Grunion): boolean {
    return this.at(c.x, c.y) !== LAND.empty;
  }

  private turn(c: Grunion): void {
    c.dir = c.dir === 1 ? -1 : 1;
  }

  private walk(c: Grunion): void {
    if (this.guardAhead(c)) {
      this.turn(c);
      return;
    }
    const nx = c.x + c.dir;
    let up = 0;
    while (up <= STEP && this.at(nx, c.y - 1 - up)) up++;
    if (up > STEP) {
      if (c.eager && this.softAhead(c) && !this.crystalAhead(c)) {
        c.eager = false;
        this.become(c, 'tunnel');
      } else if (c.suckers && nx >= 0 && nx < this.level.width) this.become(c, 'climb');
      else this.turn(c);
      return;
    }
    c.x = nx;
    if (up > 0) {
      c.y -= up;
      return;
    }
    let down = 0;
    while (down < STEP && !this.at(nx, c.y + down)) down++;
    if (this.at(nx, c.y + down)) c.y += down;
    else this.become(c, 'fall');
  }

  private guardAhead(c: Grunion): boolean {
    return this.crowd.some((g) => {
      const ahead = (g.x - c.x) * c.dir;
      return g.state === 'guard' && ahead > 0 && ahead <= 10 && Math.abs(g.y - c.y) <= TALL;
    });
  }

  private fall(c: Grunion): 'bump' | undefined {
    const speed = c.balloon && c.fallen >= BALLOON_OPENS ? FLOAT_SPEED : FALL_SPEED;
    for (let i = 0; i < speed; i++) {
      if (this.onGround(c)) {
        if (c.fallen > SAFE_FALL && !c.balloon) return 'bump';
        this.become(c, 'walk');
        return undefined;
      }
      c.y++;
      c.fallen++;
    }
    return undefined;
  }

  /** Up and a little forward, until it runs out or a ceiling is in the way. A wall only stops the forward part. */
  private toss(c: Grunion): void {
    for (let i = 0; i < TOSS_SPEED; i++) {
      if (this.at(c.x, c.y - TALL - 1)) {
        this.become(c, 'fall');
        return;
      }
      c.y--;
    }
    const nx = c.x + c.dir;
    let clear = true;
    for (let h = 1; h <= TALL; h++) if (this.at(nx, c.y - h)) clear = false;
    if (clear) c.x = nx;
    if (c.t * TOSS_SPEED >= TOSS_HIGH) this.become(c, 'fall');
  }

  private climb(c: Grunion): void {
    if (c.t % WORK_TICKS) return;
    if (this.at(c.x, c.y - TALL)) {
      this.turn(c);
      this.become(c, 'fall');
    } else if (!this.at(c.x + c.dir, c.y - 1)) {
      c.x += c.dir;
      this.become(c, 'walk');
    } else c.y--;
  }

  private stairs(c: Grunion): void {
    if (!this.onGround(c)) {
      this.become(c, 'fall');
      return;
    }
    if (c.t % PLANK_TICKS) return;
    const ahead = c.x + PLANK_FORWARD * c.dir;
    for (let h = PLANK_HEIGHT + 1; h <= TALL + 1; h++) {
      if (!this.at(ahead, c.y - h)) continue;
      // Low is a wall to walk up to. High is a ceiling to turn back from.
      if (h > TALL / 2 + 1) this.turn(c);
      this.become(c, 'walk');
      return;
    }
    this.plank(c.dir > 0 ? c.x - 1 : c.x - 6, c.y - PLANK_HEIGHT, c.planks);
    c.y -= PLANK_HEIGHT;
    c.x = ahead;
    this.closeGap(c);
    c.planks--;
    this.say(c.planks < WARNING_PLANKS ? 'lastplanks' : 'plank', c);
    if (c.planks === 0) this.become(c, 'shrug');
  }

  /**
   * A plank reaches 2 units past the builder's new place. If land begins 4 past it, the one empty
   * column between is too thin to see, but everyone would fall down it. So the plank is a bit longer.
   */
  private closeGap(c: Grunion): void {
    const x = c.x + 3 * c.dir;
    // Not a gap if a walker could step down onto something there.
    for (let y = c.y; y <= c.y + STEP; y++) if (this.at(x, y)) return;
    for (let y = c.y - TALL; y <= c.y + STEP; y++) {
      if (!this.at(x + c.dir, y)) continue;
      this.plank(x, c.y, c.planks, 1);
      return;
    }
  }

  private tunnel(c: Grunion): void {
    if (!this.onGround(c)) {
      this.become(c, 'fall');
      return;
    }
    if (c.t % WORK_TICKS) return;
    if (this.crystalAhead(c)) {
      this.clink(c);
      return;
    }
    if (!this.softAhead(c)) {
      this.become(c, 'walk');
      return;
    }
    c.x += c.dir;
    this.hole(c.x + 2 * c.dir, c.y - TUNNEL_RADIUS, TUNNEL_RADIUS);
    this.scrape(c);
  }

  private slope(c: Grunion): void {
    if (c.t % WORK_TICKS) return;
    const x = c.x + c.dir;
    const y = c.y + (c.t % (2 * WORK_TICKS) === 0 ? 1 : 0);
    const found = this.look(x + 2 * c.dir, y - TUNNEL_RADIUS, TUNNEL_RADIUS);
    if (found.crystal) {
      this.clink(c);
      return;
    }
    // The first few cuts can be in the open while the ramp gets below the surface.
    if (!found.soft && c.t > 8) {
      this.become(c, this.onGround(c) ? 'walk' : 'fall');
      return;
    }
    c.x = x;
    c.y = y;
    this.hole(x + 2 * c.dir, y - TUNNEL_RADIUS, TUNNEL_RADIUS);
    this.scrape(c);
  }

  private dig(c: Grunion): void {
    if (c.t % WORK_TICKS) return;
    let soft = false;
    for (let dx = -6; dx <= 6; dx++) {
      if (this.at(c.x + dx, c.y) === LAND.crystal) {
        this.clink(c);
        return;
      }
      for (let dy = 0; dy < 3; dy++) if (this.at(c.x + dx, c.y + dy)) soft = true;
    }
    if (!soft) {
      this.become(c, 'fall');
      return;
    }
    this.slot(c.x - 7, c.y, 15, 1);
    c.y++;
    this.scrape(c);
  }

  private clink(c: Grunion): void {
    this.say('clink', c);
    this.become(c, 'walk');
  }

  /** The sound of digging, now and then. */
  private scrape(c: Grunion): void {
    if (c.t % 12 === 0) this.say('dig', c);
  }

  // ---------- Looking at the land ----------

  /** What a round hole here would touch. */
  private look(cx: number, cy: number, r: number): { soft: boolean; crystal: boolean } {
    const found = { soft: false, crystal: false };
    this.eachInCircle(cx, cy, r, (x, y) => {
      const cell = this.at(x, y);
      if (cell === LAND.crystal) found.crystal = true;
      else if (cell !== LAND.empty) found.soft = true;
    });
    return found;
  }

  private softAhead(c: Grunion): boolean {
    for (let d = 1; d <= 11; d++) {
      for (let h = 3; h <= TALL; h++) {
        const cell = this.at(c.x + d * c.dir, c.y - h);
        if (cell === LAND.soft || cell === LAND.plank) return true;
      }
    }
    return false;
  }

  private crystalAhead(c: Grunion): boolean {
    for (let d = 1; d <= 10; d++) {
      for (let h = 1; h <= TALL; h++) if (this.at(c.x + d * c.dir, c.y - h) === LAND.crystal) return true;
    }
    return false;
  }

  // ---------- Changing the land ----------

  /** Cells whose centre is within `r` of the point (cx + 0.5, cy). */
  private eachInCircle(cx: number, cy: number, r: number, visit: (x: number, y: number) => void): void {
    for (let y = cy - r; y < cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if ((x - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) visit(x, y);
      }
    }
  }

  private hole(cx: number, cy: number, r: number): void {
    this.eachInCircle(cx, cy, r, (x, y) => {
      this.clear(x, y);
    });
    this.edits.push({ kind: 'hole', x: cx + 0.5, y: cy, r });
  }

  private slot(x: number, y: number, w: number, h: number): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.clear(i, j);
    this.edits.push({ kind: 'slot', x, y, w, h });
  }

  private plank(x: number, y: number, n: number, w = PLANK_WIDTH): void {
    const h = PLANK_HEIGHT;
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        if (this.inside(i, j) && !this.at(i, j)) this.land[j * this.level.width + i] = LAND.plank;
      }
    }
    this.edits.push({ kind: 'plank', x, y, w, h, n });
  }

  private clear(x: number, y: number): void {
    if (this.inside(x, y) && this.at(x, y) !== LAND.crystal) this.land[y * this.level.width + x] = LAND.empty;
  }

  private inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.level.width && y < HEIGHT;
  }
}
