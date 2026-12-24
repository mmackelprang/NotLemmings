import type { Sound } from '../audio/sound.ts';
import { byId } from '../dom.ts';
import { Session } from '../session/session.ts';
import { TICKS, stars, type Grunion, type Level } from '../sim/index.ts';
import type { Theme } from '../themes/theme.ts';
import { Follow } from '../view/follow.ts';
import type { Scene } from '../view/scenery.ts';
import { View } from '../view/view.ts';
import { aim } from './aim.ts';
import { Hud } from './hud.ts';
import type { Tool } from './jobs.ts';
import { Pointer, type Lock } from './pointer.ts';
import { starRow } from './star-row.ts';

const UNDO_SECONDS = 5;
const REWIND_SECONDS = 10;
/** A job given no more than this many seconds before the loss that settled it is probably the cause. */
const BLAME = 20;
/** A second tap this soon, in milliseconds, and this near, in pixels, belongs to the first. */
const DOUBLE_TAP_TIME = 400;
const DOUBLE_TAP_REACH = 34;
const PACE_STEP = 10;
const KEY_PAN = 40;
/** A tap this soon after "Sure?" appears, in milliseconds, is the end of a double tap and not an answer. */
const SURE_SOON = 400;
/** How long "Sure?" waits for a second tap, in milliseconds. */
const SURE_TIME = 2500;

/** Seconds between the last Grunion leaving and the result, long enough to see what happened. */
const LAST_LOOK = 1.2;

/** In "Show me", the Grunion that has just been given a job is ringed for this many ticks. */
const POINT_OUT = 36;

const WATCH = 'Watch how it can be done. There are other ways too!';
/** Seconds of play in which nothing happens, before a hint. The longest walk to a pool takes about 30. */
const QUIET = 40;
const TOO_FEW = 'Too many have drifted off to reach the goal. Undo goes back, or Give up to start again.';
const STUCK = 'Stuck? Undo goes back, and Show me plays one way to do it.';
const STUCK_GUARD = 'Is everyone waiting behind a Guard? Choose Let go, then tap the Guard.';
const STUCK_WON = 'You have enough! Tap Finish to end the level.';
const ONLY_GUARDS = 'Only the Guard is left. Choose Let go, then tap them.';
const ONLY_GUARDS_WON = 'Only the Guard is left. Let them go too, or tap Finish.';

export interface Options {
  theme: Theme;
  scene: Scene;
  title: string;
  /** Nothing comes after this level. */
  last: boolean;
  /** No time limit. */
  relaxed: boolean;
  /** Play the worked solution instead of letting the player play. */
  show: boolean;
  sound: Sound;
  /** Called with 1 to 3 stars as soon as a level is won. */
  won: (stars: number) => void;
}

/** One level on the screen, from the first arrival to the result. */
export class Game {
  session: Session;
  readonly view: View;
  private readonly level: Level;
  private readonly options: Options;
  private readonly follow = new Follow();
  private readonly canvas = byId('beach', HTMLCanvasElement);
  private readonly result = byId('result', HTMLDialogElement);
  private readonly tip = byId('tip', HTMLButtonElement);
  private readonly hud: Hud;
  private readonly pointer: Pointer;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private tool: Tool | undefined;
  private sureTimer: number | undefined;
  private asked = 0;
  /** How many jobs "Show me" has pointed out. */
  private pointed = 0;
  /** Rewinds since the level was started. Each goes further back, so a late one is not a trap. */
  private rewinds = 0;
  /** Who the arrow keys have chosen. */
  private picked: number | undefined;
  private lastTap: { tool: Tool; x: number; y: number; at: number } | undefined;
  /** Hints given since the level started or time jumped. */
  private readonly hinted = new Set<string>();
  /** What has happened so far, and the tick when that last changed. */
  private news = '';
  private newsAt = 0;
  /** The best result reached so far, which counts even if the player then leaves. */
  private earned = 0;
  /** The result has been announced. */
  private announced = false;
  /** Seconds since the level ended. */
  private ended = 0;
  /** Stops every listener at once. */
  private readonly stop = new AbortController();
  private readonly sizes = new ResizeObserver(() => {
    this.view.resize();
  });

