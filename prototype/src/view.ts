// Draws a level: sky, sea, land that can be carved, props and the crowd.
import { FINS, crab, grunion, gull, pool, urchin, type Ctx } from './art.ts';
import { HEIGHT, type Edit, type Level, type Shape, type Sim, type SimEvent, type Grunion } from './sim.ts';

const S = 3; // canvas pixels per game unit for the land
interface Look { sky: [string, string]; far: string; mid: string; near: string; rim: string; paint: (g: Ctx, w: number) => void }

const LOOKS: Look[] = [
  { sky: ['#0b2545', '#2a7f95'], far: '#1a5a73', mid: '#17506a', near: '#123f58', rim: '#ffeec4', paint: sand },
  { sky: ['#0a1f4d', '#6a5fc0'], far: '#30408c', mid: '#29357a', near: '#212a66', rim: '#ffc9bd', paint: coral },
  { sky: ['#14213d', '#d9777f'], far: '#4e3f6b', mid: '#43355f', near: '#372b52', rim: '#fff3cf', paint: castle },
];

const noise = (i: number): number => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); };

/** The sea at night, with the moon's path across it. */
export function sea(g: Ctx, w: number, top: number, bottom: number, moonX: number, t: number): void {
  const deep = g.createLinearGradient(0, top, 0, bottom);
  deep.addColorStop(0, '#2f9fb0'); deep.addColorStop(1, '#0f4666');
  g.fillStyle = deep;
  g.fillRect(0, top, w, bottom - top);
  g.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const y = top + 5 + noise(i) ** 1.5 * (bottom - top), near = (y - top) / (bottom - top);
    const onPath = i % 2 === 0;
    const x = (onPath ? moonX + (noise(i + 60) - 0.5) * (30 + near * 170) : noise(i + 30) * w) + Math.sin(t * 0.03 + i) * 7;
    const len = 6 + near * 24;
    g.strokeStyle = onPath ? '#fff3c4a0' : '#a8ecf04d';
    g.lineWidth = 1.2 + near * 1.8;
    g.beginPath(); g.moveTo(x - len, y); g.quadraticCurveTo(x, y - 2.5, x + len, y); g.stroke();
  }
}

export function sand(g: Ctx, w: number): void {
  g.fillStyle = '#e8b973';
  g.fillRect(0, 0, w, HEIGHT);
  ['#f0c988', '#dda55f', '#ebc07c', '#d2965a', '#e2ae6c'].forEach((color, i) => {
    g.fillStyle = color;
    g.beginPath(); g.moveTo(0, HEIGHT);
    for (let x = 0; x <= w + 10; x += 10) g.lineTo(x, 34 + i * 56 + Math.sin(x * 0.021 + i * 2) * 9 + Math.sin(x * 0.05 + i) * 3);
    g.lineTo(w + 10, HEIGHT); g.fill();
  });
  for (let i = 0; i < w * 0.8; i++) {
    g.fillStyle = i % 3 ? '#b8763d66' : '#fff0ca88';
    g.beginPath(); g.arc(noise(i) * w, noise(i + 900) * HEIGHT, 0.6 + noise(i + 7) * 0.9, 0, 7); g.fill();
  }
  // Buried treasure: shells, starfish and pebbles
  for (let i = 0; i < w / 17; i++) {
    const x = noise(i + 300) * w, y = 12 + noise(i + 500) * (HEIGHT - 20), r = 4 + noise(i + 2) * 3;
    g.save(); g.translate(x, y); g.rotate(noise(i + 9) * 6);
    if (i % 3 === 0) {
      g.fillStyle = '#fff1e4'; g.beginPath(); g.moveTo(0, r); g.arc(0, 0, r, 0.35, Math.PI - 0.35, true); g.fill();
      g.strokeStyle = '#d98f86'; g.lineWidth = 0.7;
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(0, r * 0.9); g.lineTo(k * r * 0.4, -r * 0.8); g.stroke(); }
    } else if (i % 3 === 1) {
      g.fillStyle = '#ff7f5c'; g.beginPath();
      for (let k = 0; k < 10; k++) g.lineTo(Math.cos(k * Math.PI / 5) * (k % 2 ? r * 0.45 : r * 1.15), Math.sin(k * Math.PI / 5) * (k % 2 ? r * 0.45 : r * 1.15));
      g.fill();
    } else { g.fillStyle = '#9a8478'; g.beginPath(); g.ellipse(0, 0, r, r * 0.65, 0, 0, 7); g.fill(); g.fillStyle = '#c4b2a4'; g.beginPath(); g.ellipse(-1, -1, r * 0.5, r * 0.25, 0, 0, 7); g.fill(); }
    g.restore();
  }
}

