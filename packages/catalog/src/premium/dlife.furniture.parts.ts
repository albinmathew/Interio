/**
 * Shared pieces of the D'Life fit-out furniture (`dlife.furniture.ts`): inset fronts,
 * the charcoal reveals behind them, bar and profile pulls, and the glowing parts. Back
 * against the wall at -Z, front +Z, as everywhere in the catalog.
 */
import * as THREE from 'three';
import { type G } from './decor.parts';
import { glowOf, type Glow } from './glow';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { box, lathe, rbox, type Model } from './kit';

/** The charcoal laminate of every carcass inside, and the reveals behind the fronts. */
export const INTERIOR = 'lacquer.graphite';
/** LED strips and spotlight lenses (emissive after build). No other part uses this colour. */
export const LED = '#ffe6c2';
/** The soft halo round a spotlight's lens (emissive after build, dimmer than the lens). */
export const HALO = '#ffd9a6';
/** Gap between neighbouring fronts. */
export const GAP = 0.003;
/** Thickness of a door or drawer front. */
export const FRONT_T = 0.018;

/** Strips and lenses: bright enough to bloom in the walk view, like the crockery unit's. */
export const LED_GLOW: Glow = { tint: new THREE.Color('#ffe0b0'), intensity: 5, surface: 1 };
/** The halo: a warm wash, well under the lens. */
export const HALO_GLOW: Glow = { tint: new THREE.Color('#ffd7a0'), intensity: 0.6, surface: 1 };

/**
 * An inset front (door, drawer or flap) filling x0..x1, y0..y1 less half the gap on each
 * side, its face at zFace.
 */
export function front(m: Model, slot: string, x0: number, x1: number, y0: number, y1: number, zFace: number, t = FRONT_T): void {
  m.part(slot, rbox(x1 - x0 - GAP, y1 - y0 - GAP, t, 0.0015, (x0 + x1) / 2, y0 + GAP / 2, zFace - t / 2, 1));
}

/** The dark board behind a field of fronts, so the 3 mm gaps between them read. */
export function reveal(m: Model, x0: number, x1: number, y0: number, y1: number, zFace: number, t = FRONT_T): void {
  m.fixed(INTERIOR, box(x1 - x0, y1 - y0, 0.004, (x0 + x1) / 2, y0, zFace - t - 0.003));
}

/**
 * A slim bar pull on two square posts, vertical (`axis` y) or horizontal (x): `len`
 * long, centred on (x, y), its front at zFace + proj.
 */
export function barPull(m: Model, slot: string, axis: 'x' | 'y', x: number, y: number, len: number, zFace: number, proj: number, bar = 0.012): void {
  const t = 0.008;
  const zb = zFace + proj - t / 2;
  const post = 0.008;
  const inset = Math.min(0.03, len * 0.12);
  if (axis === 'y') {
    m.part(slot, rbox(bar, len, t, 0.002, x, y - len / 2, zb, 1));
    for (const s of [-1, 1]) m.part(slot, box(post, post, proj - t, x, y + s * (len / 2 - inset) - post / 2, zFace + (proj - t) / 2));
  } else {
    m.part(slot, rbox(len, bar, t, 0.002, x, y - bar / 2, zb, 1));
    for (const s of [-1, 1]) m.part(slot, box(post, post, proj - t, x + s * (len / 2 - inset), y - post / 2, zFace + (proj - t) / 2));
  }
}

/**
 * The stepped bar pull of the walnut-and-white wardrobe: two flat bars, the upper one
 * set 6 mm to the left of the lower, overlapping at a jog in the middle. Vertical,
 * centred on (x, y), `len` long overall.
 */
export function steppedPull(m: Model, slot: string, x: number, y: number, len: number, zFace: number, proj: number): void {
  const w = 0.012;
  const t = 0.008;
  const jog = 0.006;
  const lap = 0.04;
  const half = (len + lap) / 2;
  const zb = zFace + proj - t / 2;
  m.part(slot, rbox(w, half, t, 0.002, x, y - len / 2, zb, 1));
  m.part(slot, rbox(w, half, t, 0.002, x - jog, y + len / 2 - half, zb, 1));
  // Posts at both ends, a bridge across the jog.
  const post = 0.008;
  m.part(slot, box(post, post, proj - t, x, y - len / 2 + 0.02, zFace + (proj - t) / 2));
  m.part(slot, box(post, post, proj - t, x - jog, y + len / 2 - 0.02 - post, zFace + (proj - t) / 2));
  m.part(slot, box(w + jog, lap * 0.5, t * 0.8, x - jog / 2, y - lap / 4, zb - t * 0.1));
}

/**
 * The black L-profile pull of the white wardrobe, on one door at its meeting edge:
 * a web standing off the door along the edge and a face plate turned towards the
 * door's middle. `edge` is the door's edge x, `dir` points into the door (+1 or -1).
 */
export function profilePull(m: Model, slot: string, edge: number, dir: number, y0: number, len: number, zFace: number, proj: number): void {
  const web = 0.004;
  const face = 0.019;
  m.part(slot, box(web, len, proj, edge + (dir * web) / 2, y0, zFace + proj / 2));
  m.part(slot, rbox(face, len, 0.005, 0.0015, edge + (dir * face) / 2, y0, zFace + proj - 0.0025, 1));
}

