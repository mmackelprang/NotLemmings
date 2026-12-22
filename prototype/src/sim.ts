// The rules of the game. No drawing, no clock, no randomness: the same level and
// the same commands always play out the same way. Rewind and "Show me" rely on that.

export type Job = 'suckers' | 'balloon' | 'guard' | 'stairs' | 'tunnel' | 'slope' | 'dig' | 'sneeze';
export type State = 'walk' | 'fall' | 'climb' | 'guard' | 'stairs' | 'tunnel' | 'slope' | 'dig' | 'shrug' | 'home' | 'lost';
export type Lost = 'bump' | 'urchin' | 'crab' | 'sneeze';
export type Dir = 1 | -1;

/** A piece of terrain. Later pieces paint over earlier ones. */
export interface Shape {
  kind: 'rect' | 'oval' | 'poly';
  /** rect: x,y,w,h · oval: cx,cy,rx,ry · poly: x,y pairs */
  at: number[];
  /** Soft can be dug, crystal cannot, cut removes what is there. */
  of?: 'soft' | 'crystal' | 'cut';
}

/** One step of a level's worked solution: do `job` when a walker passes x. */
export interface PlanStep {
  job: Job | 'free';
  x?: number;
  dir?: Dir;
  /** Only walkers whose feet are between these heights. */
  y?: [number, number];
  /** Pick the stair-builder who has just run out of planks. */
  shrug?: boolean;
  times?: number;
  /** Ticks to wait after the previous step. */
  wait?: number;
}

export interface Level {
  name: string;
  world: number;
  tip: string;
  width: number;
  spawn: { x: number; y: number; dir: Dir };
  pool: { x: number; y: number };
  count: number;
  goal: number;
  /** Saves needed for three stars, when saving everyone is impossible. */
  best?: number;
  seconds: number;
  pace: number;
  jobs: Partial<Record<Job, number>>;
  shapes: Shape[];
  urchins?: [number, number, number, number][];
  crabs?: { x: number; y: number }[];
  plan: PlanStep[];
}

export interface Grunion {
  id: number;
  x: number;
  y: number;
  dir: Dir;
  state: State;
  /** Ticks in the current state. */
  t: number;
  fallen: number;
  suckers: boolean;
  balloon: boolean;
  /** Has a spoon ready and will tunnel the next soft wall. */
  eager: boolean;
  planks: number;
  /** Ticks until the sneeze, or 0. */
  sneeze: number;
  lost?: Lost;
}

export type Edit =
  | { kind: 'hole'; x: number; y: number; r: number }
  | { kind: 'slot'; x: number; y: number; w: number; h: number }
  | { kind: 'plank'; x: number; y: number; w: number; h: number; n: number };

export type Command =
  | { t: number; do: 'job'; id: number; job: Job | 'free' }
  | { t: number; do: 'pace'; value: number }
  | { t: number; do: 'wake' };

export type SimEvent = { kind: 'spawn' | 'home' | 'plank' | 'lastplanks' | 'tunnel' | 'clink' | 'job' | 'boom' | Lost; x: number; y: number };

export const HEIGHT = 320;
export const TICKS = 30;
export const TALL = 14;
export const SAFE_FALL = 90;
export const PLANKS = 12;
const STEP = 5;
const SNEEZE_TICKS = 75;
const CRAB_RESET = 90;

export function inShape(s: Shape, x: number, y: number): boolean {
  const a = s.at;
  if (s.kind === 'rect') return x >= a[0] && x < a[0] + a[2] && y >= a[1] && y < a[1] + a[3];
  if (s.kind === 'oval') return ((x - a[0]) / a[2]) ** 2 + ((y - a[1]) / a[3]) ** 2 <= 1;
  let inside = false;
  for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) {
    if (a[i + 1] > y !== a[j + 1] > y && x < ((a[j] - a[i]) * (y - a[i + 1])) / (a[j + 1] - a[i + 1]) + a[i]) inside = !inside;
  }
  return inside;
}

export class Sim {
  readonly level: Level;
  readonly relaxed: boolean;
  /** 0 empty, 1 soft, 2 crystal, 3 plank */
  readonly land: Uint8Array;
  readonly crowd: Grunion[] = [];
  readonly edits: Edit[] = [];
  readonly left: Record<Job, number>;
  readonly crabRest: number[];
  events: SimEvent[] = [];
  tick = 0;
  pace: number;
  spawned = 0;
  home = 0;
  gone = 0;
  waking = false;
  over = false;
  private nextSpawn = 45;

