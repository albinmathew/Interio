/**
 * The D'Life wardrobes: full-height hinged wardrobes with a loft row, as the owner's
 * flat was fitted out.
 *
 * - Glass: a walnut carcass and plinth, plain walnut loft doors, and below them tall
 *   doors of smoky bronze glass in slim aluminium frames. Behind the glass a charcoal
 *   interior with hanging rails, glass shelves and locker drawers, lit by warm LED strips
 *   down the inner side of each bay.
 * - Walnut and white: walnut outer doors and white middle doors, a matching loft row,
 *   a row of wide walnut drawers at the bottom, stepped bronze bar pulls.
 * - White with a wenge frame: white doors, loft row and drawers set in a dark wenge
 *   frame and plinth, long black profile pulls.
 *
 * Fronts are inset between the sides, flush with the carcass, so the carcass reads as a
 * frame round them. Doors come in pairs, one pair per bay; a pull on each door of a pair
 * at the meeting edge.
 */
import type { CatalogEntry, FinishSlot } from '@interio/core';
import * as THREE from 'three';
import { panel } from './decor.parts';
import { FRONT_T, GAP, INTERIOR, LED, barPull, front, lightUp, profilePull, profilePullFlat, reveal, steppedPull } from './dlife.furniture.parts';
import { Model, box, cyl, rbox, type BuildContext } from './kit';
import { clamp } from './seating.parts';

/* -------------------------------------------------------------------- slots */

/** The warm walnut laminate of the fit-out. */
export const DLIFE_WALNUT = 'wood.walnut.warm';

export const DLIFE_GLASS_WARDROBE_SLOTS: FinishSlot[] = [
  { id: 'carcass', label: 'Carcass and plinth', kind: 'wood', default: DLIFE_WALNUT },
  { id: 'fronts', label: 'Loft doors', kind: 'wood', default: DLIFE_WALNUT },
  { id: 'handles', label: 'Door frames', kind: 'metal', default: 'metal.steel' },
];

export const DLIFE_WALNUT_WARDROBE_SLOTS: FinishSlot[] = [
  { id: 'carcass', label: 'Carcass', kind: 'wood', default: DLIFE_WALNUT },
  { id: 'fronts', label: 'Outer doors and drawers', kind: 'wood', default: DLIFE_WALNUT },
  { id: 'fronts2', label: 'Middle doors', kind: 'lacquer', default: 'lacquer.white' },
  { id: 'handles', label: 'Handles', kind: 'metal', default: 'metal.bronze' },
];

export const DLIFE_WHITE_WARDROBE_SLOTS: FinishSlot[] = [
  { id: 'carcass', label: 'Frame and plinth', kind: 'wood', default: 'wood.wenge' },
  { id: 'fronts', label: 'Doors and drawers', kind: 'lacquer', default: 'lacquer.white' },
  { id: 'handles', label: 'Handles', kind: 'metal', default: 'metal.black' },
];

/** The lit back of the glass wardrobe's bays: a warm grey laminate. */
const BACK = '#a59c90';
const GLASS = 'glass.smoked';
const SHELF_GLASS = 'glass.clear';
const RAIL = 'metal.chrome';

/* -------------------------------------------------------------------- shell */

interface Shell {
  back: number;
  /** The fronts' faces, flush with the carcass. */
  face: number;
  /** Inside faces of the sides. */
  x0: number;
  x1: number;
  /** Top of the plinth, bottom of the drawer row (or of the doors). */
  base: number;
  /** Bottom of the doors. */
  doors: number;
  /** Line between the doors and the loft doors. */
  loft: number;
  /** Underside of the top band. */
  top: number;
  /** Door columns. */
  cols: number[];
}

interface ShellStyle {
  side: number;
  topBand: number;
  plinth: number;
  /** How far the plinth is set back from the face (0: flush, part of the frame). */
  plinthSet: number;
  drawers: number;
  /** Handle projection in front of the fronts. */
  pull: number;
}

/** Door count: pairs of about 450 mm doors, never fewer than four. */
const doorCount = (W: number) => Math.max(4, 2 * Math.round(W / 0.9));

