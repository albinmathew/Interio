/**
 * Premium generators: the D'Life fixtures family. The modular kitchen lives in
 * `dlife.kitchen.ts`; this file adds the bathroom pieces (a wall-hung vessel
 * vanity, walnut corner shelves) and two ceiling fans, and registers the family.
 */
import type { CatalogEntry, FinishSlot } from '@interio/core';
import * as THREE from 'three';
import { DLIFE_KITCHEN_GENERATORS, GOLA } from './dlife.kitchen';
import { lightStrips, type Glow } from './glow';
import { K, SHADOW } from './kitchen';
import { disc, sweep } from './kitchen.kit';
import { Model, box, cyl, furnitureMaterial, lathe, param, rbox, slab, tube, turn, type BuildContext } from './kit';

const { PI } = Math;

/* ------------------------------------------------------------------ slots */

export const DLIFE_VANITY_SLOTS: FinishSlot[] = [
  { id: 'body', label: 'Cabinet', kind: 'lacquer', default: 'lacquer.graphite' },
  { id: 'trim', label: 'Trim', kind: 'wood', default: 'wood.walnut' },
  { id: 'top', label: 'Counter top', kind: 'stone', default: 'stone.granite.black' },
  { id: 'basin', label: 'Basin', kind: 'ceramic', default: 'ceramic.white' },
  { id: 'fittings', label: 'Mixer', kind: 'metal', default: 'metal.chrome' },
];
export const DLIFE_SHELF_SLOTS: FinishSlot[] = [{ id: 'shelf', label: 'Shelves', kind: 'wood', default: 'wood.walnut' }];
export const DLIFE_RING_FAN_SLOTS: FinishSlot[] = [
  { id: 'body', label: 'Motor and rod', kind: 'lacquer', default: 'lacquer.black.gloss' },
  { id: 'blades', label: 'Blades', kind: 'wood', default: 'wood.wenge' },
];
export const DLIFE_WHITE_FAN_SLOTS: FinishSlot[] = [
  { id: 'body', label: 'Motor and rod', kind: 'metal', default: 'metal.white' },
  { id: 'blades', label: 'Blades', kind: 'metal', default: 'metal.white' },
];

const RING = '#ffe6bf';
const RING_GLOW: Glow = { tint: new THREE.Color('#ffe2b4'), intensity: 2.6, surface: 1 };
const PROFILE = 'metal.black';
const DARK = 'lacquer.black.gloss';

/* ----------------------------------------------------------------- vanity */

/**
 * Wall-hung vanity: a charcoal cabinet with two doors (a black profile on
 * their top edges) under a walnut trim band, a speckled granite top with a
 * rounded front edge and corners, a round white vessel basin on it and a
 * tall single-lever mixer behind. The box runs from the cabinet's underside
 * (the entry's `mountHeight`) to the top of the mixer.
 */