  constructor(level: Level, relaxed = false) {
    this.level = level;
    this.relaxed = relaxed;
    this.pace = level.pace;
    this.left = { suckers: 0, balloon: 0, guard: 0, stairs: 0, tunnel: 0, slope: 0, dig: 0, sneeze: 0, ...level.jobs };
    this.crabRest = (level.crabs ?? []).map(() => 0);
    const w = level.width;
    this.land = new Uint8Array(w * HEIGHT);
    for (const s of level.shapes) {
      const v = s.of === 'crystal' ? 2 : s.of === 'cut' ? 0 : 1;
      for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < w; x++) if (inShape(s, x + 0.5, y + 0.5)) this.land[y * w + x] = v;
    }
  }

  at(x: number, y: number): number {
    if (x < 0 || x >= this.level.width) return 2;
    if (y < 0 || y >= HEIGHT) return 0;
    return this.land[y * this.level.width + x];
  }

  get secondsLeft(): number {
    return Math.max(0, this.level.seconds - this.tick / TICKS);
  }

  get out(): number {
    return this.spawned - this.home - this.gone;
  }

  /** Can this one take this job right now? */
  can(c: Grunion, job: Job | 'free'): boolean {
    if (c.state === 'home' || c.state === 'lost') return false;
    if (job === 'free') return c.state === 'guard';
    if (this.left[job] <= 0) return false;
    if (job === 'suckers') return !c.suckers && c.state !== 'guard';
    if (job === 'balloon') return !c.balloon && c.state !== 'guard';
    if (job === 'sneeze') return c.sneeze === 0;
    if (c.state === 'fall' || c.state === 'climb' || c.state === 'guard') return false;
    if (job === 'tunnel') return !c.eager && c.state !== 'tunnel';
    return c.state !== job;
  }

  run(cmd: Command): void {
    if (cmd.do === 'pace') {
      this.pace = Math.max(this.level.pace, Math.min(99, cmd.value));
      this.nextSpawn = Math.min(this.nextSpawn, this.tick + this.gap());
    } else if (cmd.do === 'wake') {
      this.waking = true;
      let n = 0;
      for (const c of this.crowd) if (c.state !== 'home' && c.state !== 'lost' && !c.sneeze) c.sneeze = 30 + 4 * n++;
    } else {
      const c = this.crowd[cmd.id];
      if (!c || !this.can(c, cmd.job)) return;
      this.say('job', c);
      if (cmd.job === 'free') return this.become(c, 'walk');
      this.left[cmd.job]--;
      if (cmd.job === 'suckers') c.suckers = true;
      else if (cmd.job === 'balloon') c.balloon = true;
      else if (cmd.job === 'sneeze') c.sneeze = SNEEZE_TICKS;
      else if (cmd.job === 'tunnel') {
        c.eager = true;
        this.become(c, 'walk');
      } else {
        c.eager = false;
        c.planks = PLANKS;
        this.become(c, cmd.job);
      }
    }
  }

  step(): void {
    if (this.over) return;
    this.tick++;
    const L = this.level;
    if (!this.waking && this.spawned < L.count && this.tick >= this.nextSpawn) {
      const c: Grunion = {
        id: this.spawned++, x: L.spawn.x, y: L.spawn.y, dir: L.spawn.dir, state: 'fall', t: 0, fallen: 0,
        suckers: false, balloon: false, eager: false, planks: 0, sneeze: 0,
      };
      this.crowd.push(c);
      this.nextSpawn = this.tick + this.gap();
      this.say('spawn', c);
    }
    for (let i = 0; i < this.crabRest.length; i++) if (this.crabRest[i] > 0) this.crabRest[i]--;
    for (const c of this.crowd) if (c.state !== 'home' && c.state !== 'lost') this.live(c);
    else c.t++;
    const allOut = this.waking || this.spawned === L.count;
    if ((allOut && this.out === 0) || (!this.relaxed && this.secondsLeft <= 0)) this.over = true;
  }

  private gap(): number {
    return Math.round(8 + (99 - this.pace) * 0.85);
  }

  private say(kind: SimEvent['kind'], c: { x: number; y: number }): void {
    this.events.push({ kind, x: c.x, y: c.y });
  }

  private become(c: Grunion, s: State): void {
    c.state = s;
    c.t = 0;
    if (s === 'fall') c.fallen = 0;
  }

  private lose(c: Grunion, why: Lost): void {
    c.lost = why;
    this.become(c, 'lost');
    this.gone++;
    this.say(why, c);
  }

  private live(c: Grunion): void {
    c.t++;
    if (c.sneeze > 0 && --c.sneeze === 0) {
      this.hole(c.x, c.y - 6, 20);
      this.say('boom', c);
      return this.lose(c, 'sneeze');
    }
    this.act(c);
    if (c.state === 'lost') return;
    if (c.y >= HEIGHT) return this.lose(c, 'urchin');
    for (const [x, y, w, h] of this.level.urchins ?? []) if (c.x >= x && c.x < x + w && c.y > y + 4 && c.y <= y + h) return this.lose(c, 'urchin');
    if (c.state === 'guard') return;
    const b = this.level.pool;
    if (Math.abs(c.x - b.x) <= 4 && Math.abs(c.y - b.y) <= 6) {
      this.become(c, 'home');
      this.home++;
      return this.say('home', c);
    }
    (this.level.crabs ?? []).forEach((k, i) => {
      if (this.crabRest[i] === 0 && c.state !== 'lost' && Math.abs(c.x - k.x) <= 5 && Math.abs(c.y - k.y) <= 8) {
        this.crabRest[i] = CRAB_RESET;
        this.lose(c, 'crab');
      }
    });
  }

  private act(c: Grunion): void {
    switch (c.state) {
      case 'walk': return this.walk(c);
      case 'fall': return this.fall(c);
      case 'climb': return this.climb(c);
      case 'guard': return this.guard(c);
      case 'stairs': return this.stairs(c);
      case 'tunnel': return this.tunnel(c);
      case 'slope': return this.slope(c);
      case 'dig': return this.dig(c);
      case 'shrug': return this.shrug(c);
      case 'home':
      case 'lost': return;
    }
  }

  private walk(c: Grunion): void {
    for (const g of this.crowd) {
      if (g.state === 'guard' && Math.abs(g.x - c.x) <= 10 && Math.abs(g.y - c.y) <= 14 && (g.x - c.x) * c.dir > 0) {
        c.dir = -c.dir as Dir;
        return;
      }
    }
    const nx = c.x + c.dir;
    let up = 0;
    while (up <= STEP && this.at(nx, c.y - 1 - up)) up++;
    if (up > STEP) {
      if (c.eager && this.softAhead(c) && !this.crystalAhead(c)) {
        c.eager = false;
        this.become(c, 'tunnel');
      } else if (c.suckers && nx >= 0 && nx < this.level.width) this.become(c, 'climb');
      else c.dir = -c.dir as Dir;
      return;
    }
    c.x = nx;
    if (up) c.y -= up;
    else {
      let down = 0;
      while (down < STEP && !this.at(c.x, c.y + down)) down++;
      if (this.at(c.x, c.y + down)) c.y += down;
      else this.become(c, 'fall');
    }
  }

  private fall(c: Grunion): void {
    const speed = c.balloon && c.fallen > 12 ? 1 : 3;
    for (let i = 0; i < speed; i++) {
      if (this.at(c.x, c.y)) {
        if (c.fallen > SAFE_FALL && !c.balloon) this.lose(c, 'bump');
        else this.become(c, 'walk');
        return;
      }
      c.y++;
      c.fallen++;
    }
  }

  private climb(c: Grunion): void {
    if (c.t % 2) return;
    if (this.at(c.x, c.y - TALL)) {
      c.dir = -c.dir as Dir;
      return this.become(c, 'fall');
    }
    if (!this.at(c.x + c.dir, c.y - 1)) {
      c.x += c.dir;
      return this.become(c, 'walk');
    }
    c.y--;
  }

  private guard(c: Grunion): void {
    if (!this.at(c.x, c.y)) this.become(c, 'fall');
  }

  private shrug(c: Grunion): void {
    if (!this.at(c.x, c.y)) this.become(c, 'fall');
    else if (c.t > 40) this.become(c, 'walk');
  }

  private stairs(c: Grunion): void {
    if (!this.at(c.x, c.y)) return this.become(c, 'fall');
    if (c.t % 14) return;
    const ahead = c.x + 4 * c.dir;
    for (let h = 3; h <= TALL + 1; h++) {
      if (this.at(ahead, c.y - h)) {
        if (h > 8) c.dir = -c.dir as Dir;
        return this.become(c, 'walk');
      }
    }
    const x = c.dir > 0 ? c.x - 1 : c.x - 6;
    for (let by = c.y - 2; by < c.y; by++) for (let bx = x; bx < x + 8; bx++) if (!this.at(bx, by)) this.land[by * this.level.width + bx] = 3;
    this.edits.push({ kind: 'plank', x, y: c.y - 2, w: 8, h: 2, n: c.planks });
    c.y -= 2;
    c.x = ahead;
    c.planks--;
    this.say(c.planks < 3 ? 'lastplanks' : 'plank', c);
    if (c.planks === 0) this.become(c, 'shrug');
  }

  private tunnel(c: Grunion): void {
    if (!this.at(c.x, c.y)) return this.become(c, 'fall');
    if (c.t % 2) return;
    if (this.crystalAhead(c)) {
      this.say('clink', c);
      return this.become(c, 'walk');
    }
    if (!this.softAhead(c)) return this.become(c, 'walk');
    c.x += c.dir;
    this.hole(c.x + 2 * c.dir, c.y - 8, 8);
    if (c.t % 12 === 0) this.say('tunnel', c);
  }

  private slope(c: Grunion): void {
    if (c.t % 2) return;
    const x = c.x + c.dir;
    const y = c.y + (c.t % 4 === 0 ? 1 : 0);
    const found = this.look(x + 2 * c.dir, y - 8, 8);
    if (found & 2) {
      this.say('clink', c);
      return this.become(c, 'walk');
    }
    if (!(found & 1) && c.t > 8) return this.become(c, this.at(c.x, c.y) ? 'walk' : 'fall');
    c.x = x;
    c.y = y;
    this.hole(x + 2 * c.dir, y - 8, 8);
    if (c.t % 12 === 0) this.say('tunnel', c);
  }

  private dig(c: Grunion): void {
    if (c.t % 2) return;
    let soft = false;
    for (let dx = -6; dx <= 6; dx++) {
      if (this.at(c.x + dx, c.y) === 2) {
        this.say('clink', c);
        return this.become(c, 'walk');
      }
      for (let dy = 0; dy < 3; dy++) if (this.at(c.x + dx, c.y + dy)) soft = true;
    }
    if (!soft) return this.become(c, 'fall');
    this.slot(c.x - 7, c.y, 15, 1);
    c.y++;
    if (c.t % 12 === 0) this.say('tunnel', c);
  }

  /** Bit 1: something soft inside the circle. Bit 2: something crystal. */
  private look(cx: number, cy: number, r: number): number {
    let found = 0;
    for (let y = cy - r; y < cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
      if ((x - cx) ** 2 + (y + 0.5 - cy) ** 2 > r * r) continue;
      const v = this.at(x, y);
      if (v) found |= v === 2 ? 2 : 1;
    }
    return found;
  }

  private softAhead(c: Grunion): boolean {
    for (let d = 1; d <= 11; d++) for (let h = 3; h <= TALL; h++) if (this.at(c.x + d * c.dir, c.y - h) % 2) return true;
    return false;
  }

  private crystalAhead(c: Grunion): boolean {
    for (let d = 1; d <= 10; d++) for (let h = 1; h <= TALL; h++) if (this.at(c.x + d * c.dir, c.y - h) === 2) return true;
    return false;
  }

  private hole(cx: number, cy: number, r: number): void {
    for (let y = cy - r; y < cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
      if ((x - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) this.clear(x, y);
    }
    this.edits.push({ kind: 'hole', x: cx + 0.5, y: cy, r });
  }

  private slot(x: number, y: number, w: number, h: number): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.clear(i, j);
    this.edits.push({ kind: 'slot', x, y, w, h });
  }

  private clear(x: number, y: number): void {
    if (x < 0 || y < 0 || x >= this.level.width || y >= HEIGHT) return;
    const i = y * this.level.width + x;
    if (this.land[i] !== 2) this.land[i] = 0;
  }
}

