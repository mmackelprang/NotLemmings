import { byId } from './dom.ts';
import { LEVELS } from './levels/index.ts';
import { Game } from './ui/game.ts';

byId('build', HTMLParagraphElement).textContent = `Preview ${__COMMIT__}`;

// The start screen comes in task 4.4. Until then, the game opens on the first level.
const game = new Game(LEVELS[0], `1. ${LEVELS[0].name}`);

let before = performance.now();
function frame(now: number): void {
  const seconds = Math.max(0, now - before) / 1000;
  before = now;
  game.frame(seconds);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

declare global {
  interface Window {
    /** Lets browser tests look inside. The game itself does not use it. */
    grunionRun: Game;
  }
}
window.grunionRun = game;
