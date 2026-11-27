/**
 * Premium generators: the D'Life modular kitchen. Handle-less walnut base
 * units with black aluminium gola channels, a white quartz top, an undermount
 * sink with a wall-mounted pull-down tap, a built-in three-burner glass hob,
 * white gloss, charcoal and black-framed glass wall units lit inside, an angled
 * black-glass chimney in a walnut casing and a tall microwave unit.
 *
 * Everything shares the kitchen's dimensions (`K` in `kitchen.ts`): the same
 * plinth, worktop thickness, overhang and front plane, so these units line up
 * with each other and with the rest of the catalog. Worktops are at 870 mm,
 * wall units hang from 1450 to 2170, and the tall unit stops at 2170 too.
 *
 * The gola look: every row of fronts sits below a recessed black channel (under
 * the worktop and between drawers), and each front carries a thin black
 * aluminium cap on its top edge, so the black line reads as one profile.
 */
import type { CatalogEntry, FinishSlot } from '@interio/core';
import * as THREE from 'three';
import { GLOSS, STEEL, microwaveInsert } from './appliances';
import { LED_GLOW, lightStrips, type Glow } from './glow';
import { K, LED, SHADOW, STAINLESS, worktop, type Row } from './kitchen';
import { alongX, alongZ, disc, edgeProfile, plate, rrect, sweep, withHoles } from './kitchen.kit';
import { Model, box, cyl, lathe, param, rbox, tube, type BuildContext } from './kit';

/* ------------------------------------------------------------------ slots */

export const DL_FRONTS: FinishSlot = { id: 'fronts', label: 'Fronts', kind: 'wood', default: 'wood.walnut' };
export const DL_CARCASS: FinishSlot = { id: 'carcass', label: 'Carcass, plinth and end panels', kind: 'wood', default: 'wood.walnut' };
export const DL_WORKTOP: FinishSlot = { id: 'worktop', label: 'Worktop', kind: 'stone', default: 'stone.quartz.white' };
export const DL_PROFILE: FinishSlot = { id: 'handles', label: 'Gola profile', kind: 'metal', default: 'metal.black' };

/** Base units, sink, hob and corner. Fronts are walnut; the charcoal variant is `lacquer.graphite`. */
export const DLIFE_BASE_SLOTS: FinishSlot[] = [DL_FRONTS, DL_WORKTOP, DL_CARCASS, DL_PROFILE];
/** White gloss wall units. */
export const DLIFE_WALL_SLOTS: FinishSlot[] = [
  { ...DL_FRONTS, kind: 'lacquer', default: 'lacquer.white.gloss' },
  { ...DL_CARCASS, label: 'Carcass', kind: 'lacquer', default: 'lacquer.white' },
];
/** Charcoal wall units. */
export const DLIFE_DARK_WALL_SLOTS: FinishSlot[] = [
  { ...DL_FRONTS, kind: 'lacquer', default: 'lacquer.graphite' },
  { ...DL_CARCASS, label: 'Carcass', kind: 'lacquer', default: 'lacquer.graphite' },
];
/** Glass wall units: the carcass and the door frames; the tinted glass and the LEDs are fixed. */
export const DLIFE_GLASS_SLOTS: FinishSlot[] = [
  { ...DL_CARCASS, label: 'Carcass', kind: 'lacquer', default: 'lacquer.graphite' },
  { ...DL_PROFILE, label: 'Door frames' },
];
/** Tall unit: white gloss fronts, a walnut end panel, plinth and microwave frame. */
export const DLIFE_TALL_SLOTS: FinishSlot[] = [{ ...DL_FRONTS, kind: 'lacquer', default: 'lacquer.white.gloss' }, DL_CARCASS, DL_PROFILE];
/** Angled chimney: the walnut casing and the steel trim. */
export const DLIFE_HOOD_SLOTS: FinishSlot[] = [
  { id: 'casing', label: 'Duct casing', kind: 'wood', default: 'wood.walnut' },
  { id: 'body', label: 'Hood trim', kind: 'metal', default: 'metal.steel' },
];

/* ------------------------------------------------------------- dimensions */

/** The gola profile: a recessed channel above each row of fronts and a cap on each front's top edge. */
export const GOLA = { channel: 0.026, depth: 0.026, cap: 0.006 };

/** Fixed materials. */
const CHROME = 'metal.chrome';
const CAST = 'metal.black';
const GLASS = 'glass.smoked';
const INTERIOR = 'lacquer.cream';
/** Warm LEDs inside the glass units: brighter than the under-cabinet strip. */
const CABINET_GLOW: Glow = { ...LED_GLOW, intensity: 5 };
/** The glass units' interior, faintly lit by their LEDs. */
const INTERIOR_GLOW: Glow = { tint: new THREE.Color('#ffd9a8'), intensity: 0.22, surface: 1 };