/** The carcass: sides, top band, plinth, back. Returns the layout of the front. */
function shell(m: Model, st: ShellStyle): Shell {
  const { W, D, H } = m;
  const back = -D / 2;
  const face = D / 2 - st.pull;
  const depth = face - back;
  const zc = back + depth / 2;
  for (const s of [-1, 1]) m.part('carcass', panel(st.side, H, depth, s * (W / 2 - st.side / 2), 0, zc));
  const inner = W - 2 * st.side;
  m.part('carcass', panel(inner, st.topBand, depth, 0, H - st.topBand, zc));
  m.part('carcass', box(inner, st.plinth, depth - st.plinthSet - 0.02, 0, 0, zc - st.plinthSet / 2 + 0.01));
  if (st.plinthSet > 0) m.fixed(INTERIOR, box(inner, 0.004, st.plinthSet, 0, st.plinth - 0.004, face - st.plinthSet / 2));
  m.part('carcass', box(inner, H - st.topBand - st.plinth, 0.008, 0, st.plinth, back + 0.004));
  const n = doorCount(W);
  const x0 = -W / 2 + st.side;
  const x1 = -x0;
  const cols = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n);
  const top = H - st.topBand;
  const loft = top - clamp(H * 0.245, 0.45, 0.72);
  const base = st.plinth;
  return { back, face, x0, x1, base, doors: base + st.drawers, loft, top, cols };
}

/** Loft doors over every column, and the drawers (one per pair of doors) when the style has them. */
function loftAndDrawers(m: Model, s: Shell, slotOf: (col: number) => string, drawerSlot: string): void {
  const n = s.cols.length - 1;
  for (let i = 0; i < n; i++) front(m, slotOf(i), s.cols[i]!, s.cols[i + 1]!, s.loft, s.top, s.face);
  if (s.doors > s.base) for (let k = 0; k < n / 2; k++) front(m, drawerSlot, s.cols[2 * k]!, s.cols[2 * k + 2]!, s.base, s.doors, s.face);
}

/* --------------------------------------------------------------- glass wardrobe */

/**
 * One bay of the glass wardrobe's interior, between xa and xb, from y0 (its floor) to
 * y1 (the loft floor), zb (back) to zf (just behind the doors). `kind` alternates:
 * a hanging bay with a locker drawer and a deep drawer, or a shelved bay.
 */
function glassBay(m: Model, kind: 'hang' | 'shelves', xa: number, xb: number, y0: number, y1: number, zb: number, zf: number): void {
  const T = 0.018;
  const w = xb - xa;
  const xc = (xa + xb) / 2;
  const d = zf - zb;
  const zc = (zb + zf) / 2;
  const k = (y1 - y0) / 2.04; // the photographed bays are 2.04 m clear
  const at = (h: number) => y0 + h * k;
  const shelf = (y: number) => m.fixed(INTERIOR, panel(w, T, d - 0.01, xc, y - T, zc - 0.005));
  // The rail under the loft floor.
  m.fixed(RAIL, cyl(0.0125, 0.0125, w - 0.004, xc, y1 - 0.075, zc, 'x', 14));
  for (const s of [-1, 1]) m.fixed(RAIL, box(0.01, 0.05, 0.03, xc + s * (w / 2 - 0.005), y1 - 0.09, zc));
  // The locker drawer under the middle shelf, its lock a chrome dot.
  const drawer = (ya: number, yb: number) => {
    m.fixed(INTERIOR, rbox(w - 0.008, yb - ya - 0.006, FRONT_T, 0.0015, xc, ya + 0.003, zf - 0.02 - FRONT_T / 2, 1));
    m.fixed(RAIL, cyl(0.007, 0.007, 0.006, xc, ya + (yb - ya) * 0.62, zf - 0.02 + 0.003, 'z', 12));
  };
  shelf(at(0.98));
  drawer(at(0.8), at(0.98) - T);
  if (kind === 'hang') {
    shelf(at(0.62));
    drawer(y0 + 0.004, at(0.58));
  } else {
    shelf(at(0.58));
    m.fixed(SHELF_GLASS, box(w - 0.004, 0.008, d - 0.03, xc, at(1.72), zc - 0.01));
    for (const s of [-1, 1]) m.fixed(RAIL, box(0.012, 0.012, d - 0.04, xc + s * (w / 2 - 0.006), at(1.72) - 0.012, zc - 0.01));
  }
  // The LED profile down the right-hand side, just inside the doors' dark band, broken by the locker drawer.
  const sx = xb - 0.048;
  const sz = zf - 0.03;
  const strip = (ya: number, yb: number) => m.fixed(LED, box(0.008, yb - ya, 0.008, sx, ya, sz));
  strip(at(0.98) + 0.01, y1 - 0.02);
  strip(y0 + 0.02, at(0.8) - 0.01);
}

