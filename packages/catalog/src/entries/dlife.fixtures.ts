/**
 * Catalog entries: the D'Life fixtures, modelled on the owner's fitted flat. A
 * modular kitchen whose pieces line up (worktops at 870 mm, wall units and the
 * tall unit up to 2170), a vessel vanity and corner shelves for the bathroom,
 * and two ceiling fans. Ids are stable: saved projects reference them.
 */
import type { CatalogEntry } from '@interio/core';
import {
  DLIFE_BASE_SLOTS,
  DLIFE_DARK_WALL_SLOTS,
  DLIFE_GLASS_SLOTS,
  DLIFE_HOOD_SLOTS,
  DLIFE_TALL_SLOTS,
  DLIFE_WALL_SLOTS,
} from '../premium/dlife.kitchen';
import { DLIFE_RING_FAN_SLOTS, DLIFE_SHELF_SLOTS, DLIFE_VANITY_SLOTS, DLIFE_WHITE_FAN_SLOTS } from '../premium/dlife.fixtures';
import type { Row } from '../premium/kitchen';
import { WORKTOP, ceiling, gen, wall } from './helpers';
import { TALL, TALL_DEPTH } from './kitchen';

/** Wall units hang from here to `TALL` (2170), like the rest of the kitchen. */
export const DLIFE_WALL_MOUNT = 1450;
export const DLIFE_WALL_H = TALL - DLIFE_WALL_MOUNT;
/** The vanity cabinet's underside; its top is at 760 and the vessel's rim at about 900. */
export const DLIFE_VANITY_MOUNT = 300;

const drawers3: Row[] = [
  { h: 0.24, cols: 1, kind: 'drawer' },
  { h: 0.33, cols: 1, kind: 'drawer' },
  { h: 0.43, cols: 1, kind: 'drawer' },
];
const base = { slots: DLIFE_BASE_SLOTS };
const kitchenTags = ['modular', 'handleless', 'gola', 'walnut'];