const bronze = new WeakMap<THREE.Material, THREE.Material>();
/**
 * The glass units' panes: a bronze-tinted copy of the shared smoked glass (still named
 * `glass.smoked`, so the app treats it as glass), clearer, so the lit interior shows.
 */
function bronzeGlass<T extends THREE.Object3D>(object: T): T {
  object.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material) || mesh.userData.slot || mesh.material.name !== GLASS) return;
    let mat = bronze.get(mesh.material);
    if (!mat) {
      const c = (mesh.material as THREE.MeshPhysicalMaterial).clone();
      c.color.set('#5c4a3a');
      c.opacity = 0.3;
      bronze.set(mesh.material, (mat = c));
    }
    mesh.material = mat;
  });
  return object;
}

/** Where parts go: a `Model`, or a wrapper that moves each part first (a corner unit's side leg). */
interface Parts {
  part(slot: string, geometry: THREE.BufferGeometry): unknown;
  fixed(material: string, geometry: THREE.BufferGeometry): unknown;
}

const moved = (to: Parts, fn: (g: THREE.BufferGeometry) => THREE.BufferGeometry): Parts => ({
  part: (slot, g) => to.part(slot, fn(g)),
  fixed: (material, g) => to.fixed(material, fn(g)),
});

/* ---------------------------------------------------------------- pieces */

/** A recessed black channel in the band [y0, y0 + GOLA.channel] from x0 to x1, behind z = face. */
function golaChannel(p: Parts, x0: number, x1: number, y0: number, face: number): void {
  const w = x1 - x0;
  const x = (x0 + x1) / 2;
  const t = 0.0015;
  p.part('handles', box(w, GOLA.channel, t, x, y0, face - GOLA.depth));
  p.part('handles', box(w, t, GOLA.depth, x, y0, face - GOLA.depth / 2));
  p.part('handles', box(w, t, GOLA.depth, x, y0 + GOLA.channel - t, face - GOLA.depth / 2));
}

/** A front from fy0 to fy1, its face at z = face, with a dark backing behind the gaps and (unless `cap` is false) a black cap on its top edge. */
function golaFront(p: Parts, cx: number, fy0: number, fy1: number, fw: number, face: number, cap = true, slot = 'fronts'): void {
  const capH = cap ? GOLA.cap : 0;
  p.part(slot, rbox(fw, fy1 - fy0 - capH, K.front, K.frontR, cx, fy0, face - K.front / 2, 2));
  if (cap) p.part('handles', rbox(fw, capH, K.front + 0.0015, 0.0008, cx, fy1 - capH, face - K.front / 2 + 0.00075, 1));
  p.fixed(SHADOW, box(fw + K.gap * 0.9, fy1 - fy0 + K.gap * 0.9, 0.002, cx, fy0 - K.gap * 0.45, face - K.front - 0.0015));
}

/** Rows of fronts (top to bottom) between y0 and y1, each under a gola channel. */
function golaGrid(p: Parts, o: { x0: number; x1: number; y0: number; y1: number; face: number; rows: Row[] }): void {
  const total = o.rows.reduce((s, r) => s + r.h, 0) || 1;
  const H = o.y1 - o.y0;
  const W = o.x1 - o.x0;
  let top = o.y1;
  for (const row of o.rows) {
    const bottom = top - (H * row.h) / total;
    golaChannel(p, o.x0, o.x1, top - GOLA.channel, o.face);
    const cw = W / row.cols;
    for (let c = 0; c < row.cols; c++) golaFront(p, o.x0 + cw * (c + 0.5), bottom + K.gap / 2, top - GOLA.channel, cw - K.gap, o.face);
    top = bottom;
  }
}

/** Plain handle-less fronts (wall and tall units): rows top to bottom, a shadow gap all round. */
function plainGrid(p: Parts, o: { x0: number; x1: number; y0: number; y1: number; face: number; rows: Row[] }): void {
  const total = o.rows.reduce((s, r) => s + r.h, 0) || 1;
  const H = o.y1 - o.y0;
  const W = o.x1 - o.x0;
  let top = o.y1;
  for (const row of o.rows) {
    const bottom = top - (H * row.h) / total;
    const cw = W / row.cols;
    for (let c = 0; c < row.cols; c++) golaFront(p, o.x0 + cw * (c + 0.5), bottom + K.gap / 2, top - K.gap / 2, cw - K.gap, o.face, false);
    top = bottom;
  }
}