  constructor(level: Level, options: Options) {
    this.level = level;
    this.options = options;
    this.session = new Session(level, options);
    this.view = new View(this.canvas, level, options.theme, options.scene, this.still);
    this.hud = new Hud(this.session, options.title, options.theme, (tool) => {
      this.tool = tool;
    });
    const { place, one } = options.theme.words;
    this.canvas.ariaLabel = `${place}. Choose a job below, then tap a ${one}. With a keyboard, the up and down arrows choose a ${one} and Enter gives the job.`;
    this.tool = this.hud.tools[0];
    this.say(options.show ? WATCH : level.tip);
    byId('game', HTMLElement).classList.toggle('show', options.show);
    this.pointer = new Pointer(this.canvas, this.stop.signal, {
      at: (x, y) => this.aimAt(x, y),
      tap: ({ id, tool }, x, y) => {
        if (this.give(id, tool)) this.lastTap = { tool, x, y, at: performance.now() };
      },
      press: () => {
        this.picked = undefined;
      },
      drag: (dx) => {
        this.pan(-dx / this.view.camera.scale);
      },
    });
    this.sizes.observe(this.canvas);
    this.listen();
  }

  /** Call before putting another game on the page. */
  dispose(): void {
    this.stop.abort();
    this.sizes.disconnect();
    this.calm();
    this.result.close();
    this.dropFocus();
    this.view.dispose();
  }

  /** Draws one frame, `seconds` after the last. */
  frame(seconds: number): void {
    const { session, view } = this;
    session.advance(seconds);
    const events = session.takeEvents();
    view.react(events);
    this.options.sound.react(events);
    this.count();
    this.ended = session.over ? this.ended + seconds : 0;
    if (this.ended >= LAST_LOOK && !this.result.open) this.finish();
    this.hint();

    if (session.show) this.pointOut();
    const lock = session.show ? this.shown : (this.pointer.target ?? this.byKeys);
    const target = lock && (session.sim.crowd[lock.id] as Grunion | undefined);
    // Holding still under a finger, and while paused, makes the fish easier to tap.
    if (!session.paused && !this.pointer.busy && (!this.still || session.show))
      this.follow.update(view.camera, session.sim, seconds, session.speed);
    this.canvas.style.cursor = target ? 'pointer' : 'grab';
    view.draw(session.sim, seconds, session.part, target);
    this.hud.update(session, this.tool, this.sureTimer !== undefined);
    if (!this.still) this.hud.animate(this.tool, seconds * TICKS);
  }

  private say(text: string): void {
    this.tip.textContent = text;
    this.tip.hidden = false;
  }

  /** The player moves the view by some units. */
  private pan(by: number): void {
    this.follow.letGo();
    this.view.camera.pan(by);
  }

  private give(id: number, tool: Tool): boolean {
    if (!this.session.give(id, tool)) return false;
    this.followJob(id, tool);
    this.tip.hidden = true;
    return true;
  }

  /** Whoever the arrow keys have chosen, while they can take the job. */
  private get byKeys(): Lock | undefined {
    const { tool, picked } = this;
    const { sim } = this.session;
    if (!tool || picked === undefined || picked >= sim.crowd.length) return undefined;
    return sim.can(sim.crowd[picked], tool) ? { id: picked, tool } : undefined;
  }