function coral(g: Ctx, w: number): void {
  g.fillStyle = '#d95d6a';
  g.fillRect(0, 0, w, HEIGHT);
  for (let i = 0; i < w * 0.3; i++) {
    const x = noise(i) * w, y = noise(i + 900) * HEIGHT, r = 9 + noise(i + 77) * 16;
    g.fillStyle = ['#e8707499', '#c94c6699', '#f0888099', '#b8456a99'][i % 4];
    g.beginPath(); g.ellipse(x, y, r * 1.3, r, noise(i + 5) * 3, 0, 7); g.fill();
  }
  g.lineCap = 'round';
  for (let i = 0; i < w / 15; i++) {
    const x = noise(i + 40) * w, y = 26 + noise(i + 640) * (HEIGHT - 26), k = i % 3;
    if (k === 0) {
      g.strokeStyle = '#ffb59a'; g.lineWidth = 2.6;
      g.beginPath();
      for (const a of [-0.7, -0.1, 0.55]) { g.moveTo(x, y); g.quadraticCurveTo(x + a * 6, y - 8, x + a * 17, y - 15); }
      g.stroke();
    } else if (k === 1) {
      for (let j = 0; j < 5; j++) { g.fillStyle = '#7a2d5a'; g.beginPath(); g.arc(x + noise(i * 5 + j) * 20, y - noise(i * 7 + j) * 14, 1.4 + noise(j + i) * 2, 0, 7); g.fill(); }
    } else {
      g.strokeStyle = '#ffd6a0b0'; g.lineWidth = 1.4;
      for (const r of [3, 6, 9]) { g.beginPath(); g.arc(x, y, r, 0.4, 5); g.stroke(); }
    }
  }
}

function castle(g: Ctx, w: number): void {
  const colors = ['#efc27a', '#e6b468', '#f5cf8e', '#dca75c'];
  const bw = 40, bh = 20;
  for (let y = 0, r = 0; y < HEIGHT; y += bh, r++) for (let x = -(r % 2) * 20, c = 0; x < w; x += bw, c++) {
    const k = Math.floor(noise(r * 17 + c * 5) * 60);
    g.fillStyle = colors[k % 4];
    g.fillRect(x, y, bw, bh);
    g.fillStyle = '#8a532c40'; g.fillRect(x, y + bh - 2, bw, 2); g.fillRect(x + bw - 2, y, 2, bh);
    g.fillStyle = '#fff6da70'; g.fillRect(x, y, bw - 2, 1.6);
    if (k % 7 === 0) { g.fillStyle = '#7b4a68'; g.beginPath(); g.moveTo(x + 14, y + 16); g.lineTo(x + 14, y + 9); g.arc(x + 19, y + 9, 5, Math.PI, 0); g.lineTo(x + 24, y + 16); g.fill(); }
    if (k % 7 === 3) { g.fillStyle = '#ff7f7a'; g.beginPath(); g.arc(x + 19, y + 13, 6, Math.PI, 0); g.fill(); g.strokeStyle = '#ffd8cc'; g.lineWidth = 1; g.beginPath(); for (const d of [-3, 0, 3]) { g.moveTo(x + 19, y + 13); g.lineTo(x + 19 + d, y + 8); } g.stroke(); }
    if (k % 7 === 5) { g.fillStyle = '#3fb8af'; for (const d of [9, 19, 29]) { g.beginPath(); g.arc(x + d, y + 9.5, 2.4, 0, 7); g.fill(); } }
  }
}