/**
 * Glass wardrobe with lights: walnut carcass, loft and plinth, smoky glass doors in slim
 * aluminium frames, and a charcoal interior lit by warm LED strips. 4 doors at 1.8 m,
 * 6 at 2.4 m; bays of a pair each, alternately for hanging and for shelves.
 */
export function buildGlassWardrobe(entry: CatalogEntry, ctx?: BuildContext): THREE.Object3D {
  const m = new Model(entry, ctx);
  const s = shell(m, { side: 0.018, topBand: 0.02, plinth: 0.075, plinthSet: 0, drawers: 0, pull: 0 });
  const n = s.cols.length - 1;
  const T = 0.018;

  // The loft: its floor, the reveal behind its doors, the doors.
  m.part('carcass', panel(s.x1 - s.x0, T, s.face - s.back - FRONT_T, 0, s.loft - T / 2, (s.back + s.face - FRONT_T) / 2));
  reveal(m, s.x0, s.x1, s.loft, s.top, s.face);
  loftAndDrawers(m, s, () => 'fronts', 'fronts');

  // The glass doors: aluminium frames, smoky glass, a dark band round the glass.
  const fw = 0.014;
  const fd = 0.022;
  const dz = s.face - fd / 2;
  const dy0 = s.base + GAP / 2;
  const dy1 = s.loft - GAP / 2;
  const dh = dy1 - dy0;
  for (let i = 0; i < n; i++) {
    const xa = s.cols[i]! + GAP / 2;
    const xb = s.cols[i + 1]! - GAP / 2;
    const w = xb - xa;
    const xc = (xa + xb) / 2;
    m.part('handles', rbox(fw, dh, fd, 0.002, xa + fw / 2, dy0, dz, 1));
    m.part('handles', rbox(fw, dh, fd, 0.002, xb - fw / 2, dy0, dz, 1));
    m.part('handles', rbox(w - 2 * fw, fw, fd, 0.002, xc, dy0, dz, 1));
    m.part('handles', rbox(w - 2 * fw, fw, fd, 0.002, xc, dy1 - fw, dz, 1));
    m.fixed(GLASS, box(w - 2 * fw + 0.006, dh - 2 * fw + 0.006, 0.005, xc, dy0 + fw - 0.003, dz));
    const band = 0.03;
    const bz = dz - 0.0045;
    m.fixed(INTERIOR, box(band, dh - 2 * fw, 0.002, xa + fw + band / 2, dy0 + fw, bz));
    m.fixed(INTERIOR, box(band, dh - 2 * fw, 0.002, xb - fw - band / 2, dy0 + fw, bz));
    m.fixed(INTERIOR, box(w - 2 * fw - 2 * band, band, 0.002, xc, dy0 + fw, bz));
    m.fixed(INTERIOR, box(w - 2 * fw - 2 * band, band, 0.002, xc, dy1 - fw - band, bz));
  }

  // The interior: a warm grey back, charcoal sides, floor and partitions; one bay per pair of doors.
  const zb = s.back + 0.008;
  const zf = s.face - fd - 0.006;
  const y0 = s.base + T;
  const y1 = s.loft - T / 2;
  m.fixed(BACK, box(s.x1 - s.x0, y1 - y0, 0.004, 0, y0, zb + 0.002));
  m.fixed(INTERIOR, panel(s.x1 - s.x0, T, zf - zb, 0, s.base, (zb + zf) / 2));
  for (const x of [s.x0, s.x1]) m.fixed(BACK, box(0.002, y1 - y0, zf - zb, x + Math.sign(-x) * 0.001, y0, (zb + zf) / 2));
  const bays = n / 2;
  for (let b = 0; b < bays; b++) {
    const xa = s.cols[2 * b]! + (b > 0 ? T / 2 : 0);
    const xb = s.cols[2 * b + 2]! - (b < bays - 1 ? T / 2 : 0);
    if (b > 0) m.fixed(INTERIOR, panel(T, y1 - y0, zf - zb, s.cols[2 * b]!, y0, (zb + zf) / 2));
    glassBay(m, b % 2 === 0 ? 'hang' : 'shelves', xa, xb, y0, y1, zb + 0.004, zf);
  }

  const group = lightUp(m.build(), BACK);
  return tintGlass(group);
}

const tinted = new WeakMap<THREE.Material, THREE.Material>();

/**
 * The door glass: smoky bronze, dark enough that the lit bays carry the look. A standard
 * material keeping the shared glass's name: the app brightens the reflections of physical
 * glass, which would wash this out to a milky grey.
 */