/** A carcass board: x, z centre and size, from y0 to y1. */
const board = (p: Parts, w: number, y0: number, y1: number, d: number, x: number, z: number, slot = 'carcass') =>
  p.part(slot, rbox(w, y1 - y0, d, 0.0015, x, y0, z, 1));

/** A recessed plinth in the carcass finish from x0 to x1, its face `K.plinthRecess` behind z = face. */
function dPlinth(p: Parts, x0: number, x1: number, face: number, h: number): void {
  p.part('carcass', rbox(x1 - x0, h - 0.002, 0.016, 0.002, (x0 + x1) / 2, 0, face - K.plinthRecess - 0.008, 1));
}

/** The body of a base unit: plinth and gola fronts from x0 to x1, the fronts' face at z = face. */
function baseFronts(p: Parts, x0: number, x1: number, face: number, pl: number, topY: number, rows: Row[]): void {
  dPlinth(p, x0 + 0.001, x1 - 0.001, face, pl);
  golaGrid(p, { x0, x1, y0: pl, y1: topY, face, rows });
}

/* -------------------------------------------------------------- base unit */

const doorRow = (W: number): Row[] => [{ h: 1, cols: W > 0.75 ? 2 : 1, kind: 'door' }];

/**
 * Base unit, sink unit or hob unit.
 *
 * Params: `rows` (top to bottom, default one row of doors), `sink` (an
 * undermount steel bowl and a wall-mounted pull-down tap reaching the top of
 * the box; the worktop is at `counter` mm, default 870), `hob` (a three-burner
 * black glass gas hob on the worktop; the worktop is 50 mm below the top of
 * the box).
 */
export function buildDlifeBase(entry: CatalogEntry, ctx?: BuildContext): THREE.Object3D {
  const m = new Model(entry, ctx);
  const { W, D, H } = m;
  const rows = param<Row[]>(entry, 'rows', doorRow(W));
  const sink = param(entry, 'sink', false);
  const hob = param(entry, 'hob', false);
  const hobH = hob ? Math.min(0.05, H * 0.06) : 0;
  const counter = sink ? Math.min(param(entry, 'counter', 870) / 1000, H - 0.12) : H - hobH;
  const topY = counter - K.top;
  const face = D / 2 - K.overhang;
  const pl = Math.min(K.plinth, topY * 0.2);

  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 - K.panel / 2);
    board(m, K.panel, 0, pl, face - K.plinthRecess + D / 2, x, (face - K.plinthRecess - D / 2) / 2);
    // Behind the channels' backs, so a run shows no carcass edge in its black lines.
    const sideFront = face - GOLA.depth - 0.002;
    board(m, K.panel, pl, topY, sideFront + D / 2, x, (sideFront - D / 2) / 2);
  }
  // A back panel, seen through the open channels.
  board(m, W - 2 * K.panel, pl, topY, K.panel, 0, -D / 2 + K.panel / 2);
  baseFronts(m, -W / 2, W / 2, face, pl, topY, rows);

  if (sink) sinkTop(m, counter, pl);
  else worktop(m, -W / 2, W / 2, -D / 2, D / 2, counter, K.top);
  if (hob) gasHob(m, counter, H);
  return m.build();
}

