import { Sound } from '../audio/sound.ts';
import { byId } from '../dom.ts';
import { LEVELS } from '../levels/index.ts';
import { TICKS } from '../sim/index.ts';
import { THEMES } from '../themes/index.ts';
import { THEME_IDS, type Theme } from '../themes/theme.ts';
import { figure } from '../view/characters.ts';
import { poster } from '../view/poster.ts';
import { Game } from './game.ts';
import { starRow } from './star-row.ts';
import { Storage, type Settings } from './storage.ts';

const SETTINGS = ['music', 'effects', 'relaxed'] as const satisfies readonly (keyof Settings)[];

/** Sharper than this costs frame rate and is hard to see (ARCHITECTURE section 5). */
const MOST_PIXELS = 2;

/** Canvas pixels across the picture on an animal's button. */
const PICTURE = 128;

/** Buttons can change place when a level opens. For this many milliseconds, a tap belongs to the one before. */
const SETTLE = 500;

/**
 * The start screen, and moving between it and the levels. The address says where the player is:
 * `#3` is level 3, and nothing is the start screen. So the browser's Back button leaves a level.
 */
export class App {
  private readonly storage = new Storage();
  private readonly sound = new Sound(this.storage.settings);
  private readonly start = byId('start', HTMLElement);
  private readonly stage = byId('game', HTMLElement);
  private readonly picture = byId('poster', HTMLCanvasElement);
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private game: Game | undefined;
  /** Index of the level being played, or the last one that was. */
  private level = 0;
  /** On the way back to the start screen. The browser takes a moment, and a second tap must not go back twice. */
  private leaving = false;
  private opened = 0;
  private clock = 0;

