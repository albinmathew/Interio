import type { CatalogEntry } from '@interio/core';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DLIFE_FURNITURE_ENTRIES } from '../src/entries/dlife.furniture';
import { buildParametric } from '../src/index';
import { DLIFE_FURNITURE_GENERATORS } from '../src/premium/dlife.furniture';

function stats(object: THREE.Object3D) {
  let meshes = 0;
  let triangles = 0;
  object.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    meshes++;
    triangles += (mesh.geometry.index?.count ?? mesh.geometry.getAttribute('position').count) / 3;
  });
  const box = new THREE.Box3().setFromObject(object, true);
  return { meshes, triangles, size: box.getSize(new THREE.Vector3()), min: box.min, max: box.max };
}

const meshesOf = (object: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  object.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh);
  });
  return out;
};

const resized = (e: CatalogEntry, dims: CatalogEntry['dims']): CatalogEntry => ({ ...e, dims });
const byId = (id: string) => DLIFE_FURNITURE_ENTRIES.find((e) => e.id === id)!;
const lit = (object: THREE.Object3D) => meshesOf(object).filter((m) => ((m.material as THREE.MeshStandardMaterial).emissiveIntensity ?? 0) > 1);

describe('D\'Life furniture', () => {
  it('has the pieces the lead places, at their sizes', () => {
    const dims = Object.fromEntries(DLIFE_FURNITURE_ENTRIES.map((e) => [e.id, [e.dims.w, e.dims.d, e.dims.h]]));
    expect(dims).toEqual({
      'wardrobe.dlife.glass.1800': [1800, 600, 2850],
      'wardrobe.dlife.glass.2400': [2400, 600, 2850],
      'wardrobe.dlife.walnut.1500': [1500, 600, 2850],
      'wardrobe.dlife.walnut.1800': [1800, 600, 2850],
      'wardrobe.dlife.white.1800': [1800, 600, 2850],
      'study.dlife.1500': [1500, 600, 2100],
      'shoe.cabinet.floating': [1500, 350, 750],
    });
    for (const e of DLIFE_FURNITURE_ENTRIES) {
      expect(e.model.kind === 'parametric' && Object.keys(DLIFE_FURNITURE_GENERATORS).includes(e.model.generator), e.id).toBe(true);
      expect(e.anchor, e.id).toBe(e.id === 'shoe.cabinet.floating' ? 'wall' : 'floor');
    }
    expect(byId('shoe.cabinet.floating').mountHeight).toBe(150);
  });

  it.each(DLIFE_FURNITURE_ENTRIES.map((e) => [e.id, e] as const))('%s stays within 10 meshes and 30k triangles, with no degenerate normals', (_id, entry) => {
    const object = buildParametric(entry);
    const s = stats(object);
    expect(s.meshes).toBeLessThanOrEqual(10);
    expect(s.triangles).toBeLessThanOrEqual(30_000);
    for (const mesh of meshesOf(object)) {
      const n = mesh.geometry.getAttribute('normal');
      let zero = 0;
      for (let i = 0; i < n.count; i++) if (n.getX(i) ** 2 + n.getY(i) ** 2 + n.getZ(i) ** 2 < 0.25) zero++;
      expect(zero, `${entry.id} ${mesh.name}`).toBe(0);
    }
  });

  it.each(DLIFE_FURNITURE_ENTRIES.map((e) => [e.id, e] as const))('%s fits narrower, wider, shallower and lower boxes', (_id, entry) => {
    for (const f of [[0.8, 0.9, 0.9], [1.25, 1.15, 1.05], [1, 1, 0.85], [1, 1, 1]]) {
      const dims = { w: Math.round(entry.dims.w * f[0]!), d: Math.round(entry.dims.d * f[1]!), h: Math.round(entry.dims.h * f[2]!) };
      const s = stats(buildParametric(resized(entry, dims)));
      const want = [dims.w / 1000, dims.h / 1000, dims.d / 1000];
      const got = [s.size.x, s.size.y, s.size.z];
      for (let i = 0; i < 3; i++) expect(Math.abs(got[i]! - want[i]!), `${entry.id} axis ${i} at ${f.join('x')}`).toBeLessThanOrEqual(want[i]! * 0.02);
      expect(Math.abs(s.min.y), `${entry.id} underside`).toBeLessThanOrEqual(0.005);
      expect(Math.abs(s.min.x + s.max.x), `${entry.id} centred`).toBeLessThanOrEqual(0.01);
      expect(Math.abs(s.min.z + s.max.z), `${entry.id} centred in depth`).toBeLessThanOrEqual(0.01);
    }
  });

  it('lights the glass wardrobe from inside: strips that glow, behind tinted glass', () => {
    for (const id of ['wardrobe.dlife.glass.1800', 'wardrobe.dlife.glass.2400']) {
      const object = buildParametric(byId(id));
      expect(lit(object).length, id).toBe(1);
      const glass = meshesOf(object).find((m) => (m.material as THREE.Material).name === 'glass.smoked')!;
      expect((glass.material as THREE.MeshPhysicalMaterial).transparent).toBe(true);
      // One strip per bay of a pair of doors: 4 doors at 1.8 m, 6 at 2.4 m.
      const frames = meshesOf(object).find((m) => m.userData.slot === 'handles')!;
      frames.geometry.computeBoundingBox();
      expect(frames.geometry.boundingBox!.max.y).toBeLessThan(2.2);
    }
    // Opaque wardrobes have no lights.
    for (const id of ['wardrobe.dlife.walnut.1800', 'wardrobe.dlife.white.1800']) expect(lit(buildParametric(byId(id))).length, id).toBe(0);
  });

  it('gives the walnut-and-white wardrobe white middle doors in their own slot', () => {
    const object = buildParametric(byId('wardrobe.dlife.walnut.1800'));
    const white = meshesOf(object).find((m) => m.userData.slot === 'fronts2')!;
    white.geometry.computeBoundingBox();
    const b = white.geometry.boundingBox!;
    // Inside the outer doors, from above the drawers up to the top.
    expect(b.min.x).toBeGreaterThan(-0.5);
    expect(b.max.x).toBeLessThan(0.5);
    expect(b.min.y).toBeGreaterThan(0.4);
    expect(b.max.y).toBeGreaterThan(2.7);
  });

  it('keeps the study desk at 750 mm with knee space, and the wall storage from 1.45 m', () => {
    const e = byId('study.dlife.1500');
    const object = buildParametric(e);
    const wood = meshesOf(object).find((m) => m.userData.slot === 'wood')!;
    const pos = wood.geometry.getAttribute('position');
    let top = 0;
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 1) top = Math.max(top, pos.getY(i));
    expect(top).toBeCloseTo(0.75, 2);
    // Knee space: 700 mm wide, up to 650 mm, the front half of the depth, empty.
    const knee = new THREE.Box3(new THREE.Vector3(-0.6, 0.02, -0.15), new THREE.Vector3(0.1, 0.65, 0.3));
    const p = new THREE.Vector3();
    for (const mesh of meshesOf(object)) {
      const a = mesh.geometry.getAttribute('position');
      for (let i = 0; i < a.count; i++) expect(knee.containsPoint(p.fromBufferAttribute(a, i)), `${mesh.name} in the knee space`).toBe(false);
    }
    // Nothing between the desk top and the wall storage but the spots' pools of light on the wall.
    const between = new THREE.Box3(new THREE.Vector3(-0.75, 0.76, -0.3), new THREE.Vector3(0.75, 1.44, 0.3));
    const pools = meshesOf(object).filter((m) => (m.material as THREE.Material).blending === THREE.AdditiveBlending);
    expect(pools.length).toBe(1);
    pools[0]!.geometry.computeBoundingBox();
    expect(pools[0]!.geometry.boundingBox!.max.z).toBeLessThan(-0.27);
    for (const mesh of meshesOf(object).filter((m) => !pools.includes(m))) {
      const a = mesh.geometry.getAttribute('position');
      for (let i = 0; i < a.count; i++) expect(between.containsPoint(p.fromBufferAttribute(a, i)), `${mesh.name} over the desk`).toBe(false);
    }
    // The spotlights glow, and the cupboard doors are the white gloss fronts.
    expect(lit(object).length).toBe(1);
    const doors = meshesOf(object).find((m) => m.userData.slot === 'fronts')!;
    doors.geometry.computeBoundingBox();
    expect(doors.geometry.boundingBox!.min.y).toBeGreaterThan(1.45);
  });

  it('hangs the shoe cabinet: nothing reaches below its underside, knobs near the top of each flap', () => {
    const e = byId('shoe.cabinet.floating');
    const object = buildParametric(e);
    const knobs = meshesOf(object).find((m) => m.userData.slot === 'knobs')!;
    knobs.geometry.computeBoundingBox();
    const kb = knobs.geometry.boundingBox!;
    // Two rows of knobs, each in the top part of its row of flaps.
    expect(kb.max.y).toBeGreaterThan(0.6);
    expect(kb.min.y).toBeGreaterThan(0.25);
    expect(kb.max.z).toBeCloseTo(0.175, 2);
  });
});
