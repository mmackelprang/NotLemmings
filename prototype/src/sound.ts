// Every sound is made here from plain tones, including three moonlit tunes written for this game.
import type { SimEvent } from './sim.ts';

interface Tune { beat: number; root: number; scale: number[]; melody: (number | null)[]; bass: number[] }

// Melodies are scale steps, one per half beat; null rests.
const _ = null;
const TUNES: Tune[] = [
  { beat: 0.62, root: 262, scale: [0, 2, 4, 5, 7, 9, 11], bass: [0, 5, 3, 4, 0, 2, 3, 4],
    melody: [4, _, 2, 5, _, 4, _, _, 7, _, 5, 2, _, 3, _, _, 3, _, 5, 8, _, 7, 5, _, 6, _, 4, 1, _, 4, _, _, 2, _, 4, 9, _, 7, _, _, 6, _, 4, 6, _, 4, _, _, 5, _, 3, 7, 5, _, 3, _, 4, _, 1, _, 0, _, _, _] },
  { beat: 0.5, root: 294, scale: [0, 2, 3, 5, 7, 9, 10], bass: [0, 3, 0, 6, 5, 3, 6, 0],
    melody: [0, 4, _, 2, 4, _, 7, _, 5, _, 3, 5, _, 7, _, _, 8, 7, _, 4, 2, _, 4, _, 3, _, 1, 3, _, 6, _, _, 5, 9, _, 7, 5, _, 4, _, 3, _, 5, 7, _, 5, 3, _, 6, _, 5, 3, _, 1, _, _, 2, _, 0, _, _, 4, _, _] },
  { beat: 0.44, root: 247, scale: [0, 2, 4, 6, 7, 9, 11], bass: [0, 1, 0, 4, 5, 1, 4, 0],
    melody: [7, _, 4, 2, _, 4, 5, _, 8, _, 5, 3, _, 1, _, _, 2, 4, _, 7, 9, _, 7, _, 6, _, 4, _, 1, 4, _, _, 5, _, 7, 9, _, 11, _, 9, 8, _, 5, 8, _, 3, _, _, 4, 6, _, 8, 6, _, 4, _, 2, _, 4, _, 7, _, _, _] },
];

export class Sound {
  music = true;
  effects = true;
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private next = 0;
  private i = 0;
  private tune: Tune = TUNES[0];

  /** Browsers only allow sound after a tap, so call this from one. */
  wake(): void {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
        this.bus = this.ctx.createGain();
        this.bus.gain.value = 0.55;
        this.bus.connect(this.ctx.destination);
        window.setInterval(() => this.fill(), 120);
      } catch { return; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  hush(): void {
    this.ctx?.suspend().catch(() => {});
  }

  play(world: number): void {
    this.tune = TUNES[world] ?? TUNES[0];
    this.i = 0;
    this.next = (this.ctx?.currentTime ?? 0) + 0.2;
  }

  private note(freq: number, at: number, long: number, loud: number, type: OscillatorType = 'sine', slideTo?: number): void {
    if (!this.ctx || !this.bus) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + long);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(loud, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0005, at + long);
    o.connect(g).connect(this.bus);
    o.start(at);
    o.stop(at + long + 0.02);
  }

  private hiss(at: number, long: number, loud: number, freq: number): void {
    if (!this.ctx || !this.bus) return;
    const n = Math.floor(this.ctx.sampleRate * long);
    const b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = loud;
    s.connect(f).connect(g).connect(this.bus);
    s.start(at);
  }

  private pitch(step: number): number {
    const { scale, root } = this.tune;
    return root * 2 ** ((scale[((step % 7) + 7) % 7] + 12 * Math.floor(step / 7)) / 12);
  }

  private fill(): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const half = this.tune.beat / 2, now = this.ctx.currentTime;
    if (this.next < now) this.next = now + 0.05;
    for (; this.next < now + 0.4; this.next += half, this.i++) {
      if (!this.music) continue;
      const k = this.i % 64, m = this.tune.melody[k], chord = this.tune.bass[k >> 3];
      if (m !== null && m !== undefined) {
        // Music-box: a pure tone with a bright, quick overtone.
        this.note(this.pitch(m + 7), this.next, 1.3, 0.12);
        this.note(this.pitch(m + 7) * 4, this.next, 0.25, 0.018);
      }
      if (k % 8 === 0) this.note(this.pitch(chord) / 2, this.next, 1.8, 0.13, 'triangle');
      if (k % 8 === 4) for (const c of [2, 4]) this.note(this.pitch(chord + c), this.next, 0.9, 0.035, 'triangle');
    }
  }

  react(events: SimEvent[]): void {
    if (!this.ctx || !this.effects) return;
    const seen = new Set<string>();
    const t = this.ctx.currentTime;
    for (const { kind } of events) {
      if (seen.has(kind)) continue;
      seen.add(kind);
      if (kind === 'spawn') this.note(420, t, 0.14, 0.07, 'sine', 620);
      if (kind === 'job') { this.note(660, t, 0.1, 0.13, 'triangle'); this.note(990, t + 0.06, 0.16, 0.11, 'triangle'); }
      if (kind === 'home') [784, 988, 1319].forEach((f, i) => this.note(f, t + i * 0.07, 0.3, 0.09));
      if (kind === 'plank') this.note(210, t, 0.07, 0.12, 'triangle', 150);
      if (kind === 'lastplanks') this.note(880, t, 0.12, 0.13, 'triangle');
      if (kind === 'tunnel') this.hiss(t, 0.09, 0.4, 900);
      if (kind === 'clink') { this.note(1900, t, 0.3, 0.09); this.note(2530, t, 0.25, 0.06); }
      if (kind === 'boom') { this.hiss(t, 0.5, 0.9, 700); this.note(300, t, 0.35, 0.16, 'triangle', 90); }
      if (kind === 'bump') this.note(340, t, 0.35, 0.13, 'triangle', 130);
      if (kind === 'urchin') this.hiss(t, 0.3, 0.6, 1600);
      if (kind === 'crab') for (let i = 0; i < 6; i++) this.note(i % 2 ? 1250 : 1050, t + i * 0.06, 0.06, 0.09, 'triangle');
    }
  }

  fanfare(won: boolean): void {
    if (!this.ctx || !this.effects) return;
    const t = this.ctx.currentTime;
    (won ? [523, 659, 587, 784, 1047] : [440, 392, 349]).forEach((f, i) => this.note(f, t + i * 0.15, 0.5, 0.15, 'triangle'));
  }
}
