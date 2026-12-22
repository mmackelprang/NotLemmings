import { byId } from './dom.ts';
import { LEVELS } from './levels/index.ts';
import { Session } from './session/session.ts';
import { View } from './view/view.ts';

byId('build', HTMLParagraphElement).textContent = `Preview ${__COMMIT__}`;

const canvas = byId('beach', HTMLCanvasElement);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const session = new Session(LEVELS[0]);
const view = new View(canvas, session.level, still);
new ResizeObserver(() => {
  view.resize();
}).observe(canvas);

let before = performance.now();
function frame(now: number): void {
  const seconds = Math.max(0, now - before) / 1000;
  before = now;
  session.advance(seconds);
  view.react(session.takeEvents());
  view.draw(session.sim, seconds);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/** Lets browser tests look inside and move time on. The game itself does not use it. */
export interface Inside {
  session: Session;
  view: View;
}
declare global {
  interface Window {
    grunionRun: Inside;
  }
}
window.grunionRun = { session, view };
