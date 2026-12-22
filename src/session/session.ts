import {
  Sim,
  TICKS,
  type Command,
  type Grunion,
  type Job,
  type Level,
  type SimEvent,
  type SimState,
} from '../sim/index.ts';

const FAST = 4;
/** After a stall, such as a hidden tab, the game carries on from here instead of racing to catch up. */
const LONGEST_FRAME = 0.1;

/**
 * One play of one level: the clock, pause, speed, everything the player did, and undo.
 *
 * Controls call the methods. Drawing reads `sim`, which undo replaces, so ask for it every
 * frame and do not keep it, or any Grunion from it, for later.
 */
export class Session {
  readonly level: Level;
  readonly relaxed: boolean;
  paused = false;
  fast = false;
  private current: Sim;
  private commands: Command[] = [];
  /** Part of a tick not played yet. */
  private owed = 0;

  constructor(level: Level, relaxed = false) {
    this.level = level;
    this.relaxed = relaxed;
    this.current = new Sim(level, relaxed);
  }

  get sim(): SimState {
    return this.current;
  }

  /** How much of the next tick has gone by, from 0 to 1. Lets the view draw movement between ticks. */
  get part(): number {
    return this.owed;
  }

  get over(): boolean {
    return this.current.over;
  }

  /** What the player did, in order. */
  get log(): readonly Command[] {
    return this.commands;
  }

  /** Lets `seconds` of real time go by. */
  advance(seconds: number): void {
    if (this.paused || this.over) return;
    this.owed += Math.min(seconds, LONGEST_FRAME) * TICKS * (this.fast ? FAST : 1);
    while (this.owed >= 1 && !this.current.over) {
      this.owed--;
      this.current.step();
    }
  }

  /** Works while paused too. Says whether the job was taken. */
  give(id: number, job: Job | 'free'): boolean {
    const c = this.current.crowd[id] as Grunion | undefined;
    if (this.over || !c || !this.current.can(c, job)) return false;
    this.run({ t: this.current.tick, do: 'job', id, job });
    return true;
  }

  changePace(by: number): void {
    const before = this.current.pace;
    const command: Command = { t: this.current.tick, do: 'pace', value: before + by };
    if (this.over) return;
    this.current.run(command);
    if (this.current.pace !== before) this.commands.push(command);
  }

  /** Everyone sneezes. Starts the clock again if it was paused. */
  giveUp(): void {
    if (this.over || this.current.waking) return;
    this.paused = false;
    this.run({ t: this.current.tick, do: 'wake' });
  }

  /** Goes back in time by playing the level again up to that moment. */
  undo(seconds: number): void {
    const to = Math.max(0, this.current.tick - Math.round(seconds * TICKS));
    this.commands = this.commands.filter((c) => c.t < to);
    const sim = new Sim(this.level, this.relaxed);
    let next = 0;
    while (sim.tick < to) {
      while (next < this.commands.length && this.commands[next].t === sim.tick)
        sim.run(this.commands[next++]);
      sim.step();
    }
    sim.events = [];
    this.current = sim;
    this.owed = 0;
  }

  /** What has happened since this was last called. Pass the same list to the view and the sound. */
  takeEvents(): SimEvent[] {
    const events = this.current.events;
    this.current.events = [];
    return events;
  }

  private run(command: Command): void {
    this.commands.push(command);
    this.current.run(command);
  }
}
