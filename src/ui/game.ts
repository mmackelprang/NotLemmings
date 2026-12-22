import { byId } from '../dom.ts';
import { Session } from '../session/session.ts';
import { TICKS, type Grunion, type Level } from '../sim/index.ts';
import { View } from '../view/view.ts';
import { aim } from './aim.ts';
import { Hud } from './hud.ts';
import type { Tool } from './jobs.ts';
import { Pointer } from './pointer.ts';

const UNDO_SECONDS = 5;
const REWIND_SECONDS = 10;
const PACE_STEP = 10;
const KEY_PAN = 40;
/** How long "Sure?" waits for a second tap, in milliseconds. */
const SURE_TIME = 2500;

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

  constructor(level: Level, title: string) {
    this.level = level;
    this.session = new Session(level);
    this.view = new View(this.canvas, level, this.still);
    this.hud = new Hud(this.session, title, (tool) => {
      this.tool = tool;
    });
    this.tool = this.hud.tools[0];
    this.tip.textContent = level.tip;
    this.pointer = new Pointer(this.canvas, {
      at: (x, y) => this.aimAt(x, y)?.id,
      tap: (id) => {
        if (this.tool) this.session.give(id, this.tool);
      },
      drag: (dx) => {
        this.view.camera.pan(-dx / this.view.camera.scale);
      },
    });
    new ResizeObserver(() => {
      this.view.resize();
    }).observe(this.canvas);
    this.listen();
  }

  /** Draws one frame, `seconds` after the last. */
  frame(seconds: number): void {
    const { session, view } = this;
    session.advance(seconds);
    view.react(session.takeEvents());
    if (session.over && !this.result.open) this.finish();

    const id = this.pointer.target;
    const target = id === undefined ? undefined : (session.sim.crowd[id] as Grunion | undefined);
    this.canvas.style.cursor = target ? 'pointer' : 'grab';
    view.draw(session.sim, seconds, target);
    this.hud.update(session, this.tool, this.sureTimer !== undefined);
    if (!this.still) this.hud.animate(this.tool, seconds * TICKS);
  }

  private aimAt(x: number, y: number): Grunion | undefined {
    if (!this.tool || this.session.over) return undefined;
    return aim(this.session.sim, this.view.camera, this.tool, x, y);
  }

  private undo(seconds: number): void {
    this.session.undo(seconds);
    this.afterJump();
  }

  private restart(): void {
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
    this.result.close();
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
      home === count ? 'Every single one!' : won ? 'Splash!' : 'So close!';
    byId('score', HTMLParagraphElement).textContent = won
      ? `${home} of ${count} are safe in the tide pool.`
      : `${home} made it to the pool. You need ${goal}.`;
    const rewind = byId('rewind', HTMLButtonElement);
    rewind.hidden = won;
    this.calm();
    this.result.showModal();
    (won ? byId('again', HTMLButtonElement) : rewind).focus();
  }

  private listen(): void {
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
        this.undo(REWIND_SECONDS);
      },
      again: () => {
        this.restart();
      },
      tip: () => {
        this.tip.hidden = true;
      },
    };
    for (const [id, act] of Object.entries(actions)) {
      byId(id, HTMLButtonElement).addEventListener('click', act);
    }
    // A tapped button must not keep the focus, or Space would press it again instead of pausing.
    byId('dock', HTMLDivElement).addEventListener('mousedown', (e) => {
      e.preventDefault();
    });
    this.tip.addEventListener('mousedown', (e) => {
      e.preventDefault();
    });
    // Escape must not leave a finished level with nothing to do.
    this.result.addEventListener('close', () => {
      if (this.session.over) this.finish();
    });
    window.addEventListener('keydown', (e) => {
      this.key(e);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !this.session.over) this.session.paused = true;
    });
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
