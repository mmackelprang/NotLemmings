import { FINS, grunion, gull, jobIcon, pool, type Ctx } from './art.ts';
import { LEVELS, WORLDS } from './levels.ts';
import { Planner, Sim, TICKS, stars, type Command, type Job, type Grunion } from './sim.ts';
import { Sound } from './sound.ts';
import { View, sand, sea } from './view.ts';

type Tool = Job | 'free';
const JOBS: Record<Tool, [name: string, what: string]> = {
  tunnel: ['Tunnel', 'Digs sideways through the next soft wall'],
  dig: ['Dig', 'Digs straight down'],
  slope: ['Slope', 'Digs a ramp downhill'],
  stairs: ['Stairs', 'Lays twelve driftwood planks as a staircase'],
  guard: ['Guard', 'Holds up a surfboard and turns everyone back'],
  suckers: ['Suckers', 'Climbs straight up walls, for good'],
  balloon: ['Balloon', 'Floats down gently from any height'],
  sneeze: ['Sneeze', 'Blows a round hole, and drifts off in a bubble'],
  free: ['Let go', 'Sends a guard walking again'],
};
const ORDER = Object.keys(JOBS) as Tool[];

interface Saved { stars: number[]; music: boolean; effects: boolean; relaxed: boolean }
interface Hot { snapshot?(f: () => unknown): void; ready?(f: (d: Resume) => void): void; data?: Resume }
interface Resume { level?: number; log?: Command[]; tick?: number }

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const KEY = 'grunion-run-1';
const saved: Saved = { stars: [], music: true, effects: true, relaxed: false };
try { Object.assign(saved, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* private window: play without saving */ }
const save = (): void => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* as above */ } };

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sound = new Sound();
sound.music = saved.music;
sound.effects = saved.effects;

const stage = $<HTMLCanvasElement>('stage');
const g = stage.getContext('2d')!;
let W = 0, H = 0, dpr = 1;

let index = -1;
let sim: Sim | null = null;
let view: View | null = null;
let log: Command[] = [];
let plan: Planner | null = null; // set while "Show me" is playing
let tool: Tool = 'tunnel';
let paused = false;
let fast = false;
let ended = false;
let target: Grunion | undefined;
let ticker = 0;
let owed = 0;
let before = 0;

// ---------- Menu ----------