export function buildDlifeVanity(entry: CatalogEntry, ctx?: BuildContext): THREE.Object3D {
  const m = new Model(entry, ctx);
  const { W, D, H } = m;
  const tapH = Math.min(0.34, H * 0.425);
  const counter = H - tapH;
  const T = Math.min(0.022, counter * 0.06);
  const band = Math.min(0.045, counter * 0.1);
  const over = Math.min(0.03, D * 0.06);
  const cabFront = D / 2 - over;
  const cw = W - 0.02;
  const back = -D / 2;
  const cd = cabFront - back;
  const cz = (back + cabFront) / 2;
  const bandY = counter - T - band;

  // Granite top: a bullnose run round a rounded rectangle, closed flat on top and below.
  const r = T / 2;
  const hw = W / 2;
  const hd = D / 2;
  const prof: [number, number][] = [[-Math.min(hw, hd), counter - T]];
  for (let i = 0; i <= 8; i++) {
    const a = -PI / 2 + (i / 8) * PI;
    prof.push([r * Math.cos(a) - r, counter - T / 2 + r * Math.sin(a)]);
  }
  prof.push([-r - 0.004, counter], [-Math.min(hw, hd), counter]);
  m.part('top', sweep(prof, hw, hd, Math.min(0.035, hd * 0.2), 0, 0, 0, 5));

  // Walnut trim band under the top, across the front and round the sides.
  const bt = 0.016;
  m.part('trim', rbox(cw, band, bt, 0.0015, 0, bandY, cabFront - bt / 2, 1));
  for (const sx of [-1, 1]) m.part('trim', rbox(bt, band, cd - bt, 0.0015, sx * (cw / 2 - bt / 2), bandY, cz - bt / 2, 1));

  // Cabinet: sides, bottom and back, two doors with a black cap on their top edges.
  const P = K.panel;
  const inner = cabFront - K.front - 0.003;
  for (const sx of [-1, 1]) m.part('body', rbox(P, bandY, inner - back, 0.0015, sx * (cw / 2 - P / 2), 0, (back + inner) / 2, 1));
  m.part('body', rbox(cw - 2 * P, P, inner - back, 0.0015, 0, 0, (back + inner) / 2, 1));
  m.part('body', box(cw - 2 * P, bandY - P, 0.008, 0, P, back + 0.004));
  const dw = cw / 2;
  for (const sx of [-1, 1]) {
    const cx = (sx * dw) / 2;
    const fw = dw - K.gap;
    const y0 = K.gap / 2;
    const y1 = bandY - K.gap;
    m.part('body', rbox(fw, y1 - y0 - GOLA.cap, K.front, K.frontR, cx, y0, cabFront - K.front / 2, 2));
    m.fixed(PROFILE, rbox(fw, GOLA.cap, K.front + 0.0015, 0.0008, cx, y1 - GOLA.cap, cabFront - K.front / 2 + 0.00075, 1));
    m.fixed(SHADOW, box(fw + K.gap, y1 - y0 + K.gap, 0.002, cx, y0 - K.gap / 2, cabFront - K.front - 0.0015));
  }

  // Vessel basin: a round bowl standing on the top, thick soft rim, a chrome drain.
  const R = Math.min(0.21, W * 0.24, D * 0.42);
  const bh = Math.min(0.145, tapH * 0.45);
  const bz = Math.min(0.03, D * 0.06);
  const bowl: [number, number][] = [
    [R * 0.62, 0],
    [R * 0.78, 0.004],
    [R * 0.92, bh * 0.2],
    [R * 0.985, bh * 0.5],
    [R, bh * 0.85],
    [R - 0.003, bh - 0.001],
    [R - 0.009, bh],
    [R - 0.014, bh - 0.004],
    [R - 0.016, bh - 0.016],
    [R * 0.88, bh * 0.55],
    [R * 0.62, bh * 0.22],
    [R * 0.3, bh * 0.12],
    [R * 0.16, bh * 0.11],
  ];
  m.part('basin', lathe(bowl, 0, counter, bz, 48));
  m.part('fittings', disc(R * 0.2, 0.003, 0, counter + bh * 0.105, bz, 28));
  m.fixed(SHADOW, disc(R * 0.13, 0.0035, 0, counter + bh * 0.105, bz, 20));

  // Tall mixer behind the basin, its spout reaching over the bowl.
  const mz = bz - R - Math.min(0.035, (bz - R - back) * 0.5);
  const tr = Math.min(0.02, tapH * 0.06);
  m.part('fittings', cyl(tr * 1.4, tr * 1.45, 0.006, 0, counter, mz, 'y', 24));
  m.part('fittings', cyl(tr, tr * 1.05, tapH - 0.035, 0, counter + 0.005, mz, 'y', 24));
  m.part('fittings', cyl(tr * 1.08, tr * 1.02, 0.018, 0, H - 0.03, mz, 'y', 24));
  const sy = counter + tapH * 0.68;
  const reach = R * 0.78;
  m.part(
    'fittings',
    tube(
      [
        [0, sy, mz],
        [0, sy + 0.006, mz + reach * 0.4],
        [0, sy - 0.004, mz + reach * 0.85],
        [0, sy - 0.022, mz + reach],
      ],
      tr * 0.5,
      false,
      12,
    ),
  );
  // Lever on top, pointing forward over the spout; its top is the top of the box.
  const lever = Math.min(0.07, tapH * 0.22);
  m.part('fittings', rbox(0.014, 0.012, lever, 0.004, 0, H - 0.012, mz + lever / 2 - 0.012, 2));
  return m.build();
}