function seaGlass(g: Ctx, w: number): void {
  g.fillStyle = '#3fcf9f';
  g.fillRect(0, 0, w, HEIGHT);
  for (let x = -10, i = 0; x < w; x += 9, i++) {
    g.fillStyle = ['#8ff2cb', '#27b08a', '#d2ffec', '#1c9478'][i % 4];
    for (let y = 0; y < HEIGHT; y += 16) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 9, y + 8); g.lineTo(x, y + 16); g.lineTo(x - 5, y + 8); g.fill(); }
  }
}

function trace(g: Ctx, s: Shape): void {
  const a = s.at;
  g.beginPath();
  if (s.kind === 'rect') g.rect(a[0], a[1], a[2], a[3]);
  else if (s.kind === 'oval') g.ellipse(a[0], a[1], a[2], a[3], 0, 0, Math.PI * 2);
  else for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]);
  g.fill();
}

function sheet(w: number): Ctx {
  const c = document.createElement('canvas');
  c.width = w * S;
  c.height = HEIGHT * S;
  const g = c.getContext('2d')!;
  g.scale(S, S);
  return g;
}

function copy(to: Ctx, from: Ctx): void {
  to.save();
  to.setTransform(1, 0, 0, 1, 0, 0);
  to.globalCompositeOperation = 'copy';
  to.drawImage(from.canvas, 0, 0);
  to.restore();
}

interface Bit { x: number; y: number; vx: number; vy: number; life: number; color: string; r: number; float?: boolean }

export class View {
  readonly level: Level;
  readonly look: Look;
  scale = 1;
  camera = 0;
  private base: Ctx;
  private baseRim: Ctx;
  private soft: Ctx;
  private rim: Ctx;
  private hard: Ctx;
  private edits: Edit[] | null = null;
  private applied = 0;
  private bits: Bit[] = [];

  constructor(level: Level) {
    this.level = level;
    this.look = LOOKS[level.world];
    const w = level.width;
    [this.base, this.baseRim, this.soft, this.rim, this.hard] = [sheet(w), sheet(w), sheet(w), sheet(w), sheet(w)];
    for (const s of level.shapes) {
      const mine = s.of === 'crystal' ? this.hard : this.base;
      for (const g of [this.base, this.hard]) {
        g.globalCompositeOperation = s.of !== 'cut' && g === mine ? 'source-over' : 'destination-out';
        trace(g, s);
      }
    }
    copy(this.baseRim, this.base);
    this.baseRim.globalCompositeOperation = 'source-in';
    this.baseRim.fillStyle = this.look.rim;
    this.baseRim.fillRect(0, 0, w, HEIGHT);
    this.base.globalCompositeOperation = 'source-atop';
    this.look.paint(this.base, w);
    const shade = this.base.createLinearGradient(0, 60, 0, HEIGHT);
    shade.addColorStop(0, '#1a0f3a00');
    shade.addColorStop(1, '#1a0f3a50');
    this.base.fillStyle = shade;
    this.base.fillRect(0, 0, w, HEIGHT);
    this.hard.globalCompositeOperation = 'source-atop';
    seaGlass(this.hard, w);
  }

  private sync(sim: Sim): void {
    if (this.edits !== sim.edits) {
      copy(this.soft, this.base);
      copy(this.rim, this.baseRim);
      this.edits = sim.edits;
      this.applied = 0;
    }
    for (; this.applied < sim.edits.length; this.applied++) {
      const e = sim.edits[this.applied];
      for (const g of [this.soft, this.rim]) {
        if (e.kind === 'plank') {
          g.globalCompositeOperation = 'source-over';
          g.fillStyle = g === this.rim ? '#ffe2b0' : ['#c98a4b', '#b5763a', '#d79c5f'][e.n % 3];
          g.fillRect(e.x, e.y, e.w, e.h);
          continue;
        }
        g.globalCompositeOperation = 'destination-out';
        g.fillStyle = '#000';
        g.beginPath();
        if (e.kind === 'hole') g.arc(e.x, e.y, e.r, 0, 7);
        else g.rect(e.x, e.y - 0.2, e.w, e.h + 0.4);
        g.fill();
      }
    }
  }