function tintGlass(group: THREE.Group): THREE.Group {
  group.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material) || mesh.material.name !== GLASS) return;
    let m = tinted.get(mesh.material);
    if (!m) {
      m = new THREE.MeshStandardMaterial({
        name: GLASS,
        color: '#3b342c',
        roughness: 0.04,
        metalness: 0,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
        envMapIntensity: 0.9,
      });
      tinted.set(mesh.material, m);
    }
    mesh.material = m;
  });
  return group;
}

/* ------------------------------------------------------ walnut and white wardrobe */

/**
 * Walnut and white wardrobe: walnut outer doors and white middle doors under a matching
 * loft row, a row of wide walnut drawers, stepped bronze bar pulls on each door at the
 * meeting edges and short bars on the drawers. Walnut carcass on a recessed plinth.
 */
export function buildWalnutWardrobe(entry: CatalogEntry, ctx?: BuildContext): THREE.Object3D {
  const m = new Model(entry, ctx);
  const pull = 0.028;
  const s = shell(m, { side: 0.02, topBand: 0.022, plinth: 0.06, plinthSet: 0.04, drawers: clamp(m.H * 0.16, 0.3, 0.46), pull });
  const n = s.cols.length - 1;
  const slotOf = (i: number) => (i === 0 || i === n - 1 ? 'fronts' : 'fronts2');
  reveal(m, s.x0, s.x1, s.base, s.top, s.face);
  loftAndDrawers(m, s, slotOf, 'fronts');
  const len = 0.5;
  const yc = clamp(0.93, s.doors + len / 2 + 0.12, s.loft - len / 2 - 0.2);
  for (let i = 0; i < n; i++) {
    front(m, slotOf(i), s.cols[i]!, s.cols[i + 1]!, s.doors, s.loft, s.face);
    // The meeting edge of a pair: the right edge of an even door, the left of an odd one.
    const right = i % 2 === 0;
    const edge = right ? s.cols[i + 1]! - GAP / 2 : s.cols[i]! + GAP / 2;
    steppedPull(m, 'handles', edge + (right ? -1 : 1) * 0.032, yc, len, s.face, pull);
  }
  for (let k = 0; k < n / 2; k++) barPull(m, 'handles', 'x', s.cols[2 * k + 1]!, s.doors - 0.07, 0.26, s.face, pull);
  return m.build();
}

/* ------------------------------------------------------- white wardrobe, wenge frame */

/**
 * White wardrobe with a wenge frame: white doors, loft row and drawers inset in a dark
 * wenge frame and plinth; a long black profile pull on each door at the meeting edges,
 * reading as one split bar, and a short one along the top of each drawer.
 */
export function buildWhiteWardrobe(entry: CatalogEntry, ctx?: BuildContext): THREE.Object3D {
  const m = new Model(entry, ctx);
  const pull = 0.026;
  const s = shell(m, { side: 0.036, topBand: 0.04, plinth: 0.085, plinthSet: 0, drawers: clamp(m.H * 0.11, 0.22, 0.34), pull });
  const n = s.cols.length - 1;
  reveal(m, s.x0, s.x1, s.base, s.top, s.face);
  loftAndDrawers(m, s, () => 'fronts', 'fronts');
  const len = clamp(m.H * 0.22, 0.4, 0.64);
  const y0 = Math.min(s.doors + 0.11, s.loft - len - 0.2);
  for (let i = 0; i < n; i++) {
    front(m, 'fronts', s.cols[i]!, s.cols[i + 1]!, s.doors, s.loft, s.face);
    const right = i % 2 === 0;
    const edge = right ? s.cols[i + 1]! - GAP / 2 : s.cols[i]! + GAP / 2;
    profilePull(m, 'handles', edge, right ? -1 : 1, y0, len, s.face, pull);
  }
  for (let k = 0; k < n / 2; k++) profilePullFlat(m, 'handles', s.cols[2 * k + 1]!, s.doors - GAP / 2 - 0.002, 0.2, s.face, pull);
  return m.build();
}

/** Generators of this part of the family, registered through `dlife.furniture.ts`. */
export const DLIFE_WARDROBE_GENERATORS: Record<string, (entry: CatalogEntry, ctx?: BuildContext) => THREE.Object3D> = {
  dlifeFurnWardrobeGlass: buildGlassWardrobe,
  dlifeFurnWardrobeWalnut: buildWalnutWardrobe,
  dlifeFurnWardrobeWhite: buildWhiteWardrobe,
};