/* ---------------------------------------------------------------- shelves */

/**
 * A pair of walnut floating corner shelves on hidden brackets, one above the
 * other: square boards against the back wall and the left-hand wall. The
 * lower one sits at the box's underside, the upper one at its top.
 * Params: `thickness` mm (38).
 */
export function buildDlifeCornerShelf(entry: CatalogEntry, ctx?: BuildContext): THREE.Object3D {
  const m = new Model(entry, ctx);
  const { W, D, H } = m;
  const t = Math.min(param(entry, 'thickness', 38) / 1000, H / 3);
  for (const y of [0, H - t]) m.part('shelf', rbox(W, t, D, 0.0015, 0, y, 0, 2));
  return m.build();
}

/* ------------------------------------------------------------------- fans */

/** A ceiling canopy and down-rod from `y0` (the motor's top) to the top of the box. */
function canopyAndRod(m: Model, H: number, y0: number, slot = 'body'): void {
  const ch = Math.min(0.06, (H - y0) * 0.45);
  m.part(slot, lathe([[0.012, H - ch], [0.048, H - ch + 0.004], [0.064, H - 0.014], [0.062, H], [0.001, H]], 0, 0, 0, 32));
  m.part(slot, cyl(0.012, 0.012, H - ch - y0 + 0.004, 0, y0 - 0.002, 0, 'y', 16));
}

/**
 * The blades' sweep, as an invisible mesh: a three-blade fan's blades reach
 * further on one side than the other, so its box would not be centred on the
 * hub. This circle of the full sweep keeps the box equal to the entry's
 * footprint (centred on the hub); it is never drawn, cast or picked.
 */
function sweepCircle(W: number, D: number, y: number): THREE.Mesh {
  const g = new THREE.CylinderGeometry(0.5, 0.5, 0.002, 24, 1, true).scale(W, 1, D).translate(0, y, 0);
  const mesh = new THREE.Mesh(g, furnitureMaterial(PROFILE));
  mesh.name = 'sweep';
  mesh.visible = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.layers.set(31);
  mesh.raycast = () => {};
  return mesh;
}

/**
 * Glossy three-blade ceiling fan with an LED ring light under the motor
 * (dark brown, as in the bedrooms): a short rod, a squat motor drum whose
 * underside is a lit ring round a dark centre, and three long paddle blades
 * on dark irons.
 */
export function buildDlifeRingFan(entry: CatalogEntry, ctx?: BuildContext): THREE.Object3D {
  const m = new Model(entry, ctx);
  const { W, D, H } = m;
  const motorH = Math.min(0.1, H * 0.34);
  const mr = 0.11;
  // Motor drum, its underside recessed for the ring light.
  m.part(
    'body',
    lathe(
      [
        [0.088, 0.003],
        [0.104, 0.004],
        [mr, 0.016],
        [mr, motorH - 0.018],
        [mr - 0.008, motorH - 0.004],
        [0.05, motorH],
        [0.013, motorH + 0.004],
      ],
      0,
      0,
      0,
      48,
    ),
  );
  // The recess wall, drawn top down so it faces inwards.
  m.part('body', lathe([[0.062, 0.016], [0.062, 0.002]], 0, 0, 0, 40));
  m.fixed(RING, lathe([[0.062, 0], [0.088, 0], [0.088, 0.004], [0.062, 0.004]], 0, 0, 0, 48));
  m.fixed(DARK, disc(0.058, 0.002, 0, 0.012, 0, 36));
  canopyAndRod(m, H, motorH);

  // Blades: paddles widening to a square tip, slightly pitched, on dark irons.
  const reach = Math.min(W, D) / 2;
  const root = 0.15;
  const len = reach - root;
  const by = motorH * 0.42;
  const bt = 0.007;
  const w0 = Math.min(0.085, len * 0.2);
  const w1 = Math.min(0.12, len * 0.27);
  const shape = new THREE.Shape();
  shape.moveTo(root, -w0 / 2);
  shape.lineTo(root + len * 0.75, -w1 / 2);
  shape.lineTo(reach - 0.012, -w1 / 2 + 0.004);
  shape.quadraticCurveTo(reach, -w1 / 2 + 0.006, reach, -w1 / 2 + 0.02);
  shape.lineTo(reach, w1 / 2 - 0.02);
  shape.quadraticCurveTo(reach, w1 / 2 - 0.006, reach - 0.012, w1 / 2 - 0.004);
  shape.lineTo(root + len * 0.75, w1 / 2);
  shape.lineTo(root, w0 / 2);
  shape.closePath();
  for (let k = 0; k < 3; k++) {
    const a = PI / 2 + (k * 2 * PI) / 3;
    const blade = turn(slab(shape, bt, 0, -bt / 2, 0, 0.0025), 0.12, 0, 0);
    const iron = rbox(root - 0.03, 0.01, 0.04, 0.003, 0.08 + (root - 0.03) / 2, -bt / 2 - 0.01, 0, 2);
    m.part('blades', blade.rotateY(a).translate(0, by, 0));
    m.part('body', iron.rotateY(a).translate(0, by, 0));
  }
  const fan = lightStrips(m.build(), RING, RING_GLOW);
  fan.add(sweepCircle(W, D, by));
  return fan;
}