  /** Turn what just happened into flying crumbs, sparkles and bubbles. */
  react(events: SimEvent[]): void {
    const burst = (e: SimEvent, n: number, colors: string[], v: number): void => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = v * (0.4 + Math.random());
        this.bits.push({ x: e.x, y: e.y - 7, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * 0.6, life: 26 + Math.random() * 18, color: colors[i % colors.length], r: 0.8 + Math.random() * 1.6 });
      }
    };
    for (const e of events) {
      if (e.kind === 'tunnel') burst(e, 5, [this.look.rim, '#f2a65a'], 1.1);
      if (e.kind === 'boom') burst(e, 46, ['#d9f3ff', '#ffffff', '#8fd0ff', this.look.rim], 3);
      if (e.kind === 'home') burst(e, 12, ['#8ff7e8', '#fff', '#5ff0df'], 1.5);
      if (e.kind === 'urchin') burst(e, 14, ['#c08bff', '#fff'], 1.8);
      if (e.kind === 'clink') burst(e, 6, ['#c9fbff', '#fff'], 1.3);
      if (e.kind === 'job') burst(e, 7, ['#fff', '#ffe28a'], 1);
    }
    if (this.bits.length > 400) this.bits.splice(0, this.bits.length - 400);
  }

  resize(w: number, h: number): void {
    const fit = Math.min(w / this.level.width, h / HEIGHT);
    // On small screens zoom in and let the player drag, so nobody is too small to tap.
    this.scale = Math.max(fit, Math.min(h / HEIGHT, 1.15));
    this.pan(0, w);
  }

  lookAt(x: number, w: number): void {
    this.pan(x - w / this.scale / 2 - this.camera, w);
  }

  pan(dx: number, w: number): void {
    const seen = w / this.scale;
    const spare = this.level.width - seen;
    this.camera = spare <= 0 ? spare / 2 : Math.max(0, Math.min(spare, this.camera + dx));
  }

  top(h: number): number {
    return h - HEIGHT * this.scale;
  }

  draw(g: Ctx, w: number, h: number, dpr: number, sim: Sim, clockTick: number, target: Grunion | undefined, still: boolean): void {
    this.sync(sim);
    const look = this.look;
    const late = Math.min(1, sim.relaxed ? 0.25 : 1 - sim.secondsLeft / this.level.seconds);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, look.sky[0]);
    sky.addColorStop(1, look.sky[1]);
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    // Morning comes as the time runs out.
    if (late > 0.5) {
      g.globalAlpha = (late - 0.5) * 1.3;
      const dawn = g.createLinearGradient(0, 0, 0, h);
      dawn.addColorStop(0, '#6a7fd0'); dawn.addColorStop(1, '#ffc08a');
      g.fillStyle = dawn;
      g.fillRect(0, 0, w, h);
      g.globalAlpha = 1;
    }
    g.fillStyle = '#fff6d8';
    for (let i = 0; i < 70; i++) {
      g.globalAlpha = (0.35 + 0.5 * Math.abs(Math.sin(i + (still ? 0 : clockTick * 0.02)))) * (1 - late * 0.8);
      const r = 0.7 + noise(i + 40) * 1.4;
      g.beginPath(); g.arc(noise(i) * w, noise(i + 200) * h * 0.75, r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    const mx = w * (0.14 + late * 0.72), my = h * 0.2 - Math.sin(late * Math.PI) * h * 0.09 + 14, mr = Math.min(w, h) * 0.085;
    const halo = g.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 3.2);
    halo.addColorStop(0, '#fff3c455'); halo.addColorStop(1, '#fff3c400');
    g.fillStyle = halo; g.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
    g.fillStyle = '#f0dca0';
    for (const [a, b, c] of [[-0.3, -0.2, 0.2], [0.35, 0.25, 0.26], [-0.1, 0.5, 0.13]]) { g.beginPath(); g.arc(mx + a * mr, my + b * mr, c * mr, 0, 7); g.fill(); }

    sea(g, w, h * 0.5, h, mx, still ? 0 : clockTick);
    [look.far, look.mid, look.near].forEach((color, k) => {
      const shift = this.camera * this.scale * (0.12 + k * 0.14);
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w + 12; x += 12) {
        const u = (x + shift) / (190 + k * 55) + k * 2.1;
        g.lineTo(x, h * (0.66 + k * 0.09) - (Math.sin(u) + Math.sin(u * 2.3 + 1) * 0.4) * h * 0.05);
      }
      g.lineTo(w, h);
      g.fill();
    });

    const top = this.top(h);
    g.translate(0, top);
    g.scale(this.scale, this.scale);
    g.translate(-this.camera, 0);
    const lw = this.level.width;

    for (const [x, y, ww, hh] of this.level.urchins ?? []) for (let i = 0; i < ww / 14; i++) urchin(g, x + 7 + i * 14, y + hh * 0.42 + (i % 2) * 6, 7.5 + (i % 3), clockTick);
    g.save(); g.translate(this.level.pool.x, this.level.pool.y); pool(g, clockTick); g.restore();

    // A pale edge peeking out above the land lights the surface and fresh-cut tunnel floors.
    g.drawImage(this.rim.canvas, 0, -1.8, lw, HEIGHT);
    g.drawImage(this.soft.canvas, 0, 0, lw, HEIGHT);
    g.drawImage(this.hard.canvas, 0, 0, lw, HEIGHT);

    (this.level.crabs ?? []).forEach((k, i) => { g.save(); g.translate(k.x, k.y); crab(g, clockTick, sim.crabRest[i] > 40); g.restore(); });

    for (const c of sim.crowd) {
      if (c.state === 'home' || (c.state === 'lost' && c.t > 80)) continue;
      g.save();
      g.translate(c.x + 0.5, c.y);
      if (c.state === 'lost') {
        // Out of the game: drift away in a bubble.
        g.translate(Math.sin(c.t * 0.12) * 4, -Math.min(c.t, 80) * 1.1 - (c.y >= HEIGHT ? 12 : 0));
        g.globalAlpha = 1 - Math.max(0, c.t - 45) / 36;
        g.fillStyle = '#d9f3ff40'; g.strokeStyle = '#ffffffcc'; g.lineWidth = 0.8;
        g.beginPath(); g.arc(0, -8, 12.5, 0, 7); g.fill(); g.stroke();
      }
      grunion(g, {
        state: c.state, t: c.t + c.id * 9, fin: FINS[c.id % FINS.length], dir: c.dir, suckers: c.suckers, eager: c.eager,
        balloon: c.balloon, floating: c.balloon && c.state === 'fall' && c.fallen > 12, sneeze: c.sneeze || undefined, lost: c.lost,
      });
      g.restore();
    }
    g.save(); g.translate(this.level.spawn.x, this.level.spawn.y - 8); gull(g, clockTick); g.restore();

    this.bits = this.bits.filter((b) => b.life-- > 0);
    for (const b of this.bits) {
      b.x += b.vx; b.y += b.vy; b.vy += 0.09;
      g.globalAlpha = Math.min(1, b.life / 14);
      g.fillStyle = b.color;
      g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;

    if (target) {
      g.strokeStyle = '#ffffff';
      g.lineWidth = 1.6;
      g.setLineDash([5, 3]);
      g.lineDashOffset = -clockTick * 0.4;
      g.beginPath(); g.arc(target.x, target.y - 7.5, 13, 0, 7); g.stroke();
      g.setLineDash([]);
    }

    // When the pool is off screen, a little sign points the way.
    const seen = w / this.scale, bx = this.level.pool.x - this.camera;
    if (bx < 0 || bx > seen) {
      const side = bx < 0 ? -1 : 1;
      g.translate(this.camera + (side < 0 ? 20 : seen - 20), 150);
      g.fillStyle = '#fff1df';
      g.beginPath(); g.roundRect(-15, -13, 30, 26, 8); g.fill();
      g.beginPath(); g.moveTo(15 * side, -6); g.lineTo(19 * side, 0); g.lineTo(15 * side, 6); g.fill();
      g.scale(0.5, 0.5); g.translate(0, 18);
      g.beginPath(); g.rect(-27, -38, 54, 42); g.clip();
      pool(g, clockTick);
    }
  }
}
