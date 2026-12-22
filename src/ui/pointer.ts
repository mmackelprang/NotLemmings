/** More movement than this many pixels is a drag, not a tap (SPEC section 5). */
const DRAG = 12;

export interface Aiming {
  /** The id of the Grunion that would take the job at this point. */
  at(x: number, y: number): number | undefined;
  tap(id: number): void;
  drag(dx: number): void;
}

interface Press {
  pointer: number;
  startX: number;
  startY: number;
  x: number;
  dragging: boolean;
  locked: number | undefined;
}

/** Turns fingers and mice into taps and drags. */
export class Pointer {
  private press: Press | undefined;
  private hover: { x: number; y: number } | undefined;
  private readonly aiming: Aiming;

  constructor(canvas: HTMLCanvasElement, aiming: Aiming) {
    this.aiming = aiming;
    canvas.addEventListener('pointerdown', (e) => {
      if (this.press || e.button !== 0) return;
      const { offsetX: x, offsetY: y } = e;
      // Lock on now, so a walker cannot slip away between finger down and finger up.
      const locked = aiming.at(x, y);
      this.press = { pointer: e.pointerId, startX: x, startY: y, x, dragging: false, locked };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') this.hover = { x: e.offsetX, y: e.offsetY };
      const press = this.press;
      if (press?.pointer !== e.pointerId) return;
      if (Math.hypot(e.offsetX - press.startX, e.offsetY - press.startY) > DRAG) press.dragging = true;
      if (!press.dragging) return;
      aiming.drag(e.offsetX - press.x);
      press.x = e.offsetX;
    });
    canvas.addEventListener('pointerup', (e) => {
      const press = this.press;
      if (press?.pointer !== e.pointerId) return;
      this.press = undefined;
      if (!press.dragging && press.locked !== undefined) aiming.tap(press.locked);
    });
    canvas.addEventListener('pointercancel', (e) => {
      if (this.press?.pointer === e.pointerId) this.press = undefined;
    });
    canvas.addEventListener('pointerleave', () => {
      this.hover = undefined;
    });
  }

  /** Who to ring: the one locked on, or else the one under the mouse. */
  get target(): number | undefined {
    if (this.press) return this.press.dragging ? undefined : this.press.locked;
    return this.hover && this.aiming.at(this.hover.x, this.hover.y);
  }

  /** Forgets a tap that has begun, because the one it locked on to is no longer the same. */
  cancel(): void {
    if (this.press) this.press.locked = undefined;
  }
}