function starRow(n: number): string {
  return `<span class="stars" role="img" aria-label="${n} of 3 stars">${[0, 1, 2].map((i) => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}"><path d="M12 2l3 6.6 7 .8-5.2 4.8 1.4 7-6.2-3.5-6.2 3.5 1.4-7L2 9.4l7-.8z"/></svg>`).join('')}</span>`;
}

function menu(): void {
  const next = LEVELS.findIndex((_, i) => !saved.stars[i]);
  $('worlds').innerHTML = WORLDS.map((name, w) => `<section class="world w${w}"><h2>${name}</h2><ol>${LEVELS.map((l, i) => l.world !== w ? '' :
    `<li><button class="level${i === next ? ' next' : ''}" data-level="${i}"><b>${i + 1}</b><span>${l.name}</span>${starRow(saved.stars[i] ?? 0)}</button></li>`).join('')}</ol></section>`).join('');
  $('play').textContent = next > 0 ? `Play level ${next + 1}` : 'Play';
  $('play').dataset.level = String(Math.max(0, next));
}

function goMenu(): void {
  sim = null;
  view = null;
  index = -1;
  document.body.className = 'menu';
  $('result').hidden = true;
  menu();
  sound.play(0);
}

// ---------- Playing ----------

function start(i: number, show = false, resume?: Resume): void {
  index = i;
  const level = LEVELS[i];
  sim = new Sim(level, saved.relaxed && !show);
  view = new View(level);
  log = [];
  plan = show ? new Planner() : null;
  paused = ended = false;
  fast = false;
  target = undefined;
  owed = 0;
  tool = ORDER.find((j) => j !== 'free' && level.jobs[j]) ?? 'tunnel';
  document.body.className = show ? 'game show' : 'game';
  $('result').hidden = true;
  $('title').textContent = `${i + 1}. ${level.name}`;
  $('tip').textContent = show ? 'Watch how it can be done. There are other ways too!' : level.tip;
  $('tip').hidden = false;
  dock();
  size();
  view.lookAt(level.spawn.x + level.spawn.dir * 90, W);
  sound.play(level.world);
  if (resume?.log && resume.tick) {
    log = resume.log;
    replay(resume.tick);
    paused = true;
  }
  hud();
}

function dock(): void {
  const level = LEVELS[index];
  const tools = ORDER.filter((j) => (j === 'free' ? level.jobs.guard : level.jobs[j]));
  $('jobs').innerHTML = tools.map((j, k) => `<button class="job" data-job="${j}" title="${JOBS[j][1]} (key ${k + 1})"><canvas width="112" height="112"></canvas><span>${JOBS[j][0]}</span><i></i></button>`).join('');
}

function icons(): void {
  for (const b of document.querySelectorAll<HTMLButtonElement>('.job')) {
    const c = b.firstElementChild as HTMLCanvasElement, q = c.getContext('2d')!;
    const job = b.dataset.job as Tool, on = job === tool;
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.clearRect(0, 0, 112, 112);
    const k = job === 'balloon' ? 2.7 : 5;
    q.setTransform(k, 0, 0, k, 50, 104);
    jobIcon(q, job, FINS[ORDER.indexOf(job) % FINS.length], on && !still ? ticker : 8);
  }
}

function hud(): void {
  if (!sim) return;
  const l = sim.level;
  $('home').textContent = `${sim.home}/${l.goal}`;
  $('home').parentElement!.classList.toggle('met', sim.home >= l.goal);
  $('out').textContent = String(l.count - sim.home - sim.gone);
  const s = Math.ceil(sim.secondsLeft);
  $('time').textContent = sim.relaxed ? 'No rush' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  $('pace').textContent = String(sim.pace);
  for (const b of document.querySelectorAll<HTMLButtonElement>('.job')) {
    const j = b.dataset.job as Tool;
    const n = j === 'free' ? sim.crowd.filter((c) => c.state === 'guard').length : sim.left[j];
    b.lastElementChild!.textContent = String(n);
    b.classList.toggle('none', n === 0);
    b.setAttribute('aria-pressed', String(j === tool));
    b.setAttribute('aria-label', `${JOBS[j][0]}, ${n} left. ${JOBS[j][1]}`);
  }
  $('pause').setAttribute('aria-pressed', String(paused));
  $('pause').querySelector('span')!.textContent = paused ? 'Go' : 'Pause';
  $('fast').setAttribute('aria-pressed', String(fast));
  const all = $('wake');
  all.querySelector('span')!.textContent = all.dataset.sure ? 'Sure?' : sim.home >= l.goal ? 'Finish' : 'Give up';
  all.classList.toggle('ready', sim.home >= l.goal);
}

function command(c: Command): void {
  if (!sim || ended || plan) return;
  log.push(c);
  sim.run(c);
  drain();
  hud();
}

function drain(): void {
  if (!sim || !view) return;
  sound.react(sim.events);
  view.react(sim.events);
  sim.events = [];
}

/** Rebuild the level from its commands. This is how rewind works. */
function replay(to: number): void {
  if (!sim) return;
  const fresh = new Sim(sim.level, sim.relaxed);
  log = log.filter((c) => c.t < to);
  let i = 0;
  while (fresh.tick < to && !fresh.over) {
    while (log[i]?.t === fresh.tick) fresh.run(log[i++]);
    fresh.step();
  }
  fresh.events = [];
  sim = fresh;
  target = undefined;
}

function rewind(seconds: number): void {
  if (!sim || plan) return;
  replay(Math.max(0, sim.tick - seconds * TICKS));
  ended = false;
  $('result').hidden = true;
  hud();
}

function finish(): void {
  if (!sim) return;
  ended = true;
  const n = stars(sim), l = sim.level, last = index === LEVELS.length - 1;
  if (plan) {
    $('verdict').textContent = 'Your turn!';
    $('score').textContent = `That way saved ${sim.home} of ${l.count}. Can you find a different one?`;
    $('won').innerHTML = '';
  } else {
    if (n > (saved.stars[index] ?? 0)) { saved.stars[index] = n; save(); }
    $('verdict').textContent = n === 3 ? (sim.home === l.count ? 'Every single one!' : 'As good as it gets!') : n ? 'Splash!' : 'So close!';
    $('score').textContent = n ? `${sim.home} of ${l.count} are safe in the tide pool.` : `${sim.home} made it to the pool. You need ${l.goal}.`;
    $('won').innerHTML = starRow(n);
    sound.fanfare(n > 0);
  }
  $('next').hidden = !n || last || !!plan;
  $('back10').hidden = n > 0 || !!plan;
  $('again').textContent = plan ? 'Try it' : 'Play again';
  $('result').hidden = false;
  ($('next').hidden ? $('again') : $('next')).focus();
}

function nearest(px: number, py: number): Grunion | undefined {
  if (!sim || !view || plan || ended) return undefined;
  const x = px / view.scale + view.camera, y = (py - view.top(H)) / view.scale + 7;
  const reach = Math.max(16, 34 / view.scale);
  let best: Grunion | undefined, bestD = reach;
  for (const c of sim.crowd) {
    if (!sim.can(c, tool)) continue;
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestD) { best = c; bestD = d; }
  }
  return best;
}

let press: { x: number; y: number; from: number; moved: boolean; who?: Grunion } | null = null;
stage.addEventListener('pointerdown', (e) => {
  sound.wake();
  if (press) return;
  const x = e.offsetX, y = e.offsetY;
  // Lock on now, so a walker cannot slip away between finger down and finger up.
  target = nearest(x, y);
  press = { x, y, from: x, moved: false, who: target };
  try { stage.setPointerCapture(e.pointerId); } catch { /* fine without it */ }
});
stage.addEventListener('pointermove', (e) => {
  if (!press) { if (e.pointerType === 'mouse') hover = [e.offsetX, e.offsetY]; return; }
  if (Math.abs(e.offsetX - press.from) > 12) press.moved = true;
  if (press.moved && view) { view.pan(-(e.offsetX - press.x) / view.scale, W); target = undefined; }
  press.x = e.offsetX;
});
const release = (e: PointerEvent): void => {
  if (!press) return;
  const who = press.who;
  if (e.type === 'pointerup' && !press.moved && who && sim?.can(who, tool)) command({ t: sim.tick, do: 'job', id: who.id, job: tool });
  press = null;
  target = undefined;
};
stage.addEventListener('pointerup', release);
stage.addEventListener('pointercancel', release);
let hover: [number, number] | null = null;
stage.addEventListener('pointerleave', () => { hover = null; });

function pick(j: Tool): void { tool = j; hud(); }
function togglePause(): void { paused = !paused; hud(); }
function toggleFast(): void { fast = !fast; hud(); }
function pace(by: number): void { if (sim) command({ t: sim.tick, do: 'pace', value: sim.pace + by }); }
let sureTimer = 0;
function wakeAll(): void {
  if (!sim || ended) return;
  const b = $('wake');
  if (!b.dataset.sure && sim.home < sim.level.goal) {
    b.dataset.sure = '1';
    clearTimeout(sureTimer);
    sureTimer = window.setTimeout(() => { delete b.dataset.sure; hud(); }, 2500);
    return hud();
  }
  delete b.dataset.sure;
  paused = false;
  command({ t: sim.tick, do: 'wake' });
}

const clicks: Record<string, () => void> = {
  pause: togglePause, fast: toggleFast, rewind: () => rewind(5), wake: wakeAll,
  slower: () => pace(-10), faster: () => pace(10), menu: goMenu,
  again: () => start(index), next: () => start(index + 1), show: () => start(index, true), showme: () => start(index, true),
  back10: () => rewind(10), levels: goMenu, stopshow: () => start(index), tip: () => { $('tip').hidden = true; },
};
document.addEventListener('click', (e) => {
  sound.wake();
  const b = (e.target as Element).closest<HTMLElement>('button');
  if (!b) return;
  if (b.dataset.level) start(Number(b.dataset.level));
  else if (b.dataset.job) pick(b.dataset.job as Tool);
  else clicks[b.id]?.();
});
for (const k of ['music', 'effects', 'relaxed'] as const) {
  const box = $<HTMLInputElement>(k);
  box.checked = saved[k];
  box.addEventListener('change', () => {
    saved[k] = box.checked;
    sound.music = saved.music;
    sound.effects = saved.effects;
    save();
  });
}
addEventListener('keydown', (e) => {
  if (!sim || !$('result').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
  const n = Number(e.key);
  const jobs = document.querySelectorAll<HTMLButtonElement>('.job');
  if (n && jobs[n - 1]) pick(jobs[n - 1].dataset.job as Tool);
  else if (e.key === ' ' || e.key === 'p') togglePause();
  else if (e.key === 'f') toggleFast();
  else if (e.key === 'z') rewind(5);
  else if (e.key === 'ArrowLeft') view?.pan(-40, W);
  else if (e.key === 'ArrowRight') view?.pan(40, W);
  else return;
  e.preventDefault();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (sim && !ended) paused = true; sound.hush(); hud(); } else sound.wake();
});

// ---------- Drawing ----------

const poster = $<HTMLCanvasElement>('poster');
const pg = poster.getContext('2d')!;
function size(): void {
  dpr = Math.min(2, devicePixelRatio || 1);
  for (const c of [stage, poster]) {
    const w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) continue;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    if (c === stage) { W = w; H = h; view?.resize(w, h); }
  }
}
new ResizeObserver(size).observe(stage);
new ResizeObserver(size).observe(poster);

function drawPoster(q: Ctx): void {
  const w = poster.clientWidth, h = poster.clientHeight;
  if (!w) return;
  const t = still ? 10 : ticker;
  q.setTransform(dpr, 0, 0, dpr, 0, 0);
  q.clearRect(0, 0, w, h);
  const ground = (x: number): number => h * 0.86 - Math.sin((x / w) * Math.PI) * h * 0.11;
  sea(q, w, h * 0.5, h, w * 0.66, t);
  const r = Math.min(w, h) * 0.075, mx = w * 0.66, my = h * 0.4;
  const halo = q.createRadialGradient(mx, my, r * 0.7, mx, my, r * 3.4);
  halo.addColorStop(0, '#fff3c455'); halo.addColorStop(1, '#fff3c400');
  q.fillStyle = halo; q.fillRect(mx - r * 4, my - r * 4, r * 8, r * 8);
  q.fillStyle = '#fff3c4'; q.beginPath(); q.arc(mx, my, r, 0, 7); q.fill();
  const k = Math.min(h / 85, w / 125);
  const put = (x: number, y: number, s: number, f: () => void): void => { q.save(); q.translate(x, y); q.scale(s, s); f(); q.restore(); };
  put(w * 0.84, ground(w * 0.84) + 2, k * 0.85, () => pool(q, t));
  // The beach
  q.save();
  q.beginPath(); q.moveTo(0, h);
  for (let x = 0; x <= w + 8; x += 8) q.lineTo(x, ground(x));
  q.lineTo(w, h); q.clip();
  q.translate(0, h * 0.7); q.scale(2, 2);
  sand(q, w / 2 + 20);
  q.restore();
  q.strokeStyle = '#ffeec4'; q.lineWidth = 6; q.lineCap = 'round';
  q.beginPath(); for (let x = -8; x <= w + 8; x += 8) q.lineTo(x, ground(x)); q.stroke();
  put(w * 0.16, h * 0.5, k * 0.6, () => gull(q, t));
  const from = w * 0.06, span = w * 0.66;
  for (let i = 0; i < 5; i++) {
    const x = from + ((i * span) / 5 + t * 0.14 * k) % span;
    put(x, ground(x) - 1, k * (1 + (i % 2) * 0.12), () => grunion(q, { state: 'walk', t: t * 0.6 + i * 11, fin: FINS[i], eager: i === 2 }));
  }
  put(w * 0.45, h * 0.62 + Math.sin(t * 0.03) * h * 0.03, k * 0.62, () => grunion(q, { state: 'fall', t, fin: FINS[5], floating: true }));
}

function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - before) / 1000);
  before = now;
  ticker += dt * TICKS;
  if (!sim || !view) return drawPoster(pg);
  if (!paused && !ended) {
    owed += dt * TICKS * (fast ? 4 : 1);
    while (owed >= 1 && !sim.over) {
      owed--;
      const c = plan?.next(sim);
      if (c) { if (c.do === 'job') tool = c.job; sim.run(c); }
      sim.step();
    }
    drain();
    hud();
    // "Show me" stops once everyone who can get home has.
    if (sim.over || (plan && plan.stepIndex === sim.level.plan.length && sim.home >= sim.level.goal && sim.out === sim.crowd.filter((c) => c.state === 'guard').length && sim.spawned === sim.level.count)) finish();
  }
  const t = press ? target : hover ? nearest(hover[0], hover[1]) : undefined;
  stage.style.cursor = t ? 'pointer' : 'grab';
  view.draw(g, W, H, dpr, sim, ticker, t, still);
  if (Math.floor(ticker) % 3 === 0) icons();
}

function boot(r: Resume = {}): void {
  goMenu();
  if (typeof r.level === 'number' && LEVELS[r.level]) start(r.level, false, r);
  size();
  requestAnimationFrame(frame);
}
const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;
hot?.snapshot?.(() => (sim && !ended && !plan ? { level: index, log, tick: sim.tick } : {}));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
