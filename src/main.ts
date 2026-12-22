import { byId } from './dom.ts';
import { App } from './ui/app.ts';
import type { Game } from './ui/game.ts';

byId('build', HTMLParagraphElement).textContent = `Preview ${__COMMIT__}`;

const app = new App();

let before = performance.now();
function frame(now: number): void {
  const seconds = Math.max(0, now - before) / 1000;
  before = now;
  app.frame(seconds);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

declare global {
  interface Window {
    /** The level being played, so browser tests can look inside. The game itself does not use it. */
    grunionRun: Game;
  }
}