  /** Chooses the next one along that can take the job, to the right or to the left. */
  private pick(way: 1 | -1): void {
    const { tool, session, view } = this;
    if (!tool || session.over || session.show) return;
    const able = session.sim.crowd
      .filter((c) => session.sim.can(c, tool))
      .sort((a, b) => way * (a.x - b.x || a.id - b.id));
    if (able.length === 0) return;
    const { picked } = this;
    // The one in front to begin with, who is usually the one that needs it
    let next = able.reduce((a, b) => (b.id < a.id ? b : a));
    if (picked !== undefined) {
      // On from whoever was chosen last, even if they have their job by now.
      const { x } = session.sim.crowd[picked];
      const past = (c: Grunion): boolean => (c.x === x ? (c.id - picked) * way > 0 : (c.x - x) * way > 0);
      next = able.find(past) ?? able[0];
    }
    this.picked = next.id;
    // The ring shows this one, and the view stays with them.
    this.pointer.rest();
    this.follow.letGo();
    // Enter should now give the job, and not press a button that has the focus.
    this.canvas.focus({ preventScroll: true });
    const { left, width, scale } = view.camera;
    if (next.x > left + 20 && next.x < left + width / scale - 20) return;
    view.camera.lookAt(next.x);
  }

  /** In "Show me", who has just been given a job. */
  private get shown(): Lock | undefined {
    const last = this.session.log.at(-1);
    if (last?.do !== 'job' || this.session.sim.tick - last.t > POINT_OUT) return undefined;
    return { id: last.id, tool: last.job };
  }

  /** In "Show me", chooses each job as it is given. */
  private pointOut(): void {
    const { shown } = this;
    if (!shown) return;
    this.tool = shown.tool;
    const given = this.session.log.length;
    if (given === this.pointed) return;
    this.pointed = given;
    this.followJob(shown.id, shown.tool);
  }

  private followJob(id: number, tool: Tool): void {
    const { jobs, count } = this.level;
    this.follow.gave(id, tool !== 'free' && (jobs[tool] ?? 0) >= count && this.session.sim.left[tool] > 0);
  }

  /** Speaks up when waiting will not help, once for each reason. */
  private hint(): void {
    const { session, level } = this;
    const { sim } = session;
    if (session.show || session.over || sim.waking) return;
    const news = [sim.spawned, sim.home, sim.gone, session.log.length].join();
    if (news !== this.news) {
      this.news = news;
      this.newsAt = sim.tick;
    }
    const won = sim.home >= level.goal;
    const guards = sim.crowd.filter((c) => c.state === 'guard').length;
    const allOut = sim.spawned === level.count;
    let text: string | undefined;
    if (level.count - sim.gone < level.goal) text = TOO_FEW;
    // A guard left alone keeps the level going until the time runs out, which is a long wait.
    else if (allOut && sim.out > 0 && guards === sim.out) text = won ? ONLY_GUARDS_WON : ONLY_GUARDS;
    else if (allOut && sim.tick - this.newsAt > QUIET * TICKS)
      text = won ? STUCK_WON : guards > 0 ? STUCK_GUARD : STUCK;
    if (text === undefined || this.hinted.has(text)) return;
    this.hinted.add(text);
    this.say(text);
  }

  /** Stars count from the moment they are earned. */
  private count(): void {
    if (this.session.show) return;
    const earned = stars(this.level, this.session.sim.home);
    if (earned > this.earned) this.options.won(earned);
    this.earned = Math.max(this.earned, earned);
  }

  private aimAt(x: number, y: number): Lock | undefined {
    const { tool, lastTap: last } = this;
    if (!tool || this.session.over || this.session.show) return undefined;
    if (
      last?.tool === tool &&
      performance.now() - last.at < DOUBLE_TAP_TIME &&
      Math.hypot(x - last.x, y - last.y) < DOUBLE_TAP_REACH
    )
      return undefined;
    const found = aim(this.session.sim, this.view.camera, tool, x, y);
    return found && { id: found.id, tool };
  }

  private undo(seconds: number): void {
    if (this.session.show) return;
    this.session.undo(seconds);
    this.afterJump();
  }

