import {
  BALLOON_OPENS,
  HEIGHT,
  LAND,
  TICKS,
  TOSS_HIGH,
  paintLand,
  type Grunion,
  type Level,
  type SimEvent,
  type SimState,
} from '../sim/index.ts';
import type { Theme } from '../themes/theme.ts';
import { Camera } from './camera.ts';
import { figure, type Ctx } from './characters.ts';
import { LandPicture } from './land.ts';
import { Backdrop, type Look, type Scene } from './scenery.ts';
import { Sparks } from './sparks.ts';

/** Sharper than this costs frame rate and is hard to see (ARCHITECTURE section 5). */
const MOST_PIXELS = 2;
/** How long a bubble takes to drift away, in ticks. */
const BUBBLE = 80;

/** How far a walker has gone since the last tick. Everyone else moves in ways that do not show. */
function ahead(c: Grunion, part: number): number {
  return c.state === 'walk' ? c.dir * part : 0;
}

/** Draws one level: sky, sea, land, props and the crowd. It never changes the simulation. */
export class View {
  readonly camera: Camera;
  readonly land: LandPicture;
  private readonly canvas: HTMLCanvasElement;
  private readonly g: Ctx;
  private readonly level: Level;
  private readonly theme: Theme;
  private readonly look: Look;
  private readonly scene: Scene;
  private readonly sparks: Sparks;
  /** The player asked for less motion. */
  private readonly still: boolean;
  private pixels = 1;
  private backdrop: Backdrop | undefined;
  /** How far the entrance is open, from 0 to 1. */
  private open = 0;
  /** Runs on while the game is paused, to keep the sea and the props moving. */
  private clock = 0;
  /** Ticks since the level ended. The last bubble still has to drift away. */
  private ended = 0;
  private resized = false;

  constructor(canvas: HTMLCanvasElement, level: Level, theme: Theme, scene: Scene, still = false) {
    const g = canvas.getContext('2d');
    if (!g) throw new Error('This browser cannot draw on a canvas');
    this.canvas = canvas;
    this.g = g;
    this.level = level;
    this.theme = theme;
    this.still = still;
    this.look = theme.looks[level.world];
    this.scene = scene;
    this.land = new LandPicture(level, this.look, theme.planks);
    this.sparks = new Sparks(this.look.rim, theme);
    this.camera = new Camera(level.width);
    this.fit();
    this.showStart();
  }

  /** Moves the view to where the Grunions arrive. */
  showStart(): void {
    const { x, dir } = this.level.spawn;
    this.camera.lookAt(x + dir * 90);
  }

  /** Call when the canvas may have changed size on the page. It is refitted with the next drawing, so it never blinks. */
  resize(): void {
    this.resized = true;
  }

  /** Call when done with this view. */
  dispose(): void {
    this.land.dispose();
    this.backdrop?.dispose();
  }

