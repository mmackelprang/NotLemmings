import type { SimEvent } from '../sim/index.ts';
import type { Theme } from '../themes/theme.ts';
import type { Ctx } from './characters.ts';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  r: number;
}

const MOST = 400;

/** Crumbs, sparkles and splashes. For show only: nothing in the rules depends on them. */
export class Sparks {
  private all: Spark[] = [];
  private readonly rim: string;
  private readonly theme: Theme;

  constructor(rim: string, theme: Theme) {
    this.rim = rim;
    this.theme = theme;
  }

  react(events: readonly SimEvent[]): void {
    for (const e of events) {
      if (e.kind === 'dig') this.burst(e, 5, [this.rim, '#f2a65a'], 1.1);
      if (e.kind === 'boom') this.burst(e, 46, ['#d9f3ff', '#ffffff', '#8fd0ff', this.rim], 3);
      if (e.kind === 'home') this.burst(e, 12, this.theme.splash, 1.5);
      if (e.kind === 'toss') this.burst(e, 9, this.theme.spray, 1.6);
      if (e.kind === 'urchin') this.burst(e, 14, this.theme.prick, 1.8);
      if (e.kind === 'clink') this.burst(e, 6, ['#c9fbff', '#ffffff'], 1.3);
      if (e.kind === 'job') this.burst(e, 7, ['#ffffff', '#ffe28a'], 1);
    }
    if (this.all.length > MOST) this.all = this.all.slice(-MOST);
  }

  clear(): void {
    this.all = [];
  }

  /** `ticks` is how much time has gone by since the last frame. */
  draw(g: Ctx, ticks: number): void {
    this.all = this.all.filter((s) => (s.life -= ticks) > 0);
    for (const s of this.all) {
      s.x += s.vx * ticks;
      s.y += s.vy * ticks;
      s.vy += 0.18 * ticks;
      g.globalAlpha = Math.min(1, s.life / 7);
      g.fillStyle = s.color;
      g.beginPath();
      g.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  private burst(e: SimEvent, n: number, colors: readonly string[], speed: number): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.6 + Math.random() * 1.4);
      this.all.push({
        x: e.x,
        y: e.y - 7,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - speed,
        life: 13 + Math.random() * 9,
        color: colors[i % colors.length],
        r: 0.8 + Math.random() * 1.6,
      });
    }
  }
}
