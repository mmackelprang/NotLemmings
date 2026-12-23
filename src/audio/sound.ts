import type { SimEvent } from '../sim/index.ts';
import { EFFECTS, LOST, WON } from './effects.ts';
import type { Note } from './notes.ts';
import { TUNES, tuneNotes } from './tunes.ts';

/** Music stays in the background, well under the effects. */
const MUSIC_LOUDNESS = 0.25;
const EFFECTS_LOUDNESS = 0.9;
/** Music is written down this many seconds ahead, topped up this often in milliseconds. */
const AHEAD = 0.4;
const TOP_UP = 120;
/** The same effect again within this many seconds is left out. Diggers would drown everything else. */
const APART = 0.06;

/** Plays the music and the effects. Without sound, or before the first tap, every method quietly does nothing. */
export class Sound {
  private ctx: AudioContext | undefined;
  private musicBus: GainNode | undefined;
  private effectsBus: GainNode | undefined;
  private wantsMusic: boolean;
  private wantsEffects: boolean;
  private tune = TUNES[0];
  private halfBeat = 0;
  /** When the next half beat is due, on the audio clock. */
  private due = 0;
  private readonly heard = new Map<SimEvent['kind'], number>();

  constructor({ music, effects }: { music: boolean; effects: boolean }) {
    this.wantsMusic = music;
    this.wantsEffects = effects;
  }

  /** Browsers only allow sound after a tap or a key, so call this from one. */
  wake(): void {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return;
      }
      // Catches the odd moment when a lot happens at once.
      const limit = this.ctx.createDynamicsCompressor();
      limit.connect(this.ctx.destination);
      const bus = (on: boolean, loudness: number): GainNode | undefined => {
        const gain = this.ctx?.createGain();
        if (gain) gain.gain.value = on ? loudness : 0;
        gain?.connect(limit);
        return gain;
      };
      this.musicBus = bus(this.wantsMusic, MUSIC_LOUDNESS);
      this.effectsBus = bus(this.wantsEffects, EFFECTS_LOUDNESS);
      window.setInterval(() => {
        this.topUp();
      }, TOP_UP);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => undefined);
  }

  /** Falls silent while the page is hidden. */
  hush(): void {
    this.ctx?.suspend().catch(() => undefined);
  }

  /** Starts again after `hush`, but not before the first tap. */
  unhush(): void {
    if (this.ctx) this.wake();
  }

  set music(on: boolean) {
    this.wantsMusic = on;
    this.fade(this.musicBus, on ? MUSIC_LOUDNESS : 0);
  }

  set effects(on: boolean) {
    this.wantsEffects = on;
    this.fade(this.effectsBus, on ? EFFECTS_LOUDNESS : 0);
  }

  /** Changes to a world's tune. Carries on if it is already playing. */
  play(world: number): void {
    const tune = TUNES[world];
    if (tune === this.tune) return;
    this.tune = tune;
    this.halfBeat = 0;
    this.due = (this.ctx?.currentTime ?? 0) + AHEAD;
  }

  react(events: readonly SimEvent[]): void {
    const now = this.ctx?.currentTime ?? 0;
    for (const { kind } of events) {
      if (now - (this.heard.get(kind) ?? -1) < APART) continue;
      this.heard.set(kind, now);
      this.effect(EFFECTS[kind]);
    }
  }

  fanfare(won: boolean): void {
    this.effect(won ? WON : LOST);
  }

  private effect(notes: readonly Note[]): void {
    if (!this.wantsEffects || !this.effectsBus || this.ctx?.state !== 'running') return;
    for (const note of notes) sing(this.ctx, this.effectsBus, note, this.ctx.currentTime);
  }

  private fade(bus: GainNode | undefined, loudness: number): void {
    bus?.gain.setTargetAtTime(loudness, this.ctx?.currentTime ?? 0, 0.03);
  }

  private topUp(): void {
    if (!this.musicBus || this.ctx?.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (this.due < now) this.due = now + 0.05;
    for (; this.due < now + AHEAD; this.due += this.tune.beat / 2, this.halfBeat++) {
      if (!this.wantsMusic) continue;
      for (const note of tuneNotes(this.tune, this.halfBeat)) sing(this.ctx, this.musicBus, note, this.due);
    }
  }
}

/** Plays one note into `to`, counting its time from `start` on the audio clock. */
export function sing(ctx: BaseAudioContext, to: AudioNode, note: Note, start: number): void {
  const at = start + note.at;
  const gain = ctx.createGain();
  gain.connect(to);
  if (note.kind === 'hiss') {
    const length = Math.floor(ctx.sampleRate * note.long);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = note.pitch;
    gain.gain.value = note.loud;
    source.connect(filter).connect(gain);
    source.start(at);
    return;
  }
  const oscillator = ctx.createOscillator();
  oscillator.type = note.wave;
  oscillator.frequency.setValueAtTime(note.pitch, at);
  if (note.to !== undefined) oscillator.frequency.exponentialRampToValueAtTime(note.to, at + note.long);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(note.loud, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0005, at + note.long);
  oscillator.connect(gain);
  oscillator.start(at);
  oscillator.stop(at + note.long + 0.02);
}
