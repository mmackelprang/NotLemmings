/** One sound, `at` seconds from now. Everything heard in the game is a list of these. */
export type Note =
  | {
      kind: 'tone';
      at: number;
      long: number;
      loud: number;
      /** In hertz. */
      pitch: number;
      /** Glides to this pitch. */
      to?: number;
      wave: 'sine' | 'triangle';
    }
  /** A soft rush of air around a pitch. */
  | { kind: 'hiss'; at: number; long: number; loud: number; pitch: number };

export function tone(
  pitch: number,
  at: number,
  long: number,
  loud: number,
  wave: 'sine' | 'triangle' = 'sine',
  to?: number,
): Note {
  return { kind: 'tone', at, long, loud, pitch, wave, ...(to === undefined ? {} : { to }) };
}

export function hiss(at: number, long: number, loud: number, pitch: number): Note {
  return { kind: 'hiss', at, long, loud, pitch };
}
