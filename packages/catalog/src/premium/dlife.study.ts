/**
 * The D'Life study unit and floating shoe cabinet (see `dlife.wardrobes.ts`).
 *
 * - Study: a walnut writing desk with a slab leg at the left and a pedestal at the right
 *   (a drawer over a door, long bar pulls), and on the wall above it open walnut shelves
 *   on a walnut back at the left and a wall cupboard with two white gloss doors at the
 *   right, over a walnut board along the wall. Round puck spotlights under the cupboard
 *   and the shelves. One piece standing on the floor; the wall storage starts at 1.45 m.
 * - Shoe cabinet: wall-hung, a walnut carcass and top, two rows of white flap-down doors
 *   with small brushed-steel knobs near their top edges.
 */
import type { CatalogEntry, FinishSlot } from '@interio/core';
import type * as THREE from 'three';
import { panel } from './decor.parts';
import { FRONT_T, INTERIOR, addPools, barPull, front, knob, lightUp, reveal, spot, type Pool } from './dlife.furniture.parts';
import { DLIFE_WALNUT } from './dlife.wardrobes';
import { Model, box, cyl, rbox, type BuildContext } from './kit';
import { clamp } from './seating.parts';

export const DLIFE_STUDY_SLOTS: FinishSlot[] = [
  { id: 'wood', label: 'Desk, pedestal and shelves', kind: 'wood', default: DLIFE_WALNUT },
  { id: 'fronts', label: 'Cupboard doors', kind: 'lacquer', default: 'lacquer.white.gloss' },
  { id: 'handles', label: 'Handles', kind: 'metal', default: 'metal.black' },
];

export const DLIFE_SHOE_SLOTS: FinishSlot[] = [
  { id: 'carcass', label: 'Carcass and top', kind: 'wood', default: DLIFE_WALNUT },
  { id: 'fronts', label: 'Flap doors', kind: 'lacquer', default: 'lacquer.white' },
  { id: 'knobs', label: 'Knobs', kind: 'metal', default: 'metal.steel' },
];

/* -------------------------------------------------------------------- study */

/**
 * Study desk with wall cupboard. Back against the wall at -Z. The desk top takes the
 * full depth; the shelves and the cupboard are shallower, on the wall above it.
 */