/**
 * White four-blade ceiling fan: canopy and a long down-rod, a rounded motor
 * with a black underside, four narrow flat blades with rounded tips. Each
 * blade reaches the edge of the box along its axis.
 */
export function buildDlifeWhiteFan(entry: CatalogEntry, ctx?: BuildContext): THREE.Object3D {
  const m = new Model(entry, ctx);
  const { W, D, H } = m;
  const motorH = Math.min(0.12, H * 0.3);
  m.fixed(DARK, lathe([[0.001, 0], [0.07, 0], [0.086, 0.004], [0.09, 0.014], [0.001, 0.014]], 0, 0, 0, 40));
  m.part(
    'body',
    lathe(
      [
        [0.09, 0.012],
        [0.098, 0.02],
        [0.104, motorH * 0.5],
        [0.096, motorH * 0.82],
        [0.06, motorH * 0.97],
        [0.016, motorH + 0.004],
      ],
      0,
      0,
      0,
      44,
    ),
  );
  // A thin trim ring round the motor's waist.
  m.part('body', cyl(0.106, 0.106, 0.006, 0, motorH * 0.42, 0, 'y', 44));
  canopyAndRod(m, H, motorH);

  const by = motorH * 0.4;
  const root = 0.12;
  for (let k = 0; k < 4; k++) {
    const reach = (k % 2 === 0 ? W : D) / 2;
    const len = reach - root;
    const bw = Math.min(0.09, len * 0.2);
    const shape = new THREE.Shape();
    shape.moveTo(root, -bw * 0.42);
    shape.lineTo(reach - bw / 2, -bw / 2);
    shape.absarc(reach - bw / 2, 0, bw / 2, -PI / 2, PI / 2, false);
    shape.lineTo(root, bw * 0.42);
    shape.closePath();
    const blade = turn(slab(shape, 0.005, 0, -0.0025, 0, 0.0015), 0.06, 0, 0);
    const iron = rbox(root, 0.008, 0.032, 0.003, root / 2 + 0.03, -0.01, 0, 2);
    const a = (k * PI) / 2;
    m.part('blades', blade.rotateY(a).translate(0, by, 0));
    m.part('body', iron.rotateY(a).translate(0, by, 0));
  }
  return m.build();
}

/** Generators of this family, registered by `premium/index.ts`. */
export const DLIFE_FIXTURES_GENERATORS: Record<string, (entry: CatalogEntry, ctx?: BuildContext) => THREE.Object3D> = {
  ...DLIFE_KITCHEN_GENERATORS,
  dlifeVanityVessel: buildDlifeVanity,
  dlifeShelfCorner: buildDlifeCornerShelf,
  dlifeFanRing: buildDlifeRingFan,
  dlifeFanWhite4: buildDlifeWhiteFan,
};