  private rewind(): void {
    const seconds = this.rewindSeconds;
    const lost = this.session.sim.crowd.filter((c) => c.state === 'lost').map((c) => c.id);
    this.rewinds++;
    this.session.fast = false;
    this.session.paused = false;
    this.undo(seconds);
    // Look at someone who can now be saved, who may be far from where the level ended.
    const { crowd } = this.session.sim;
    const back = lost.find((id) => id < crowd.length && crowd[id].state !== 'lost');
    if (back === undefined) return;
    this.view.camera.lookAt(crowd[back].x);
    this.follow.gave(back, false);
  }

  /**
   * At least 10 seconds. If the goal went out of reach, to 10 seconds before that loss, or to just
   * before the job that led to it. More each time.
   */
  private get rewindSeconds(): number {
    const { sim, log } = this.session;
    const { count, goal } = this.level;
    // When each was lost, in order. Giving up sends the rest away, and those do not count.
    const gaveUp = log.find((c) => c.do === 'wake')?.t ?? Infinity;
    const losses = sim.crowd
      .filter((c) => c.state === 'lost')
      .map((c) => sim.tick - c.t)
      .filter((t) => t <= gaveUp);
    losses.sort((a, b) => a - b);
    const fatal = losses.at(count - goal);
    if (fatal === undefined) return REWIND_SECONDS * (this.rewinds + 1);
    let to = fatal - REWIND_SECONDS * TICKS;
    const blame = log.filter((c) => c.do === 'job' && c.t <= fatal).at(-1);
    if (blame && fatal - blame.t < BLAME * TICKS) to = Math.min(to, blame.t - TICKS);
    return Math.ceil((sim.tick - to) / TICKS / 5) * 5 + REWIND_SECONDS * this.rewinds;
  }

  private restart(): void {
    this.rewinds = 0;
    this.session = new Session(this.level, this.options);
    this.follow.reset();
    this.view.showStart();
    this.say(this.level.tip);
    this.afterJump();
  }

  /** Time has jumped, so forget whatever belonged to the moment before. */
  private afterJump(): void {
    this.pointer.cancel();
    this.picked = undefined;
    this.view.settle();
    // A warning belongs to the moment that has been taken back.
    if (this.hinted.has(this.tip.textContent)) this.tip.hidden = true;
    this.hinted.clear();
    this.news = '';
    this.calm();
    this.lastTap = undefined;
    this.ended = 0;
    this.announced = false;
    if (!this.result.open) return;
    this.result.close();
    this.dropFocus();
  }