export function buildStudy(entry: CatalogEntry, ctx?: BuildContext): THREE.Object3D {
  const m = new Model(entry, ctx);
  const { W, D, H } = m;
  const back = -D / 2;
  const T = 0.018;
  const pull = 0.028;

  /* The desk. */
  const deskTop = Math.min(0.75, H * 0.36);
  const deskT = 0.03;
  const legT = 0.032;
  m.part('wood', rbox(W, deskT, D, 0.002, 0, deskTop - deskT, 0, 1));
  m.part('wood', panel(legT, deskTop - deskT, D - 0.04, -W / 2 + legT / 2, 0, 0.01));
  // A cable grommet at the back left of the top.
  m.fixed(INTERIOR, cyl(0.03, 0.03, 0.002, -W / 2 + 0.16, deskTop, back + 0.07, 'y', 20));

  // The pedestal: a drawer over a door, fronts in the walnut, set back for their pulls.
  const pw = clamp(W * 0.28, 0.34, 0.45);
  const px0 = W / 2 - pw;
  const pFace = D / 2 - pull;
  const pDepth = pFace - FRONT_T - (back + 0.02);
  const pz = back + 0.02 + pDepth / 2;
  const pTop = deskTop - deskT;
  const kick = 0.03;
  for (const x of [px0 + T / 2, W / 2 - T / 2]) m.part('wood', panel(T, pTop, pDepth, x, 0, pz));
  m.part('wood', box(pw - 2 * T, kick, pDepth, px0 + pw / 2, 0, pz));
  m.part('wood', box(pw - 2 * T, pTop - kick, 0.008, px0 + pw / 2, kick, back + 0.024));
  reveal(m, px0 + T, W / 2 - T, kick, pTop, pFace);
  const drawerH = Math.min(0.17, pTop * 0.25);
  const split = pTop - drawerH;
  front(m, 'wood', px0 + T, W / 2 - T, split, pTop, pFace);
  front(m, 'wood', px0 + T, W / 2 - T, kick, split, pFace);
  const pullLen = Math.min(0.3, pw - 0.1);
  barPull(m, 'handles', 'x', px0 + pw / 2, split + drawerH / 2, pullLen, pFace, pull);
  barPull(m, 'handles', 'x', px0 + pw / 2, split - 0.07, pullLen, pFace, pull);
  // A modesty rail along the back, under the top, between the leg and the pedestal.
  m.part('wood', panel(px0 - (-W / 2 + legT), 0.1, T, (px0 - W / 2 + legT) / 2, pTop - 0.1, back + 0.03));

  /* The wall storage. */
  const yb = clamp(H * 0.69, deskTop + 0.5, H - 0.45);
  const board = 0.07;
  const ws = clamp(W * 0.27, 0.3, 0.45);
  const xs1 = -W / 2 + ws; // where the shelves end and the cupboard starts
  // The walnut board along the wall under the cupboard, and the back of the shelves.
  m.part('wood', panel(W - ws, board, T, (xs1 + W / 2) / 2, yb, back + T / 2));
  const backTop = H - 0.075;
  m.part('wood', panel(ws, backTop - yb, T, -W / 2 + ws / 2, yb, back + T / 2));
  // Two shelves, spots under each.
  const sd = 0.25;
  const sT = 0.03;
  const pools: Pool[] = [];
  const wallZ = back + T + 0.002;
  const shelves = [backTop - 0.075 - sT, yb + (backTop - yb) * 0.45];
  shelves.forEach((y, i) => {
    m.part('wood', panel(ws, sT, sd, -W / 2 + ws / 2, y, back + T + sd / 2));
    const below = (i + 1 < shelves.length ? shelves[i + 1]! + sT : yb) + 0.01;
    for (const f of [0.28, 0.72]) {
      spot(m, -W / 2 + ws * f, y, back + T + sd - 0.07);
      pools.push({ x: -W / 2 + ws * f, yTop: y - 0.01, z: wallZ, w: Math.min(0.22, ws * 0.5), h: Math.min(0.24, y - below) });
    }
  });

  // The cupboard: walnut box, two white gloss doors inset, long pulls low on the doors.
  const Du = Math.min(0.35, D * 0.6);
  const cb = yb + board; // underside of the cupboard
  const cz = back + Du / 2;
  const cw = W - ws;
  const cxm = (xs1 + W / 2) / 2;
  const cFace = back + Du;
  for (const x of [xs1 + T / 2, W / 2 - T / 2]) m.part('wood', panel(T, H - cb, Du, x, cb, cz));
  m.part('wood', panel(cw - 2 * T, T, Du, cxm, cb, cz));
  m.part('wood', panel(cw - 2 * T, T, Du, cxm, H - T, cz));
  m.part('wood', box(cw - 2 * T, H - cb - 2 * T, 0.008, cxm, cb + T, back + T + 0.004));
  reveal(m, xs1 + T, W / 2 - T, cb + T, H - T, cFace);
  const cupPull = Math.min(0.32, (cw - 2 * T) / 2 - 0.1);
  for (const k of [0, 1]) {
    const xa = xs1 + T + k * ((cw - 2 * T) / 2);
    const xb = xa + (cw - 2 * T) / 2;
    front(m, 'fronts', xa, xb, cb + T, H - T, cFace);
    barPull(m, 'handles', 'x', (xa + xb) / 2, cb + T + 0.055, cupPull, cFace, pull * 0.8);
  }
  for (const f of [0.2, 0.5, 0.8]) {
    spot(m, xs1 + cw * f, cb, cFace - 0.06);
    pools.push({ x: xs1 + cw * f, yTop: cb - 0.01, z: wallZ, w: Math.min(0.45, cw * 0.36), h: Math.min(0.5, cb - deskTop - 0.1) });
  }

  const group = lightUp(m.build());
  addPools(group, pools);
  return group;
}

/* ------------------------------------------------------------- shoe cabinet */

/**
 * Floating shoe cabinet: hung on the wall, a walnut carcass and top, two rows of white
 * flap-down doors (two to a row up to 1.6 m) inset flush, a brushed-steel knob near the
 * top edge of each.
 */
export function buildShoeCabinet(entry: CatalogEntry, ctx?: BuildContext): THREE.Object3D {
  const m = new Model(entry, ctx);
  const { W, D, H } = m;
  const back = -D / 2;
  const T = 0.018;
  const proj = 0.024;
  const face = D / 2 - proj;
  const depth = face - back;
  const zc = back + depth / 2;
  const topT = 0.025;
  m.part('carcass', rbox(W, topT, depth, 0.002, 0, H - topT, zc, 1));
  for (const s of [-1, 1]) m.part('carcass', panel(T, H - topT, depth, s * (W / 2 - T / 2), 0, zc));
  m.part('carcass', panel(W - 2 * T, T, depth - FRONT_T, 0, 0, zc - FRONT_T / 2));
  m.part('carcass', box(W - 2 * T, H - topT - T, 0.008, 0, T, back + 0.004));
  const x0 = -W / 2 + T;
  const x1 = -x0;
  const y1 = H - topT;
  reveal(m, x0, x1, 0, y1, face);
  const cols = Math.max(1, Math.round(W / 0.75));
  const rows = H >= 0.55 ? 2 : 1;
  const cw = (x1 - x0) / cols;
  const rh = y1 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const xa = x0 + c * cw;
      const ya = r * rh;
      front(m, 'fronts', xa, xa + cw, ya, ya + rh, face);
      m.part('knobs', knob(xa + cw / 2, ya + rh - 0.055, face, 0.0125, proj));
    }
  }
  return m.build();
}

/** Generators of this part of the family, registered through `dlife.furniture.ts`. */
export const DLIFE_STUDY_GENERATORS: Record<string, (entry: CatalogEntry, ctx?: BuildContext) => THREE.Object3D> = {
  dlifeFurnStudy: buildStudy,
  dlifeFurnShoe: buildShoeCabinet,
};
