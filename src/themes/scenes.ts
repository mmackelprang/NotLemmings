// The background of each level: a landmark far off, and things that go by. In playing order. No two levels
// of one animal have the same landmark.
import * as land from '../view/landmarks.ts';
import * as go from '../view/movers.ts';
import type { Scene } from '../view/scenery.ts';

/** `at` is how far across the page the landmark stands, from 0 to 1. `size` 1 is about a third of the page high. */
const scene = (landmark: land.Landmark, at: number, size: number, ...movers: go.Mover[]): Scene => ({
  landmark,
  at,
  size,
  movers,
});

export const GRUNION_SCENES: readonly Scene[] = [
  scene(land.lighthouse, 0.7, 1, go.shootingStars),
  scene(land.tallShip, 0.3, 1, go.leapers),
  scene(land.jetty, 0.72, 0.8, go.whale),
  scene(land.wreck, 0.62, 0.95, go.birds),

  scene(land.seaGarden, 0.68, 0.95, go.jellies),
  scene(land.shell, 0.34, 0.9, go.fireflies),
  scene(land.arch, 0.42, 1, go.leapers),
  scene(land.spires, 0.4, 1, go.jellies, go.shootingStars),

  scene(land.wheel, 0.7, 1.1, go.balloons),
  scene(land.windmill, 0.32, 1, go.kites),
  scene(land.rainbow, 0.55, 1.15, go.boats),
  scene(land.huts, 0.2, 0.85, go.fireflies, go.whale),

  scene(land.harbour, 0.36, 0.9, go.boats),
  scene(land.bridge, 0.52, 1, go.birds),
  scene(land.stilts, 0.68, 0.95, go.boats, go.birds),
  scene(land.balance, 0.3, 0.95, go.kites),

  scene(land.smoking, 0.3, 1.05, go.boats, go.birds),
  scene(land.waterfall, 0.34, 1.05, go.birds),
  scene(land.boulderNest, 0.7, 1, go.birds, go.leapers),
  scene(land.pools, 0.5, 0.95, go.whale, go.shootingStars),
];

export const DODO_SCENES: readonly Scene[] = [
  scene(land.tallShip, 0.7, 0.95, go.birds),
  scene(land.stilts, 0.34, 0.95, go.boats),
  scene(land.oasis, 0.7, 1, go.leapers),
  scene(land.wreck, 0.36, 0.95, go.whale),

  scene(land.greatTree, 0.68, 1.15, go.fireflies),
  scene(land.treehouse, 0.34, 1.15, go.butterflies),
  scene(land.giantFlowers, 0.42, 1.05, go.butterflies, go.petals),
  scene(land.spires, 0.42, 1.1, go.birds),

  scene(land.smoking, 0.68, 1.15, go.embers),
  scene(land.boulderNest, 0.5, 1, go.birds, go.embers),
  scene(land.balance, 0.62, 1, go.embers),
  scene(land.arch, 0.26, 1, go.whale, go.embers),

  scene(land.waterfall, 0.66, 1.15, go.petals),
  scene(land.rainbow, 0.45, 1.2, go.butterflies),
  scene(land.bridge, 0.52, 1.05, go.birds),
  scene(land.shell, 0.68, 0.95, go.leapers, go.petals),

  scene(land.pools, 0.36, 1, go.birds),
  scene(land.longNecks, 0.66, 1, go.balloons),
  scene(land.huts, 0.36, 0.95, go.fireflies),
  scene(land.mesa, 0.6, 1, go.embers, go.birds),
];

export const MEERKAT_SCENES: readonly Scene[] = [
  scene(land.baobab, 0.7, 1.1, go.birds),
  scene(land.longNecks, 0.34, 1, go.petals),
  scene(land.windPump, 0.7, 1, go.herd),
  scene(land.huts, 0.36, 0.9, go.butterflies),

  scene(land.arch, 0.66, 1.05, go.dustDevils),
  scene(land.oasis, 0.34, 1, go.birds),
  scene(land.mesa, 0.42, 1.05, go.balloons),
  scene(land.spires, 0.4, 1, go.dustDevils, go.shootingStars),

  scene(land.balance, 0.68, 1.05, go.kites),
  scene(land.boulderNest, 0.34, 1, go.birds),
  scene(land.windmill, 0.66, 1, go.petals),
  scene(land.harbour, 0.24, 0.9, go.shootingStars, go.birds),

  scene(land.greatTree, 0.66, 1.1, go.herd),
  scene(land.wheel, 0.34, 1.1, go.balloons),
  scene(land.treehouse, 0.68, 1.1, go.fireflies),
  scene(land.rainbow, 0.48, 1.15, go.herd),

  scene(land.bridge, 0.52, 1.1, go.birds),
  scene(land.waterfall, 0.66, 1.1, go.butterflies),
  scene(land.smoking, 0.36, 1.05, go.dustDevils),
  scene(land.pools, 0.6, 1, go.kites, go.birds),
];