  /** Closing the result hands the focus back to whatever had it, such as Give up, where Space would press it. */
  private dropFocus(): void {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  private giveUp(): void {
    const { sim } = this.session;
    if (this.session.show) return;
    if (sim.home < this.level.goal && this.sureTimer === undefined) {
      this.asked = performance.now();
      this.sureTimer = window.setTimeout(() => {
        this.sureTimer = undefined;
      }, SURE_TIME);
      return;
    }
    if (this.sureTimer !== undefined && performance.now() - this.asked < SURE_SOON) return;
    this.calm();
    this.session.giveUp();
  }

  /** Takes back "Sure?". */
  private calm(): void {
    clearTimeout(this.sureTimer);
    this.sureTimer = undefined;
  }

  private finish(): void {
    const { home } = this.session.sim;
    const { count, goal } = this.level;
    const { show, last, theme } = this.options;
    const earned = stars(this.level, home);
    const won = earned > 0;
    byId('verdict', HTMLHeadingElement).textContent = show
      ? 'Your turn!'
      : home === count
        ? 'Every single one!'
        : earned === 3
          ? 'As good as it gets!'
          : won
            ? theme.words.cheer
            : home > 0
              ? 'So close!'
              : 'Not this time!';
    byId('score', HTMLParagraphElement).textContent = show
      ? `That way saved ${home} of ${count}. Can you find a different one?`
      : won
        ? `${home} of ${count} are safe in ${theme.words.home}.`
        : `${home === 0 ? 'Nobody' : home} made it to ${theme.words.home}. You need ${goal}.`;
    const row = byId('won', HTMLDivElement);
    row.hidden = show;
    row.replaceChildren(starRow(earned));

    // The first button shown is the one most likely wanted, so it stands out and takes the focus.
    const choices: [id: string, wanted: boolean][] = [
      ['next', won && !last && !show],
      ['rewind', !won && !show],
      ['try-it', show],
      ['again', !show],
      ['show-again', true],
      ['all-levels', true],
    ];
    byId('rewind', HTMLButtonElement).textContent = `Rewind ${this.rewindSeconds} seconds`;
    byId('show-again', HTMLButtonElement).textContent = show ? 'Show me again' : 'Show me';
    let first: HTMLButtonElement | undefined;
    for (const [id, wanted] of choices) {
      const button = byId(id, HTMLButtonElement);
      button.hidden = !wanted;
      if (wanted) first ??= button;
      button.classList.toggle('main', button === first);
    }
    this.calm();
    // Escape closes the result, and it opens again because there is nothing else to do. Once is enough.
    if (!this.announced) this.options.sound.fanfare(won);
    this.announced = true;
    this.result.showModal();
    first?.focus();
  }

  private listen(): void {
    const { signal } = this.stop;
    const actions: Record<string, () => void> = {
      slower: () => {
        this.session.changePace(-PACE_STEP);
      },
      faster: () => {
        this.session.changePace(PACE_STEP);
      },
      undo: () => {
        this.undo(UNDO_SECONDS);
      },
      pause: () => {
        this.togglePause();
      },
      fast: () => {
        this.toggleFast();
      },
      'give-up': () => {
        this.giveUp();
      },
      rewind: () => {
        this.rewind();
      },
      again: () => {
        this.restart();
      },
      tip: () => {
        this.tip.hidden = true;
      },
    };
    for (const [id, act] of Object.entries(actions)) {
      byId(id, HTMLButtonElement).addEventListener('click', act, { signal });
    }
    // A tapped button must not keep the focus, or Space would press it again instead of pausing.
    for (const el of [byId('dock', HTMLDivElement), this.tip]) {
      el.addEventListener(
        'mousedown',
        (e) => {
          e.preventDefault();
        },
        { signal },
      );
    }
    window.addEventListener(
      'keydown',
      (e) => {
        this.key(e);
      },
      { signal },
    );
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden && !this.session.over) this.session.paused = true;
      },
      { signal },
    );
  }

  private togglePause(): void {
    this.session.paused = !this.session.paused;
  }

  private toggleFast(): void {
    this.session.fast = !this.session.fast;
  }

  private key(e: KeyboardEvent): void {
    if (this.result.open || e.ctrlKey || e.metaKey || e.altKey) return;
    // Space and Enter press the button that has the focus.
    if ((e.key === ' ' || e.key === 'Enter') && e.target instanceof HTMLButtonElement) return;
    if (e.key === 'ArrowLeft') this.pan(-KEY_PAN);
    else if (e.key === 'ArrowRight') this.pan(KEY_PAN);
    else if (e.key === 'ArrowDown') this.pick(1);
    else if (e.key === 'ArrowUp') this.pick(-1);
    else if (e.repeat) return;
    else if (e.key === 'Enter') {
      const lock = this.byKeys;
      if (lock && !this.session.over && !this.session.show) this.give(lock.id, lock.tool);
    } else if (e.key >= '1' && e.key <= '9' && !this.session.show)
      this.tool = this.hud.tools.at(Number(e.key) - 1) ?? this.tool;
    else {
      switch (e.key.toLowerCase()) {
        case ' ':
        case 'p':
          this.togglePause();
          break;
        case 'f':
          this.toggleFast();
          break;
        case 'z':
          this.undo(UNDO_SECONDS);
          break;
        default:
          return;
      }
    }
    e.preventDefault();
  }
}