/** Worktop with an undermount bowl cut into it, and a pull-down tap on the wall behind, reaching the top of the box. */
function sinkTop(m: Model, counter: number, pl: number): void {
  const { W, D, H } = m;
  const T = K.top;
  const topY = counter - T;
  const bw = Math.max(0.2, Math.min(W - 0.16, 0.72));
  const bd = Math.max(0.2, Math.min(D - 0.2, 0.42));
  const strip = 0.035;
  const bz = D / 2 - 0.07 - bd / 2;
  const br = 0.025;
  // The stone overhangs the bowl a little; a rounded front strip runs along the edge.
  const cut = rrect(bw - 0.008, bd - 0.008, br - 0.004, 0, bz);
  m.part('worktop', plate(withHoles(rrect(W, D - strip, 0, 0, -strip / 2), cut), T, topY, 16));
  m.part('worktop', alongX(edgeProfile(D / 2 - strip, D / 2, topY, counter, K.topR), W, 0, 3));

  const depth = Math.min(0.2, topY - pl - 0.1);
  const wall: [number, number][] = [
    [0, topY],
    [-0.001, topY - 0.01],
    [-0.002, counter - depth + 0.02],
    [-0.008, counter - depth + 0.006],
    [-0.02, counter - depth],
  ];
  m.fixed(STAINLESS, sweep(wall, bw / 2, bd / 2, br, 0, 0, bz, 5));
  m.fixed(STAINLESS, plate(rrect(bw - 0.03, bd - 0.03, br, 0, bz), 0.002, counter - depth - 0.0015, 10));
  // Drain towards the front left, as in the reference.
  const dx = -bw * 0.28;
  const dz = bz + bd * 0.18;
  m.fixed(STAINLESS, disc(0.045, 0.003, dx, counter - depth, dz, 28));
  m.fixed(SHADOW, disc(0.034, 0.0035, dx, counter - depth, dz, 24));

  // Wall mixer: two arms from the wall, a horizontal body with a lever, a swivel gooseneck with a pull-down head.
  const back = -D / 2;
  const span = H - counter;
  const yb = counter + span * 0.36;
  const bz0 = back + Math.min(0.07, D * 0.12);
  const r = 0.0165;
  for (const s of [-1, 1]) {
    m.fixed(CHROME, cyl(0.028, 0.028, 0.012, s * 0.075, yb, back + 0.006, 'z', 24));
    m.fixed(CHROME, cyl(0.009, 0.009, bz0 - back, s * 0.075, yb, (back + bz0) / 2, 'z', 14));
  }
  m.fixed(CHROME, cyl(r, r, 0.19, 0, yb, bz0, 'x', 20));
  for (const s of [-1, 1]) m.fixed(CHROME, cyl(r * 1.05, r * 1.05, 0.012, s * 0.095, yb, bz0, 'x', 20));
  // The lever, on the right end, pointing forward and up.
  m.fixed(CHROME, cyl(0.011, 0.011, 0.03, 0.115, yb, bz0, 'x', 16));
  m.fixed(CHROME, rbox(0.014, 0.012, 0.075, 0.005, 0.126, yb + 0.012, bz0 + 0.035, 2));
  // Spout: up from the body, over in a gooseneck, down to the pull-down head.
  const sr = 0.0105;
  const yt = H - sr;
  const reach = Math.min(0.17, D * 0.3);
  m.fixed(CHROME, cyl(0.015, 0.015, 0.03, 0, yb + r * 0.6, bz0, 'y', 18));
  m.fixed(
    CHROME,
    tube(
      [
        [0, yb + 0.02, bz0],
        [0, yt - 0.09, bz0],
        [0, yt - 0.025, bz0 + 0.012],
        [0, yt, bz0 + reach * 0.45],
        [0, yt - 0.03, bz0 + reach * 0.85],
        [0, yt - 0.07, bz0 + reach],
      ],
      sr,
      false,
      12,
    ),
  );
  m.fixed(CHROME, cyl(0.0125, 0.014, 0.05, 0, yt - 0.12, bz0 + reach, 'y', 18));
}