  constructor() {
    for (const name of SETTINGS) {
      const box = byId(name, HTMLInputElement);
      box.addEventListener('change', () => {
        this.set({ [name]: box.checked });
      });
    }
    this.offerThemes();
    this.showSettings();
    for (const type of ['pointerup', 'click', 'keydown']) {
      window.addEventListener(type, () => {
        this.sound.wake();
      });
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.sound.hush();
      else this.sound.unhush();
    });
    const actions: Record<string, () => void> = {
      play: () => {
        this.goTo(Math.max(0, this.next));
      },
      next: () => {
        this.goTo(this.level + 1);
      },
      // One switch for all sound during a level. The start screen has one for each kind.
      sound: () => {
        const { music, effects } = this.storage.settings;
        const on = !music && !effects;
        this.set({ music: on, effects: on });
      },
      levels: () => {
        this.leave();
      },
      'all-levels': () => {
        this.leave();
      },
      'show-me': () => {
        this.open(this.level, true);
      },
      'show-again': () => {
        this.open(this.level, true);
      },
      'let-me-try': () => {
        if (performance.now() - this.opened > SETTLE) this.open(this.level);
      },
      'try-it': () => {
        this.open(this.level);
      },
    };
    for (const [id, act] of Object.entries(actions))
      byId(id, HTMLButtonElement).addEventListener('click', act);
    window.addEventListener('popstate', () => {
      this.leaving = false;
      this.route();
    });
    // Stars earned in another tab.
    window.addEventListener('storage', () => {
      this.storage.reload();
      this.showSettings();
      if (!this.game) this.list();
    });
    this.route();
  }

  /** Draws one frame, `seconds` after the last. */
  frame(seconds: number): void {
    if (this.game) this.game.frame(seconds);
    else this.draw(seconds);
  }

  /** The first level without a star, or -1 when there is none. */
  private get next(): number {
    return LEVELS.findIndex((_, i) => this.storage.starsFor(i) === 0);
  }

  private get theme(): Theme {
    return THEMES[this.storage.settings.theme];
  }

  /** One button for each animal, with its picture. */
  private offerThemes(): void {
    const choices = THEME_IDS.map((id) => {
      const { animal, words } = THEMES[id];
      const label = document.createElement('label');
      const button = document.createElement('input');
      const picture = document.createElement('canvas');
      button.type = 'radio';
      button.name = 'theme';
      button.value = id;
      button.addEventListener('change', () => {
        this.set({ theme: id });
        this.list();
      });
      picture.width = picture.height = PICTURE;
      const g = picture.getContext('2d');
      g?.setTransform(PICTURE / 21, 0, 0, PICTURE / 21, PICTURE * 0.46, PICTURE * 0.9);
      if (g) figure(g, animal, { state: 'walk', t: 2, fin: animal.colors[0] });
      label.append(button, picture, words.many);
      return label;
    });
    byId('themes', HTMLFieldSetElement).append(...choices);
  }

  private set(change: Partial<Settings>): void {
    this.storage.set(change);
    this.showSettings();
  }

  /** Brings the switches and the sound into line with what is remembered. */
  private showSettings(): void {
    const { settings } = this.storage;
    for (const name of SETTINGS) byId(name, HTMLInputElement).checked = settings[name];
    for (const choice of document.querySelectorAll<HTMLInputElement>('[name="theme"]'))
      choice.checked = choice.value === settings.theme;
    // A level keeps its look to the end, even if the choice changes in another tab.
    if (!this.game) this.dress();
    this.sound.music = settings.music;
    this.sound.effects = settings.effects;
    byId('sound', HTMLButtonElement).setAttribute('aria-pressed', String(settings.music || settings.effects));
  }

  /** Gives the page the colours, words and music of the animal chosen. The start screen has the first world's tune. */
  private dress(world = 0): void {
    const { id, tunes, words } = this.theme;
    document.body.dataset.theme = id;
    document.title = words.title;
    byId('name', HTMLHeadingElement).textContent = words.title;
    byId('tagline', HTMLParagraphElement).textContent = words.tagline;
    this.sound.play(tunes[world]);
  }

  /** Shows whatever the address says. */
  private route(): void {
    const level = Number(location.hash.slice(1)) - 1;
    if (level in LEVELS) this.open(level);
    else {
      // An address that is not a level is tidied away.
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      this.menu();
    }
  }

  private goTo(level: number): void {
    // One step back from any level is the start screen, however many were played.
    if (this.game) history.replaceState(history.state, '', `#${level + 1}`);
    else history.pushState({ fromStart: true }, '', `#${level + 1}`);
    this.open(level);
  }

  private leave(): void {
    if (this.leaving || !this.game) return;
    const { fromStart } = (history.state ?? {}) as { fromStart?: boolean };
    if (fromStart) {
      this.leaving = true;
      history.back();
    } else {
      history.replaceState(null, '', location.pathname + location.search);
      this.menu();
    }
  }

  private open(index: number, show = false): void {
    this.game?.dispose();
    this.level = index;
    this.opened = performance.now();
    this.start.hidden = true;
    // Before the game is made, because it measures the space it has.
    this.stage.hidden = false;
    this.stage.scrollTop = 0;
    this.dress(LEVELS[index].world);
    const { theme } = this;
    const { name, tip } = theme.words.levels[index];
    this.game = new Game(
      { ...LEVELS[index], name, tip },
      {
        theme,
        scene: theme.scenes[index],
        title: `${index + 1}. ${name}`,
        last: index === LEVELS.length - 1,
        relaxed: this.storage.settings.relaxed,
        sound: this.sound,
        show,
        won: (stars) => {
          this.storage.won(index, stars);
        },
      },
    );
    window.grunionRun = this.game;
  }

  private menu(): void {
    const played = this.game !== undefined;
    this.game?.dispose();
    this.game = undefined;
    this.stage.hidden = true;
    this.start.hidden = false;
    this.dress();
    this.list();
    if (played) document.querySelector<HTMLElement>(`[data-level="${this.level}"]`)?.focus();
  }

  private list(): void {
    const { next } = this;
    const { words } = this.theme;
    const worlds = words.worlds.map((name, world) => {
      const section = document.createElement('section');
      const heading = document.createElement('h2');
      const list = document.createElement('ol');
      section.className = `world-${world}`;
      heading.textContent = name;
      LEVELS.forEach((level, i) => {
        if (level.world !== world) return;
        const item = document.createElement('li');
        const button = document.createElement('button');
        const number = document.createElement('b');
        const title = document.createElement('span');
        button.type = 'button';
        button.dataset.level = String(i);
        number.textContent = String(i + 1);
        title.textContent = words.levels[i].name;
        button.append(number, title);
        if (i === next) {
          const mark = document.createElement('i');
          mark.textContent = 'Next';
          button.append(mark);
        }
        button.append(starRow(this.storage.starsFor(i)));
        button.addEventListener('click', () => {
          this.goTo(i);
        });
        item.append(button);
        list.append(item);
      });
      section.append(heading, list);
      return section;
    });
    byId('worlds', HTMLDivElement).replaceChildren(...worlds);
    byId('play', HTMLButtonElement).textContent = next > 0 ? `Play level ${next + 1}` : 'Play';
  }

  private draw(seconds: number): void {
    const { picture } = this;
    const { clientWidth: w, clientHeight: h } = picture;
    const g = picture.getContext('2d');
    if (!g || w === 0) return;
    const pixels = Math.min(MOST_PIXELS, window.devicePixelRatio || 1);
    const [across, down] = [Math.round(w * pixels), Math.round(h * pixels)];
    if (picture.width !== across || picture.height !== down) {
      picture.width = across;
      picture.height = down;
    }
    this.clock += seconds * TICKS;
    g.setTransform(pixels, 0, 0, pixels, 0, 0);
    poster(g, this.theme, w, h, this.still ? 10 : this.clock);
  }
}
