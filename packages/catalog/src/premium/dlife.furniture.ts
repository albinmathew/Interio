/**
 * The D'Life furniture: pieces after the owner's flat as its designer fitted it out. The
 * wardrobes live in `dlife.wardrobes.ts`, the study unit and the shoe cabinet in
 * `dlife.study.ts`, their shared parts in `dlife.furniture.parts.ts`.
 */
import type { CatalogEntry } from '@interio/core';
import type * as THREE from 'three';
import type { BuildContext } from './kit';
import { DLIFE_STUDY_GENERATORS } from './dlife.study';
import { DLIFE_WARDROBE_GENERATORS } from './dlife.wardrobes';

export { DLIFE_GLASS_WARDROBE_SLOTS, DLIFE_WALNUT_WARDROBE_SLOTS, DLIFE_WHITE_WARDROBE_SLOTS } from './dlife.wardrobes';
export { DLIFE_SHOE_SLOTS, DLIFE_STUDY_SLOTS } from './dlife.study';

export const DLIFE_FURNITURE_GENERATORS: Record<string, (entry: CatalogEntry, ctx?: BuildContext) => THREE.Object3D> = {
  ...DLIFE_WARDROBE_GENERATORS,
  ...DLIFE_STUDY_GENERATORS,
};
