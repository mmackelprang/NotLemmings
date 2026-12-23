import { THEME_IDS, type ThemeId } from '../themes/theme.ts';

/** What is remembered on this device. Nothing else is kept, and nothing leaves it (SPEC section 8). */
export interface Saved {
  /** Best result for each level, in playing order. */
  stars: number[];
  /** The "No time limit" setting. */
  relaxed: boolean;
  music: boolean;
  effects: boolean;
  /** Who is walking. */
  theme: ThemeId;
}

export type Settings = Omit<Saved, 'stars'>;

const KEY = 'grunion-run';
/** Raise this when the shape changes, and say here how to read the older one. */
const VERSION = 1;

/** Something saved by a later version of the game. This one cannot read it, and must not replace it. */
function fromLater(): boolean {
  let found: unknown;
  try {
    found = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    // Nonsense is not worth keeping. If storage is blocked, saving will fail by itself.
    return false;
  }
  return typeof found === 'object' && found !== null && 'version' in found && Number(found.version) > VERSION;
}

function read(): Saved {
  const saved: Saved = { stars: [], relaxed: false, music: true, effects: true, theme: 'grunions' };
  try {
    const found: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (typeof found !== 'object' || found === null) return saved;
    const { version, stars, relaxed, music, effects, theme } = found as Record<string, unknown>;
    if (version !== VERSION) return saved;
    if (Array.isArray(stars)) {
      saved.stars = stars.map((n: unknown) => (n === 1 || n === 2 || n === 3 ? n : 0));
    }
    saved.relaxed = relaxed === true;
    saved.music = music !== false;
    saved.effects = effects !== false;
    saved.theme = THEME_IDS.find((id) => id === theme) ?? saved.theme;
  } catch {
    // Storage is blocked or holds nonsense. The game plays all the same.
  }
  return saved;
}

export class Storage {
  private saved = read();

  get settings(): Readonly<Settings> {
    return this.saved;
  }

  starsFor(level: number): number {
    return this.saved.stars.at(level) ?? 0;
  }

  /** Looks again at what is kept. */
  reload(): void {
    this.saved = read();
  }

  /** Keeps the better result. */
  won(level: number, stars: number): void {
    if (stars <= this.starsFor(level)) return;
    this.change((saved) => {
      while (saved.stars.length <= level) saved.stars.push(0);
      saved.stars[level] = Math.max(stars, saved.stars[level]);
    });
  }

  set(settings: Partial<Settings>): void {
    this.change((saved) => Object.assign(saved, settings));
  }

  private change(edit: (saved: Saved) => void): void {
    edit(this.saved);
    try {
      if (fromLater()) return;
      // Another tab may have saved since, so add to what is there now.
      const latest = read();
      edit(latest);
      localStorage.setItem(KEY, JSON.stringify({ version: VERSION, ...latest }));
    } catch {
      // As above: play on without saving.
    }
  }
}