/** Three-burner gas hob on black glass: a wok burner and two smaller ones under square cast supports, knobs at the front right. Top at H. */
function gasHob(m: Model, counter: number, H: number): void {
  const { W, D } = m;
  const hw = Math.min(0.78, W - 0.1);
  const hd = Math.min(0.51, D - 0.07);
  const hz = -0.005;
  const gt = Math.min(0.008, (H - counter) * 0.2);
  m.fixed(GLOSS, rbox(hw, gt, hd, 0.003, 0, counter, hz, 2));
  const g = counter + gt;
  const sh = H - g;
  const u = Math.min(hw, hd);
  const burners = [
    { x: -hw * 0.27, z: hz + hd * 0.02, r: u * 0.13, wok: true },
    { x: hw * 0.06, z: hz - hd * 0.2, r: u * 0.085, wok: false },
    { x: hw * 0.29, z: hz - hd * 0.06, r: u * 0.1, wok: false },
  ];
  const bh = Math.min(0.022, sh * 0.5);
  const bar = Math.min(0.009, sh * 0.2);
  for (const b of burners) {
    // Steel crown and rings, an enamelled cap.
    m.fixed(STEEL, lathe([[b.r * 1.08, 0], [b.r * 1.08, bh * 0.3], [b.r, bh * 0.5], [b.r * 0.35, bh * 0.5]], b.x, g, b.z, 32));
    const rings = b.wok ? [b.r, b.r * 0.55] : [b.r];
    for (const r of rings) m.fixed(STEEL, lathe([[r * 0.72, bh * 0.5], [r * 0.8, bh * 0.72], [r * 0.74, bh * 0.76], [r * 0.6, bh * 0.76]], b.x, g, b.z, 32));
    const rc = rings[rings.length - 1]! * 0.62;
    m.fixed(CAST, lathe([[rc, bh * 0.72], [rc * 0.97, bh * 0.92], [rc * 0.5, bh], [0.001, bh]], b.x, g, b.z, 28));
    // Square cast-iron support: a frame on four feet, a finger reaching in from each side.
    const s = b.r * 1.55 + 0.012;
    const y = H - bar;
    m.fixed(CAST, rbox(2 * s, bar, bar, 0.003, b.x, y, b.z - s, 2));
    m.fixed(CAST, rbox(2 * s, bar, bar, 0.003, b.x, y, b.z + s, 2));
    m.fixed(CAST, rbox(bar, bar, 2 * s, 0.003, b.x - s, y, b.z, 2));
    m.fixed(CAST, rbox(bar, bar, 2 * s, 0.003, b.x + s, y, b.z, 2));
    const finger = s - b.r * 1.12;
    for (const [fx, fz, along] of [
      [1, 0, 'x'],
      [-1, 0, 'x'],
      [0, 1, 'z'],
      [0, -1, 'z'],
    ] as const) {
      const c = s - finger / 2;
      if (along === 'x') m.fixed(CAST, rbox(finger, bar, bar * 0.8, 0.003, b.x + fx * c, y, b.z, 2));
      else m.fixed(CAST, rbox(bar * 0.8, bar, finger, 0.003, b.x, y, b.z + fz * c, 2));
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.fixed(CAST, cyl(0.004, 0.004, y - g + 0.001, b.x + sx * s, g, b.z + sz * s, 'y', 8));
  }
  // Knobs along the front right.
  const kz = hz + hd / 2 - 0.045;
  const kr = Math.min(0.018, hw * 0.024);
  const kh = Math.min(0.024, sh * 0.6);
  for (let i = 0; i < 3; i++) {
    const kx = hw * 0.1 + i * kr * 3.6;
    m.fixed(CAST, cyl(kr * 1.12, kr * 1.15, 0.004, kx, g, kz, 'y', 24));
    m.fixed(CAST, cyl(kr * 0.92, kr, kh - 0.004, kx, g + 0.004, kz, 'y', 24));
    m.fixed(STEEL, box(kr * 0.2, 0.001, kr * 1.3, kx, g + kh - 0.0004, kz));
  }
}

/* ------------------------------------------------------------ corner unit */

/**
 * Blind L-shaped corner base unit: walls at the back (-Z) and on the `hand`
 * side (default 'left', -X), a bi-fold pair of gola doors at the inner corner,
 * an L of quartz on top.
 */
export function buildDlifeCorner(entry: CatalogEntry, ctx?: BuildContext): THREE.Object3D {
  const m = new Model(entry, ctx);
  const { W, D, H } = m;
  const s = param<'left' | 'right'>(entry, 'hand', 'left') === 'left' ? -1 : 1;
  const L = Math.max(0.3, Math.min(0.6, Math.min(W, D) - 0.2));
  const topY = H - K.top;
  const pl = Math.min(K.plinth, topY * 0.2);
  const xWall = (s * W) / 2;
  const xIn = s * (W / 2 - L);
  const xFar = (-s * W) / 2;
  const zIn = -D / 2 + L;
  const zFace = zIn - K.overhang;
  const xFace = xIn + s * K.overhang;
  const door: Row[] = [{ h: 1, cols: 1, kind: 'door' }];

  m.part('worktop', box(L, K.top, L, (xWall + xIn) / 2, topY, -D / 2 + L / 2));
  worktop(m, Math.min(xIn, xFar), Math.max(xIn, xFar), -D / 2, zIn, H);
  const legB = s < 0 ? edgeProfile(xWall, xIn, topY, H, K.topR) : edgeProfile(xIn, xWall, topY, H, 0, K.topR);
  m.part('worktop', alongZ(legB, D / 2 - zIn, (zIn + D / 2) / 2, 3));

  // Back leg: a door from the corner to the far end, an end panel there.
  const a0 = Math.min(xFace, xFar);
  const a1 = Math.max(xFace, xFar);
  baseFronts(m, a0, a1, zFace, pl, topY, door);
  board(m, K.panel, 0, topY, zFace - GOLA.depth - 0.002 + D / 2, xFar + s * (K.panel / 2), (zFace - GOLA.depth - 0.002 - D / 2) / 2);
  board(m, Math.abs(xFar - xWall) - 2 * K.panel, pl, topY, K.panel, (xFar + xWall) / 2, -D / 2 + K.panel / 2);

  // Side leg: built facing +Z about the origin, turned to face the room and moved into place.
  const len = D / 2 - zFace;
  const turnY = s < 0 ? Math.PI / 2 : -Math.PI / 2;
  const zMid = (zFace + D / 2) / 2;
  baseFronts(
    moved(m, (g) => g.rotateY(turnY).translate(xFace, 0, zMid)),
    -len / 2,
    len / 2,
    0,
    pl,
    topY,
    door,
  );
  const endW = L - K.overhang - K.front - 0.004;
  board(m, endW, 0, topY, K.panel, xWall - (s * endW) / 2, D / 2 - K.panel / 2);
  board(m, K.panel, pl, topY, D - L, xWall - s * (K.panel / 2), (zIn + D / 2) / 2);
  return m.build();
}

/* -------------------------------------------------------------- wall units */

/** Wall-unit carcass: sides, top, a recessed bottom and a back, from the wall to z = inner. */
function wallCarcass(p: Parts, W: number, D: number, H: number, inner: number): void {
  const P = K.panel;
  const back = -D / 2;
  for (const sx of [-1, 1]) board(p, P, 0, H, inner - back, sx * (W / 2 - P / 2), (back + inner) / 2);
  board(p, W - 2 * P, H - P, H, inner - back, 0, (back + inner) / 2);
  board(p, W - 2 * P, 0.004, 0.004 + P, inner - back - 0.004, 0, (back + inner - 0.004) / 2);
}

/**
 * Wall unit with handle-less doors (white gloss or charcoal) and a warm light
 * strip underneath. Params: `rows` (default one row: one door, two above 750 mm).
 */
export function buildDlifeWall(entry: CatalogEntry, ctx?: BuildContext): THREE.Object3D {
  const m = new Model(entry, ctx);
  const { W, D, H } = m;
  const face = D / 2;
  const inner = face - K.front - 0.002;
  wallCarcass(m, W, D, H, inner);
  m.part('carcass', box(W - 2 * K.panel, H - 2 * K.panel, 0.008, 0, K.panel, -D / 2 + 0.004));
  m.fixed(LED, box(W - 2 * K.panel - 0.03, 0.004, 0.012, 0, 0, inner - 0.03));
  plainGrid(m, { x0: -W / 2, x1: W / 2, y0: 0, y1: H, face, rows: param<Row[]>(entry, 'rows', doorRow(W)) });
  return lightStrips(m.build(), LED);
}

/**
 * Glass wall unit: two lift-up flaps of tinted glass in black aluminium frames,
 * a light interior with a shelf where the flaps meet, warm LED strips up both
 * sides behind the glass and a light strip underneath. Params: `flaps` (2).
 */
export function buildDlifeGlassWall(entry: CatalogEntry, ctx?: BuildContext): THREE.Object3D {
  const m = new Model(entry, ctx);
  const { W, D, H } = m;
  const P = K.panel;
  const fd = 0.02;
  const face = D / 2;
  const inner = face - fd - 0.003;
  const back = -D / 2;
  wallCarcass(m, W, D, H, inner);
  // Interior: a light back panel and the shelves, seen through the glass.
  m.fixed(INTERIOR, box(W - 2 * P, H - 2 * P - 0.004, 0.008, 0, P + 0.004, back + 0.004));
  const n = Math.max(1, Math.round(param(entry, 'flaps', 2)));
  const fh = (H - 0.004) / n;
  for (let i = 1; i < n; i++) m.fixed(INTERIOR, rbox(W - 2 * P - 0.002, 0.016, inner - back - 0.05, 0.002, 0, 0.004 + i * fh - 0.008, (back + 0.008 + inner - 0.04) / 2, 1));
  // LEDs: up both sides just behind the glass, and under the unit.
  const fw = Math.min(0.022, W * 0.05);
  for (const sx of [-1, 1]) m.fixed(LED, box(0.008, H - 2 * P - 0.02, 0.008, sx * (W / 2 - fw - 0.012), P + 0.01, inner - 0.03));
  m.fixed(LED, box(W - 2 * P - 0.03, 0.004, 0.012, 0, 0, inner - 0.03));

  // Flaps: a frame of black profile round a tinted pane, one above the other.
  for (let i = 0; i < n; i++) {
    const y0 = 0.004 + i * fh + K.gap / 2;
    const y1 = 0.004 + (i + 1) * fh - K.gap / 2;
    const w = W - K.gap;
    const z = face - fd / 2;
    m.part('handles', rbox(fw, y1 - y0, fd, 0.002, -w / 2 + fw / 2, y0, z, 1));
    m.part('handles', rbox(fw, y1 - y0, fd, 0.002, w / 2 - fw / 2, y0, z, 1));
    m.part('handles', rbox(w - 2 * fw, fw, fd, 0.002, 0, y0, z, 1));
    m.part('handles', rbox(w - 2 * fw, fw * 1.4, fd, 0.002, 0, y1 - fw * 1.4, z, 1));
    m.fixed(GLASS, box(w - 2 * fw + 0.008, y1 - y0 - 2.4 * fw + 0.008, 0.005, 0, y0 + fw - 0.004, z));
  }
  return bronzeGlass(lightStrips(lightStrips(m.build(), LED, CABINET_GLOW), INTERIOR, INTERIOR_GLOW));
}

/* ------------------------------------------------------------------ hood */

/**
 * Angled chimney hood (Faber style) in a walnut casing: a walnut panel on the
 * wall, a black glass visor sloping down from the wall to a steel chin with
 * filters and lights underneath, and a walnut duct box from the visor to the
 * top of the box. Mounted with the wall units, so its top lines up with theirs.
 */
export function buildDlifeHood(entry: CatalogEntry, ctx?: BuildContext): THREE.Object3D {
  const m = new Model(entry, ctx);
  const { W, D, H } = m;
  const back = -D / 2;
  const P = K.panel;
  m.part('casing', rbox(W, H, P, 0.0015, 0, 0, back + P / 2, 1));
  const zb = back + P;
  const chin = Math.min(0.06, H * 0.09);
  const hTop = Math.min(0.56, H * 0.78);
  const hw = W - 0.004;
  // Steel chin: the full depth, a slim intake slot on its front, filters and two lights underneath.
  m.part('body', rbox(hw, chin, D / 2 - zb, 0.004, 0, 0, (zb + D / 2) / 2, 2));
  m.fixed(SHADOW, box(hw * 0.6, Math.min(0.006, chin * 0.12), 0.002, 0, chin * 0.42, D / 2 - 0.0005));
  const fz = (zb + D / 2) / 2 - 0.02;
  for (const s of [-1, 1]) {
    m.fixed(SHADOW, box(hw * 0.32, 0.0008, (D / 2 - zb) * 0.55, s * hw * 0.2, -0.0002, fz));
    m.fixed('#fff4dc', disc(0.022, 0.0015, s * hw * 0.42, -0.0003, D / 2 - 0.06, 20));
  }
  // The angled body: a wedge from the chin up to the wall, its face black glass.
  const zf = D / 2 - 0.012;
  const zt = zb + Math.min(0.06, D * 0.15);
  const wedge = new THREE.Shape();
  wedge.moveTo(zb, chin - 0.002);
  wedge.lineTo(zf, chin - 0.002);
  wedge.lineTo(zt, hTop);
  wedge.lineTo(zb, hTop);
  wedge.closePath();
  m.fixed(GLOSS, alongX(wedge, hw, 0, 1));
  // Glass panel proud of the wedge face, and touch controls near its top.
  const ang = Math.atan2(hTop - chin, zf - zt);
  const len = Math.hypot(hTop - chin, zf - zt);
  // Tilting a flat part by `ang` about X lays it on the slope; its normal is then (0, cos, sin).
  const ny = Math.cos(ang);
  const nz = Math.sin(ang);
  const glassG = rbox(hw - 0.006, 0.006, len, 0.002, 0, -0.003, 0, 2).rotateX(ang);
  m.fixed(GLOSS, glassG.translate(0, (chin + hTop) / 2 + 0.003 * ny, (zf + zt) / 2 + 0.003 * nz));
  for (let i = 0; i < 4; i++) {
    const t = 0.14;
    const cy = hTop - (hTop - chin) * t + 0.0062 * ny;
    const cz = zt + (zf - zt) * t + 0.0062 * nz;
    m.fixed('metal.white', disc(0.004, 0.001, 0, -0.0005, 0, 12).rotateX(ang).translate(hw * 0.18 + i * 0.03, cy, cz));
  }
  // Duct casing: a walnut box from the visor to the top.
  const dw = Math.min(0.34, W * 0.4);
  const dd = Math.min(0.26, (D - P) * 0.6);
  m.part('casing', rbox(dw, H - hTop + 0.002, dd, 0.002, 0, hTop - 0.002, zb + dd / 2, 2));
  return lightStrips(m.build(), '#fff4dc');
}

/* ------------------------------------------------------------- tall unit */

/**
 * Tall microwave unit: three gola drawers up to worktop height, a built-in
 * microwave in a walnut-framed opening, white gloss doors above to 2170, a
 * walnut plinth and end panel. Params: `end` 'right' | 'left' | 'both' |
 * 'none' (the walnut end panel, default right), `loft` (a loft door above
 * 2170 when the box is taller).
 */
export function buildDlifeTall(entry: CatalogEntry, ctx?: BuildContext): THREE.Object3D {
  const m = new Model(entry, ctx);
  const { W, D, H } = m;
  const P = K.panel;
  const end = param<'right' | 'left' | 'both' | 'none'>(entry, 'end', 'right');
  const endL = end === 'left' || end === 'both';
  const endR = end === 'right' || end === 'both';
  const loft = param(entry, 'loft', false) && H > 2.17 + 0.25;
  const top = loft ? 2.17 : H;
  const face = D / 2 - 0.004;
  const inner = face - K.front - 0.004;
  const pl = Math.min(K.plinth, H * 0.05);
  const x0 = -W / 2 + (endL ? P : 0);
  const x1 = W / 2 - (endR ? P : 0);

  // Carcass sides, or full-depth walnut end panels standing proud of the fronts.
  for (const [sx, isEnd] of [
    [-1, endL],
    [1, endR],
  ] as const) {
    const x = sx * (W / 2 - P / 2);
    if (isEnd) board(m, P, 0, H, D, x, 0);
    else {
      board(m, P, 0, pl, face - K.plinthRecess + D / 2, x, (face - K.plinthRecess - D / 2) / 2);
      board(m, P, pl, H, inner + D / 2, x, (inner - D / 2) / 2);
    }
  }
  // Boards between the sides: inside the carcass sides, up to an end panel.
  const ix0 = endL ? x0 : x0 + P;
  const ix1 = endR ? x1 : x1 - P;
  board(m, ix1 - ix0, top - P, top, inner + D / 2, (ix0 + ix1) / 2, (inner - D / 2) / 2);
  dPlinth(m, x0 + 0.001, x1 - 0.001, face, pl);

  // Drawers up to the worktop line.
  const yD = Math.min(0.87, top * 0.4);
  golaGrid(m, {
    x0,
    x1,
    y0: pl,
    y1: yD,
    face,
    rows: [
      { h: 0.31, cols: 1, kind: 'drawer' },
      { h: 0.33, cols: 1, kind: 'drawer' },
      { h: 0.36, cols: 1, kind: 'drawer' },
    ],
  });
  // The microwave opening, lined in walnut, the oven set inside.
  const nh = Math.min(0.46, top * 0.21);
  const yM = yD + nh;
  const lining = Math.min(0.42, D * 0.7);
  const lz = face - lining / 2;
  board(m, x1 - x0, yD, yD + P, lining, (x0 + x1) / 2, lz);
  board(m, x1 - x0, yM - P, yM, lining, (x0 + x1) / 2, lz);
  for (const sx of [x0 + P / 2, x1 - P / 2]) board(m, P, yD + P, yM - P, lining, sx, lz);
  microwaveInsert(m, (x0 + x1) / 2, yD + P + 0.003, x1 - x0 - 2 * P - 0.006, nh - 2 * P - 0.006, face - 0.012);
  // Doors above, to the top of the unit; a loft door above that.
  plainGrid(m, {
    x0,
    x1,
    y0: yM,
    y1: top,
    face,
    rows: [
      { h: 0.55, cols: W > 0.75 ? 2 : 1, kind: 'door' },
      { h: 0.45, cols: W > 0.75 ? 2 : 1, kind: 'door' },
    ],
  });
  if (loft) {
    board(m, ix1 - ix0, H - P, H, inner + D / 2, (ix0 + ix1) / 2, (inner - D / 2) / 2);
    plainGrid(m, { x0, x1, y0: top, y1: H, face, rows: [{ h: 1, cols: W > 0.75 ? 2 : 1, kind: 'door' }] });
  }
  return m.build();
}

/** Generators of the kitchen half of the family, registered through `dlife.fixtures.ts`. */
export const DLIFE_KITCHEN_GENERATORS: Record<string, (entry: CatalogEntry, ctx?: BuildContext) => THREE.Object3D> = {
  dlifeKitchenBase: buildDlifeBase,
  dlifeKitchenCorner: buildDlifeCorner,
  dlifeKitchenWall: buildDlifeWall,
  dlifeKitchenGlassWall: buildDlifeGlassWall,
  dlifeHoodAngled: buildDlifeHood,
  dlifeKitchenTall: buildDlifeTall,
};
