import { DODOS } from './dodos.ts';
import { GRUNIONS } from './grunions.ts';
import { MEERKATS } from './meerkats.ts';
import type { Theme, ThemeId } from './theme.ts';

export const THEMES: Readonly<Record<ThemeId, Theme>> = {
  grunions: GRUNIONS,
  dodos: DODOS,
  meerkats: MEERKATS,
};
