import { byId } from '../dom.ts';
import { Session } from '../session/session.ts';
import { TICKS, type Grunion, type Level } from '../sim/index.ts';
import { View } from '../view/view.ts';
import { aim } from './aim.ts';
import { Hud } from './hud.ts';
import type { Tool } from './jobs.ts';
import { Pointer, type Lock } from './pointer.ts';

const UNDO_SECONDS = 5;
const REWIND_SECONDS = 10;
/** A second tap this soon, in milliseconds, and this near, in pixels, belongs to the first. */
const DOUBLE_TAP_TIME = 400;
const DOUBLE_TAP_REACH = 34;
const PACE_STEP = 10;
const KEY_PAN = 40;
/** How long "Sure?" waits for a second tap, in milliseconds. */
const SURE_TIME = 2500;

/** Seconds between the last Grunion leaving and the result, long enough to see what happened. */
const LAST_LOOK = 1.2;

/** One level on the screen, from the first arrival to the result. */
export class Game {
  session: Session;
  readonly view: View;
  private readonly level: Level;
  private readonly canvas = byId('beach', HTMLCanvasElement);
  private readonly result = byId('result', HTMLDialogElement);
  private readonly tip = byId('tip', HTMLButtonElement);
  private readonly hud: Hud;
  private readonly pointer: Pointer;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private tool: Tool | undefined;
  private sureTimer: number | undefined;
  /** Rewinds since the level was started. Each goes further back, so a late one is not a trap. */
  private rewinds = 0;
  private lastTap: { tool: Tool; x: number; y: number; at: number } | undefined;
  /** Seconds since the level ended. */
  private ended = 0;
  /** Stops every listener at once. */
  private readonly stop = new AbortController();
  private readonly sizes = new ResizeObserver(() => {
    this.view.resize();
  });

  constructor(level: Level, title: string) {
    this.level = level;
    this.session = new Session(level);
    this.view = new View(this.canvas, level, this.still);
    this.hud = new Hud(this.session, title, (tool) => {
      this.tool = tool;
    });
    this.tool = this.hud.tools[0];
    this.tip.textContent = level.tip;
    this.pointer = new Pointer(this.canvas, this.stop.signal, {
      at: (x, y) => this.aimAt(x, y),
      tap: ({ id, tool }, x, y) => {
        if (!this.session.give(id, tool)) return;
        this.lastTap = { tool, x, y, at: performance.now() };
        this.tip.hidden = true;
      },
      drag: (dx) => {
        this.view.camera.pan(-dx / this.view.camera.scale);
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
    this.view.dispose();
  }

  /** Draws one frame, `seconds` after the last. */
  frame(seconds: number): void {
    const { session, view } = this;
    session.advance(seconds);
    view.react(session.takeEvents());
    this.ended = session.over ? this.ended + seconds : 0;
    if (this.ended >= LAST_LOOK && !this.result.open) this.finish();

    const lock = this.pointer.target;
    const target = lock && (session.sim.crowd[lock.id] as Grunion | undefined);
    this.canvas.style.cursor = target ? 'pointer' : 'grab';
    view.draw(session.sim, seconds, session.part, target);
    this.hud.update(session, this.tool, this.sureTimer !== undefined);
    if (!this.still) this.hud.animate(this.tool, seconds * TICKS);
  }

  private aimAt(x: number, y: number): Lock | undefined {
    const { tool, lastTap: last } = this;
    if (!tool || this.session.over) return undefined;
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
    this.session.undo(seconds);
    this.afterJump();
  }

  private rewind(): void {
    this.rewinds++;
    this.session.fast = false;
    this.session.paused = false;
    this.undo(REWIND_SECONDS * this.rewinds);
  }

  private restart(): void {
    this.rewinds = 0;
    this.session = new Session(this.level);
    this.view.showStart();
    this.tip.hidden = false;
    this.afterJump();
  }

  /** Time has jumped, so forget whatever belonged to the moment before. */
  private afterJump(): void {
    this.pointer.cancel();
    this.view.settle();
    this.calm();
    this.lastTap = undefined;
    this.ended = 0;
    if (!this.result.open) return;
    this.result.close();
    // Closing hands the focus back to Give up, where Space would press it.
    byId('pause', HTMLButtonElement).focus();
  }

  private giveUp(): void {
    const { sim } = this.session;
    if (sim.home < this.level.goal && this.sureTimer === undefined) {
      this.sureTimer = window.setTimeout(() => {
        this.sureTimer = undefined;
      }, SURE_TIME);
      return;
    }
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
    const won = home >= goal;
    byId('verdict', HTMLHeadingElement).textContent =
      home === count ? 'Every single one!' : won ? 'Splash!' : home > 0 ? 'So close!' : 'Not this time!';
    byId('score', HTMLParagraphElement).textContent = won
      ? `${home} of ${count} are safe in the tide pool.`
      : `${home === 0 ? 'Nobody' : home} made it to the pool. You need ${goal}.`;
    const rewind = byId('rewind', HTMLButtonElement);
    rewind.hidden = won;
    rewind.textContent = `Rewind ${REWIND_SECONDS * (this.rewinds + 1)} seconds`;
    this.calm();
    this.result.showModal();
    (won ? byId('again', HTMLButtonElement) : rewind).focus();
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
    if (e.key === ' ' && e.target instanceof HTMLButtonElement) return;
    const { camera } = this.view;
    if (e.key === 'ArrowLeft') camera.pan(-KEY_PAN);
    else if (e.key === 'ArrowRight') camera.pan(KEY_PAN);
    else if (e.repeat) return;
    else if (e.key >= '1' && e.key <= '9') this.tool = this.hud.tools.at(Number(e.key) - 1) ?? this.tool;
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
