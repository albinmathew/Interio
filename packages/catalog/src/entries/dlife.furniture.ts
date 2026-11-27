/**
 * The D'Life furniture: wardrobes, a study unit and a shoe cabinet after the owner's flat
 * as its designer fitted it out (`premium/dlife.furniture.ts`).
 */
import type { CatalogEntry } from '@interio/core';
import {
  DLIFE_GLASS_WARDROBE_SLOTS,
  DLIFE_SHOE_SLOTS,
  DLIFE_STUDY_SLOTS,
  DLIFE_WALNUT_WARDROBE_SLOTS,
  DLIFE_WHITE_WARDROBE_SLOTS,
} from '../premium/dlife.furniture';
import { gen, wall } from './helpers';

const WARDROBE_TAGS = ['wardrobe', 'almirah', 'closet', 'built-in', 'loft', 'storage'];

export const DLIFE_FURNITURE_ENTRIES: CatalogEntry[] = [
  ...([1800, 2400] as const).map((w) =>
    gen(`wardrobe.dlife.glass.${w}`, `Glass wardrobe with lights ${(w / 1000).toFixed(1)} m`, 'storage', ['bedroom'], 'dlifeFurnWardrobeGlass', [w, 600, 2850], [...WARDROBE_TAGS, 'glass', 'glass doors', 'led', 'lit', 'walnut'], {
      slots: DLIFE_GLASS_WARDROBE_SLOTS,
    }),
  ),
  ...([1500, 1800] as const).map((w) =>
    gen(`wardrobe.dlife.walnut.${w}`, `Walnut and white wardrobe ${(w / 1000).toFixed(1)} m`, 'storage', ['bedroom'], 'dlifeFurnWardrobeWalnut', [w, 600, 2850], [...WARDROBE_TAGS, 'walnut', 'white', 'drawers'], {
      slots: DLIFE_WALNUT_WARDROBE_SLOTS,
    }),
  ),
  gen('wardrobe.dlife.white.1800', 'White wardrobe with wenge frame 1.8 m', 'storage', ['bedroom'], 'dlifeFurnWardrobeWhite', [1800, 600, 2850], [...WARDROBE_TAGS, 'white', 'wenge', 'drawers'], {
    slots: DLIFE_WHITE_WARDROBE_SLOTS,
  }),
  gen('study.dlife.1500', 'Study desk with wall cupboard', 'office', ['study', 'bedroom'], 'dlifeFurnStudy', [1500, 600, 2100], ['study', 'desk', 'study table', 'writing desk', 'wall cupboard', 'shelves', 'walnut', 'spotlights', 'built-in'], {
    slots: DLIFE_STUDY_SLOTS,
  }),
  gen('shoe.cabinet.floating', 'Floating shoe cabinet', 'storage', ['foyer', 'corridor', 'living'], 'dlifeFurnShoe', [1500, 350, 750], ['shoe cabinet', 'shoe rack', 'shoes', 'floating', 'wall-hung', 'foyer', 'walnut'], {
    slots: DLIFE_SHOE_SLOTS,
    ...wall(150),
  }),
];