export const DLIFE_FIXTURES_ENTRIES: CatalogEntry[] = [
  gen('kitchen.dlife.base.drawers.600', 'Walnut drawer unit 600', 'kitchen', ['kitchen'], 'dlifeKitchenBase', [600, 600, WORKTOP], ['base unit', 'drawer unit', ...kitchenTags], {
    ...base,
    params: { rows: drawers3 },
  }),
  gen('kitchen.dlife.base.drawers.900', 'Walnut drawer unit 900', 'kitchen', ['kitchen'], 'dlifeKitchenBase', [900, 600, WORKTOP], ['base unit', 'drawer unit', ...kitchenTags], {
    ...base,
    params: { rows: drawers3 },
  }),
  gen('kitchen.dlife.base.door.600', 'Walnut base cabinet 600', 'kitchen', ['kitchen'], 'dlifeKitchenBase', [600, 600, WORKTOP], ['base unit', ...kitchenTags], {
    ...base,
    params: { rows: [{ h: 1, cols: 1, kind: 'door' }] },
  }),
  gen('kitchen.dlife.sink.900', 'Walnut sink unit with wall tap', 'kitchen', ['kitchen'], 'dlifeKitchenBase', [900, 600, 1250], ['sink unit', 'undermount', 'pull-down tap', ...kitchenTags], {
    ...base,
    params: { rows: [{ h: 1, cols: 2, kind: 'door' }], sink: true, counter: WORKTOP },
  }),
  gen('kitchen.dlife.hob.900', 'Walnut hob unit with 3-burner hob', 'kitchen', ['kitchen'], 'dlifeKitchenBase', [900, 600, WORKTOP + 50], ['hob unit', 'gas hob', 'glass hob', ...kitchenTags], {
    ...base,
    params: { rows: drawers3, hob: true },
  }),
  gen('kitchen.dlife.corner', 'Walnut corner cabinet', 'kitchen', ['kitchen'], 'dlifeKitchenCorner', [900, 900, WORKTOP], ['base unit', 'corner', 'blind corner', ...kitchenTags], base),
  gen('kitchen.dlife.wall.600', 'White gloss wall cabinet 600', 'kitchen', ['kitchen'], 'dlifeKitchenWall', [600, 350, DLIFE_WALL_H], ['upper cabinet', 'overhead', 'gloss', 'modular'], {
    ...wall(DLIFE_WALL_MOUNT),
    slots: DLIFE_WALL_SLOTS,
  }),
  gen('kitchen.dlife.wall.900', 'White gloss wall cabinet 900', 'kitchen', ['kitchen'], 'dlifeKitchenWall', [900, 350, DLIFE_WALL_H], ['upper cabinet', 'overhead', 'gloss', 'modular'], {
    ...wall(DLIFE_WALL_MOUNT),
    slots: DLIFE_WALL_SLOTS,
  }),
  gen('kitchen.dlife.wall.glass.450', 'Glass wall cabinet 450', 'kitchen', ['kitchen', 'dining'], 'dlifeKitchenGlassWall', [450, 350, DLIFE_WALL_H], ['upper cabinet', 'overhead', 'glass', 'display', 'led', 'modular'], {
    ...wall(DLIFE_WALL_MOUNT),
    slots: DLIFE_GLASS_SLOTS,
  }),
  gen('kitchen.dlife.wall.glass.600', 'Glass wall cabinet 600', 'kitchen', ['kitchen', 'dining'], 'dlifeKitchenGlassWall', [600, 350, DLIFE_WALL_H], ['upper cabinet', 'overhead', 'glass', 'display', 'led', 'modular'], {
    ...wall(DLIFE_WALL_MOUNT),
    slots: DLIFE_GLASS_SLOTS,
  }),
  gen('kitchen.dlife.wall.dark.600', 'Charcoal wall cabinet 600', 'kitchen', ['kitchen'], 'dlifeKitchenWall', [600, 350, DLIFE_WALL_H], ['upper cabinet', 'overhead', 'charcoal', 'modular'], {
    ...wall(DLIFE_WALL_MOUNT),
    slots: DLIFE_DARK_WALL_SLOTS,
  }),
  gen('kitchen.dlife.wall.dark.900', 'Charcoal wall cabinet 900', 'kitchen', ['kitchen'], 'dlifeKitchenWall', [900, 350, DLIFE_WALL_H], ['upper cabinet', 'overhead', 'charcoal', 'modular'], {
    ...wall(DLIFE_WALL_MOUNT),
    slots: DLIFE_DARK_WALL_SLOTS,
  }),
  gen('kitchen.dlife.tall.microwave.600', 'Tall microwave unit', 'kitchen', ['kitchen'], 'dlifeKitchenTall', [600, TALL_DEPTH, TALL], ['tall unit', 'microwave', 'built-in', 'gloss', 'modular'], {
    slots: DLIFE_TALL_SLOTS,
  }),
  gen('hood.dlife.angled', 'Angled glass chimney in walnut', 'appliances', ['kitchen'], 'dlifeHoodAngled', [900, 400, DLIFE_WALL_H], ['chimney', 'extractor', 'cooker hood', 'angled', 'glass'], {
    ...wall(DLIFE_WALL_MOUNT),
    slots: DLIFE_HOOD_SLOTS,
  }),
  gen('vanity.dlife.vessel.900', 'Wall-hung vanity with vessel basin', 'bathroom', ['bathroom'], 'dlifeVanityVessel', [900, 500, 800], ['washbasin', 'vanity unit', 'vessel basin', 'wall hung', 'granite'], {
    mountHeight: DLIFE_VANITY_MOUNT,
    slots: DLIFE_VANITY_SLOTS,
  }),
  gen('shelf.corner.walnut', 'Walnut corner shelves', 'storage', ['bathroom', 'living', 'bedroom'], 'dlifeShelfCorner', [300, 300, 450], ['shelf', 'floating shelf', 'corner', 'walnut'], {
    ...wall(1100),
    slots: DLIFE_SHELF_SLOTS,
  }),
  gen('fan.ceiling.ring', 'Ceiling fan with ring light', 'appliances', ['bedroom', 'living', 'dining', 'study'], 'dlifeFanRing', [1200, 1200, 300], ['fan', 'ceiling fan', 'cooling', 'led', 'three blade'], {
    ...ceiling(300),
    slots: DLIFE_RING_FAN_SLOTS,
  }),
  gen('fan.ceiling.white4', 'White four-blade ceiling fan', 'appliances', ['bedroom', 'living', 'dining', 'study', 'kitchen'], 'dlifeFanWhite4', [1200, 1200, 420], ['fan', 'ceiling fan', 'cooling', 'four blade'], {
    ...ceiling(420),
    slots: DLIFE_WHITE_FAN_SLOTS,
  }),
];