/** Plays a level's worked solution, one command at a time. */
export class Planner {
  private i = 0;
  private done = 0;
  private last = 0;

  next(sim: Sim): Command | undefined {
    const s = sim.level.plan[this.i];
    if (!s || sim.tick - this.last < (s.wait ?? 0)) return undefined;
    const c = sim.crowd.find((c) => {
      if (!sim.can(c, s.job)) return false;
      if (s.job === 'free') return true;
      if (s.shrug) return c.state === 'shrug' && c.t > 6;
      return c.state === 'walk' && c.x === s.x && (!s.dir || c.dir === s.dir) && (!s.y || (c.y >= s.y[0] && c.y <= s.y[1]));
    });
    if (!c) return undefined;
    this.last = sim.tick;
    if (++this.done >= (s.times ?? 1)) {
      this.i++;
      this.done = 0;
    }
    return { t: sim.tick, do: 'job', id: c.id, job: s.job };
  }

  get finished(): boolean {
    return this.done === 0 && this.i > 0;
  }
  get stepIndex(): number {
    return this.i;
  }
}

export function stars(sim: Sim): number {
  const { goal, count } = sim.level;
  const best = sim.level.best ?? count;
  if (sim.home < goal) return 0;
  if (sim.home >= best) return 3;
  return sim.home >= Math.ceil((goal + best) / 2) ? 2 : 1;
}
