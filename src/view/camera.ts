import { HEIGHT } from '../sim/index.ts';

/** Never smaller than this many page pixels to a unit, where the height allows. */
const SMALLEST = 1.15;

/** Which part of the level is on screen. The bottom of the world sits on the bottom edge. */
export class Camera {
  /** Page pixels for each unit. */
  scale = 1;
  /** The unit at the left edge. Negative when the level is narrower than the screen. */
  left = 0;
  width = 0;
  height = 0;
  private readonly world: number;
  /** The unit the player wants in the middle. Kept through a turn of the phone, even while it cannot be. */
  private middle = 0;

  constructor(worldWidth: number) {
    this.world = worldWidth;
  }

  /** How many units fit across the screen. */
  get seen(): number {
    return this.width / this.scale;
  }

  /** Where the top of the world is, in page pixels. */
  get top(): number {
    return this.height - HEIGHT * this.scale;
  }

  /** Fits the whole level if it can. On a small screen it zooms in, and the player drags. */
  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    const tall = height / HEIGHT;
    this.scale = Math.max(Math.min(width / this.world, tall), Math.min(tall, SMALLEST));
    this.settle();
  }

  lookAt(x: number): void {
    this.middle = x;
    this.settle();
  }

  /** Moves by some units, stopping at the ends of the level. */
  pan(by: number): void {
    // With the whole level in view there is nowhere to go, so a drag must not change the place.
    if (this.world <= this.seen) return;
    this.lookAt(this.left + this.seen / 2 + by);
    this.middle = this.left + this.seen / 2;
  }

  private settle(): void {
    const spare = this.world - this.seen;
    this.left = spare <= 0 ? spare / 2 : Math.max(0, Math.min(spare, this.middle - this.seen / 2));
  }

  /** The place in the level under a point on the page. */
  toWorld(px: number, py: number): { x: number; y: number } {
    return { x: px / this.scale + this.left, y: (py - this.top) / this.scale };
  }
}