/** The same profile laid along the top edge of a drawer: centred on x, the top of the web at yTop. */
export function profilePullFlat(m: Model, slot: string, x: number, yTop: number, len: number, zFace: number, proj: number): void {
  const web = 0.004;
  const face = 0.026;
  m.part(slot, box(len, web, proj, x, yTop - web, zFace + proj / 2));
  m.part(slot, rbox(len, face, 0.005, 0.0015, x, yTop - face, zFace + proj - 0.0025, 1));
}

/** A small round knob, its face to +Z, reaching `proj` in front of zFace. */
export function knob(x: number, y: number, zFace: number, r = 0.0125, proj = 0.025): G {
  const p: [number, number][] = [
    [0, 0],
    [r * 0.45, 0],
    [r * 0.45, proj * 0.5],
    [r * 0.9, proj * 0.7],
    [r, proj * 0.85],
    [r * 0.92, proj],
    [0, proj],
  ];
  return lathe(p, 0, 0, 0, 16).rotateX(Math.PI / 2).translate(x, y, zFace);
}

/** A round puck spotlight under a board: the lens (LED) and a larger, dimmer halo round it. */
export function spot(m: Model, x: number, yUnder: number, z: number, r = 0.02): void {
  m.fixed(INTERIOR, new THREE.CylinderGeometry(r * 1.35, r * 1.35, 0.004, 20).translate(x, yUnder - 0.002, z));
  m.fixed(LED, new THREE.CylinderGeometry(r, r * 0.9, 0.003, 20).translate(x, yUnder - 0.0055, z));
  m.fixed(HALO, new THREE.RingGeometry(r * 1.35, r * 2.3, 24).rotateX(Math.PI / 2).translate(x, yUnder - 0.0006, z));
}

/** A pool of light a spot throws on the board or wall behind it: top centre at (x, yTop), on the plane z, facing +Z. */
export interface Pool {
  x: number;
  yTop: number;
  z: number;
  w: number;
  h: number;
}

/** The pools' colour (as a name: a custom colour, so a valid furniture finish). */
export const POOL = '#ffcf94';

let poolMaterial: THREE.MeshStandardMaterial | null = null;

/**
 * The scalloped wash a downlight throws on a wall close behind it: brightest along an
 * arch a little under the light, fading downwards and to the sides. Drawn additively, so
 * it brightens whatever is behind it and never darkens it.
 */
function poolLook(): THREE.MeshStandardMaterial {
  if (poolMaterial) return poolMaterial;
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const v = (j + 0.5) / n; // 1 at the top
      const dx = (u - 0.5) / 0.5;
      const dy = (v - 0.5) / 0.5;
      const d = Math.sqrt(dx * dx + dy * dy);
      const edge = Math.min(1, Math.max(0, (1 - d) / 0.45));
      const a = edge * edge * (3 - 2 * edge) * Math.pow(Math.min(1, v * 1.15), 1.4);
      const k = (j * n + i) * 4;
      data[k] = data[k + 1] = data[k + 2] = Math.round(255 * a);
      data[k + 3] = 255;
    }
  }
  const map = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  poolMaterial = new THREE.MeshStandardMaterial({
    name: POOL,
    color: '#000000',
    roughness: 1,
    metalness: 0,
    emissive: new THREE.Color(POOL),
    emissiveIntensity: 0.55,
    alphaMap: map,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    envMapIntensity: 0,
  });
  return poolMaterial;
}

/** Adds the pools of light as one mesh of their own: UVs across each pool, for the falloff. */
export function addPools(group: THREE.Group, pools: Pool[]): void {
  if (!pools.length) return;
  const parts = pools.map((p) => new THREE.PlaneGeometry(p.w, p.h).translate(p.x, p.yTop - p.h / 2, p.z));
  const geometry = mergeGeometries(parts, false)!;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, poolLook());
  mesh.name = POOL;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 2;
  group.add(mesh);
}

const warmCopies = new WeakMap<THREE.Material, THREE.Material>();

/**
 * Lights a built model: the LED parts glow, the halos glow faintly and add to what is
 * behind them, and parts named `warm` (a lit interior) take a faint warm glow, as if
 * the strips lit them. Copies of the shared materials, keeping their names.
 */
export function lightUp<T extends THREE.Object3D>(object: T, warm?: string): T {
  object.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material) || mesh.userData.slot) return;
    const name = mesh.material.name;
    if (name === LED) {
      mesh.material = glowOf(mesh.material, LED_GLOW);
      mesh.castShadow = false;
    } else if (name === HALO) {
      mesh.material = glowOf(mesh.material, HALO_GLOW);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    } else if (warm && name === warm) {
      let m = warmCopies.get(mesh.material);
      if (!m) {
        const src = mesh.material as THREE.MeshStandardMaterial;
        m = new THREE.MeshStandardMaterial({
          name: src.name,
          color: src.color.clone(),
          map: src.map ?? null,
          roughness: 0.6,
          metalness: 0,
          emissive: new THREE.Color('#ffd9a8'),
          emissiveIntensity: 0.35,
        });
        warmCopies.set(mesh.material, m);
      }
      mesh.material = m;
    }
  });
  return object;
}
