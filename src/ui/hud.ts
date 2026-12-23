import { byId } from '../dom.ts';
import type { Session } from '../session/session.ts';
import type { Theme } from '../themes/theme.ts';
import { jobIcon } from '../view/characters.ts';
import { NAMES, ORDER, toolsFor, whatFor, type Tool } from './jobs.ts';

interface JobButton {
  tool: Tool;
  button: HTMLButtonElement;
  icon: CanvasRenderingContext2D;
  count: HTMLElement;
}

const ICON = 112;

/** Writes only what changed, so the page is not laid out again on every frame. */
function write(el: HTMLElement, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}

function mark(el: HTMLElement, name: string, value: string): void {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}

function clock(seconds: number): string {
  const s = Math.ceil(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** The top bar and the dock. */
export class Hud {
  private readonly buttons: JobButton[];
  private readonly theme: Theme;
  private readonly safe = byId('safe', HTMLDivElement);
  private readonly home = byId('home', HTMLElement);
  private readonly toGo = byId('to-go', HTMLElement);
  private readonly time = byId('time', HTMLElement);
  private readonly pace = byId('pace', HTMLElement);
  private readonly pause = byId('pause', HTMLButtonElement);
  private readonly fast = byId('fast', HTMLButtonElement);
  private readonly giveUp = byId('give-up', HTMLButtonElement);
  private readonly spoken = byId('spoken', HTMLParagraphElement);
  private iconClock = 0;

  constructor(session: Session, title: string, theme: Theme, pick: (tool: Tool) => void) {
    this.theme = theme;
    write(byId('title', HTMLHeadingElement), title);
    write(byId('goal', HTMLElement), String(session.level.goal));
    this.buttons = toolsFor(session.level).map((tool, i) => {
      const button = document.createElement('button');
      const canvas = document.createElement('canvas');
      const name = document.createElement('span');
      const count = document.createElement('b');
      const rest = document.createElement('small');
      button.type = 'button';
      button.className = 'job';
      button.dataset.job = tool;
      button.title = `${whatFor(tool, theme)} (${String(i + 1)})`;
      name.textContent = NAMES[tool];
      canvas.width = canvas.height = ICON;
      // For screen readers, so the button is called "Stairs 4 left. Lays twelve..."
      rest.className = 'spoken';
      rest.textContent = ` ${tool === 'free' ? 'guards' : 'left'}. ${whatFor(tool, theme)}`;
      button.append(canvas, name, ' ', count, rest);
      button.addEventListener('click', () => {
        pick(tool);
      });
      const icon = canvas.getContext('2d');
      if (!icon) throw new Error('This browser cannot draw on a canvas');
      return { tool, button, icon, count };
    });
    byId('jobs', HTMLDivElement).replaceChildren(...this.buttons.map(({ button }) => button));
    for (const job of this.buttons) {
      job.button.disabled = session.show;
      this.paint(job, 8);
    }
  }

  get tools(): Tool[] {
    return this.buttons.map(({ tool }) => tool);
  }

  update(session: Session, tool: Tool | undefined, sure: boolean): void {
    const { sim, level } = session;
    const met = sim.home >= level.goal;
    write(this.home, String(sim.home));
    this.safe.classList.toggle('met', met);
    write(this.toGo, String(level.count - sim.home - sim.gone));
    write(this.time, sim.relaxed ? 'No rush' : clock(sim.secondsLeft));
    write(this.pace, String(sim.pace));

    for (const job of this.buttons) {
      const guards = sim.crowd.filter((c) => c.state === 'guard').length;
      const left = job.tool === 'free' ? guards : sim.left[job.tool];
      write(job.count, String(left));
      job.button.classList.toggle('none', left === 0);
      mark(job.button, 'aria-pressed', String(job.tool === tool));
    }

    this.pause.classList.toggle('on', session.paused);
    this.label(this.pause, session.paused ? 'Go' : 'Pause');
    mark(this.fast, 'aria-pressed', String(session.fast));
    this.label(this.giveUp, met ? 'Finish' : sure ? 'Sure?' : 'Give up');
    this.giveUp.classList.toggle('met', met);
    write(this.spoken, sure ? 'Press Give up again to end the level.' : '');
  }

  /** Moves the picture on the chosen job, a few times a second. */
  animate(tool: Tool | undefined, ticks: number): void {
    const before = Math.floor(this.iconClock / 3);
    this.iconClock += ticks;
    if (Math.floor(this.iconClock / 3) === before) return;
    const job = this.buttons.find((b) => b.tool === tool);
    if (job) this.paint(job, this.iconClock);
  }

  private label(button: HTMLButtonElement, text: string): void {
    const span = button.querySelector('span');
    if (span) write(span, text);
  }

  private paint({ tool, icon }: JobButton, t: number): void {
    icon.setTransform(1, 0, 0, 1, 0, 0);
    icon.clearRect(0, 0, ICON, ICON);
    // The balloon is taller than everything else.
    const size = tool === 'balloon' ? 2.7 : 5;
    icon.setTransform(size, 0, 0, size, 50, 104);
    const { animal } = this.theme;
    jobIcon(icon, animal, tool, animal.colors[ORDER.indexOf(tool) % animal.colors.length], t);
  }
}