  private fit(): void {
    this.resized = false;
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (w === 0 || h === 0) return;
    this.pixels = Math.min(MOST_PIXELS, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(w * this.pixels);
    this.canvas.height = Math.round(h * this.pixels);
    this.camera.resize(w, h);
    this.backdrop?.dispose();
    const roam = Math.max(0, this.level.width - this.camera.seen) * this.camera.scale;
    this.backdrop = new Backdrop(this.look, w, h, this.pixels, roam, this.scene, (from, to) =>
      // Land that scrolls away cannot hide it for long.
      roam > 0 ? h : this.solidFrom(from, to),
    );
  }

  /** How far down the page the land is solid all the way to the bottom, at its lowest between two places. */
  private solidFrom(from: number, to: number): number {
    const { camera, level } = this;
    const land = paintLand(level);
    let lowest = 0;
    for (let px = from; px <= to; px += 8) {
      const x = Math.floor(camera.left + px / camera.scale);
      if (x < 0 || x >= level.width) continue;
      let y = HEIGHT;
      while (y > 0 && land[(y - 1) * level.width + x] !== LAND.empty) y--;
      lowest = Math.max(lowest, y);
    }
    return camera.top + lowest * camera.scale;
  }

  react(events: readonly SimEvent[]): void {
    if (!this.still) this.sparks.react(events);
  }

  /** Forgets anything still flying about. Call after an undo. */
  settle(): void {
    this.sparks.clear();
  }

  /**
   * `seconds` since the last frame. `part` of the next tick has gone by, so walkers are drawn that
   * much further on, or they would stutter. `target` gets a ring around it.
   */
  draw(sim: SimState, seconds: number, part: number, target?: Grunion): void {
    if (this.resized) this.fit();
    const { g, camera, level, theme } = this;
    const { scale } = camera;
    const ticks = seconds * TICKS;
    this.clock += ticks;
    this.ended = sim.over ? this.ended + ticks : 0;
    const t = this.still ? 0 : this.clock;

    g.setTransform(this.pixels, 0, 0, this.pixels, 0, 0);
    const late = sim.relaxed ? 0.25 : 1 - sim.secondsLeft / level.seconds;
    this.backdrop?.draw(g, late, Math.max(0, camera.left) * scale, t);

    g.translate(-camera.left * scale, camera.top);
    g.scale(scale, scale);
    for (const [x, y, uw, uh] of level.urchins ?? []) {
      for (let i = 0; i < uw / 14; i++) {
        theme.spike(g, x + 7 + i * 14, y + uh * 0.42 + (i % 2) * 6, 7.5 + (i % 3), t);
      }
    }
    this.at(level.pool.x, level.pool.y, () => {
      theme.home(g, t);
    });
    this.land.draw(g, sim);
    this.vents(sim, t);
    level.crabs?.forEach((c, i) => {
      this.at(c.x, c.y, () => {
        theme.grabber(g, t, sim.crabRest[i] > 40);
      });
    });
    // Open from the start until the last one is clear of it, or the player gives up.
    const last = sim.crowd.at(-1);
    const more = sim.spawned < level.count || (last?.state === 'fall' && last.y < level.spawn.y + 25);
    const wanted = sim.tick > 0 && !sim.waking && !sim.over && more ? 1 : 0;
    this.open = this.still ? wanted : this.open + (wanted - this.open) * Math.min(1, ticks / 7);
    this.at(level.spawn.x, level.spawn.y - 8, () => {
      g.scale(level.spawn.dir, 1);
      theme.entrance(g, t, this.open);
    });
    for (const c of sim.crowd) this.crowdMember(c, sim.over ? 0 : part);
    this.cliffs();
    this.sparks.draw(g, ticks);
    if (target) this.ring(target, part, t);
    this.sign(t);
  }

  /** Only where its land is still there. It reaches as high as nothing is in the way. */
  private vents(sim: SimState, t: number): void {
    const { width, vents = [] } = this.level;
    for (const { x, y } of vents) {
      if (sim.land[y * width + x] === LAND.empty) continue;
      let high = 0;
      while (high < TOSS_HIGH && sim.land[(y - high - 1) * width + x] === LAND.empty) high++;
      this.at(x + 0.5, y, () => {
        this.theme.vent(this.g, t, high);
      });
    }
  }

  private at(x: number, y: number, draw: () => void): void {
    this.g.save();
    this.g.translate(x, y);
    draw();
    this.g.restore();
  }

  private crowdMember(c: Grunion, part: number): void {
    const age = c.t + this.ended;
    if (c.state === 'home' || (c.state === 'lost' && age > BUBBLE)) return;
    this.at(c.x + 0.5 + ahead(c, part), c.y, () => {
      if (c.state === 'lost') this.bubble(c, age);
      const { animal } = this.theme;
      figure(this.g, animal, {
        state: c.state,
        // Out of step with each other, so a crowd does not march.
        t: c.t + part + c.id * 9,
        fin: animal.colors[c.id % animal.colors.length],
        dir: c.dir,
        suckers: c.suckers,
        eager: c.eager,
        balloon: c.balloon,
        floating: c.balloon && c.state === 'fall' && c.fallen >= BALLOON_OPENS,
        sneeze: c.sneeze,
      });
    });
  }

  /** On a wide screen, rock frames the level, so it is plain why the crowd turns round at the ends. */
  private cliffs(): void {
    const { g, camera, level } = this;
    const spare = -camera.left;
    if (spare <= 0) return;
    const top = -camera.top / camera.scale;
    for (const [edge, out] of [
      [0, -1],
      [level.width, 1],
    ]) {
      this.look.hills.forEach(([crest, foot], k) => {
        const rock = g.createLinearGradient(0, 60, 0, HEIGHT);
        // The nearest is dark and plain, so it is not taken for land.
        rock.addColorStop(0, k === 2 ? foot : crest);
        rock.addColorStop(1, foot);
        g.fillStyle = rock;
        g.beginPath();
        g.moveTo(edge + out * (spare + 2), HEIGHT);
        // The nearest rock stands right on the edge. The ones behind lean in a little further up.
        for (let y = HEIGHT; y >= top - 10; y -= 10) {
          const rough = Math.sin(y * 0.043 + k * 2 + edge) * 5 + Math.sin(y * 0.11 + k) * 2.5;
          g.lineTo(edge + out * Math.max(0, 7 + rough - (2 - k) * 3), y);
        }
        g.lineTo(edge + out * (spare + 2), top - 10);
        g.fill();
      });
    }
  }

  /** Lost, gently: up and away. */
  private bubble(c: Grunion, age: number): void {
    const { g } = this;
    // Someone who fell out of the world starts from just inside it.
    const lift = c.y >= HEIGHT ? c.y - HEIGHT + 12 : 0;
    g.translate(this.still ? 0 : Math.sin(age * 0.12) * 4, -age * 1.1 - lift);
    g.globalAlpha = 1 - Math.max(0, age - 45) / 36;
    g.fillStyle = '#d9f3ff40';
    g.strokeStyle = '#ffffffcc';
    g.lineWidth = 0.8;
    g.beginPath();
    g.arc(0, -8, 12.5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  private ring(c: Grunion, part: number, t: number): void {
    const { g } = this;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 1.6;
    g.setLineDash([5, 3]);
    g.lineDashOffset = -t * 0.4;
    g.beginPath();
    g.arc(c.x + 0.5 + ahead(c, part), c.y - 7.5, 13, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
  }

  /** When the pool is off screen, a little sign points the way. */
  private sign(t: number): void {
    const { g, camera } = this;
    const x = this.level.pool.x - camera.left;
    if (x >= 0 && x <= camera.seen) return;
    const side = x < 0 ? -1 : 1;
    this.at(camera.left + (side < 0 ? 20 : camera.seen - 20), 150, () => {
      g.fillStyle = '#fff1df';
      g.beginPath();
      g.roundRect(-15, -13, 30, 26, 8);
      g.fill();
      g.beginPath();
      g.moveTo(15 * side, -6);
      g.lineTo(19 * side, 0);
      g.lineTo(15 * side, 6);
      g.fill();
      g.scale(0.5, 0.5);
      g.translate(0, 18);
      g.beginPath();
      g.rect(-27, -38, 54, 42);
      g.clip();
      this.theme.home(g, t);
    });
  }
}
