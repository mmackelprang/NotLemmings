import type { Tool } from './jobs.ts';

/** More movement than this many pixels is a drag, not a tap (SPEC section 5). */
const DRAG = 12;

/** The Grunion a press has fixed on, and the job it will get. */
export interface Lock {
  id: number;
  tool: Tool;
}

export interface Aiming {
  /** Who would take the chosen job at this point. */
  at(x: number, y: number): Lock | undefined;
  tap(lock: Lock, x: number, y: number): void;
  drag(dx: number): void;
  /** A finger or button has gone down. */
  press(): void;
}

interface Press {
  startX: number;
  startY: number;
  x: number;
  dragging: boolean;
  lock: Lock | undefined;
}

/**
 * Turns fingers and mice into taps and drags. Each finger is followed on its own, so a thumb
 * resting on the beach does not stop another finger from tapping.
 */
export class Pointer {
  private readonly presses = new Map<number, Press>();
  private hover: { x: number; y: number } | undefined;
  private readonly aiming: Aiming;

  constructor(canvas: HTMLCanvasElement, signal: AbortSignal, aiming: Aiming) {
    this.aiming = aiming;
    const on = (type: keyof HTMLElementEventMap, act: (e: PointerEvent) => void): void => {
      canvas.addEventListener(
        type,
        (e) => {
          act(e as PointerEvent);
        },
        { signal },
      );
    };
    on('pointerdown', (e) => {
      if (e.button !== 0) return;
      aiming.press();
      const { offsetX: x, offsetY: y } = e;
      // Lock on now, so a walker cannot slip away between finger down and finger up.
      this.presses.set(e.pointerId, { startX: x, startY: y, x, dragging: false, lock: aiming.at(x, y) });
      canvas.setPointerCapture(e.pointerId);
    });
    on('pointermove', (e) => {
      if (e.pointerType === 'mouse') this.hover = { x: e.offsetX, y: e.offsetY };
      const press = this.presses.get(e.pointerId);
      if (!press) return;
      const moved = Math.hypot(e.offsetX - press.startX, e.offsetY - press.startY);
      // One finger moves the view. A second one would only fight with it.
      if (moved > DRAG && !this.dragging) press.dragging = true;
      if (moved > DRAG) press.lock = undefined;
      if (press.dragging) aiming.drag(e.offsetX - press.x);
      press.x = e.offsetX;
    });
    on('pointerup', (e) => {
      const press = this.presses.get(e.pointerId);
      this.presses.delete(e.pointerId);
      if (press?.lock) aiming.tap(press.lock, e.offsetX, e.offsetY);
    });
    const forget = (e: PointerEvent): void => {
      this.presses.delete(e.pointerId);
    };
    on('pointercancel', forget);
    on('lostpointercapture', forget);
    on('pointerleave', () => {
      this.hover = undefined;
    });
  }

  /** Who to ring: the latest one locked on, or else the one under the mouse. */
  get target(): Lock | undefined {
    if (this.presses.size > 0) return [...this.presses.values()].filter(({ lock }) => lock).at(-1)?.lock;
    return this.hover && this.aiming.at(this.hover.x, this.hover.y);
  }

  /** A finger or button is down on the beach. */
  get busy(): boolean {
    return this.presses.size > 0;
  }

  /** The mouse is no longer in charge, until it moves again. */
  rest(): void {
    this.hover = undefined;
  }

  /** Forgets taps that have begun, because time has jumped and those they fixed on have moved. */
  cancel(): void {
    for (const press of this.presses.values()) press.lock = undefined;
  }

  private get dragging(): boolean {
    return [...this.presses.values()].some((press) => press.dragging);
  }
}
