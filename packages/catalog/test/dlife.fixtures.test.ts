import type { CatalogEntry } from '@interio/core';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DLIFE_FIXTURES_ENTRIES, DLIFE_WALL_MOUNT } from '../src/entries/dlife.fixtures';
import { TALL } from '../src/entries/kitchen';
import { buildParametric } from '../src/index';
import { DLIFE_FIXTURES_GENERATORS } from '../src/premium/dlife.fixtures';

const byId = (id: string) => DLIFE_FIXTURES_ENTRIES.find((e) => e.id === id)!;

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

const resized = (e: CatalogEntry, dims: CatalogEntry['dims']): CatalogEntry => ({ ...e, dims });

/** The top of a slot's mesh, in metres above the item's underside. */
function slotTop(object: THREE.Object3D, slot: string): number {
  let top = -Infinity;
  object.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || mesh.userData.slot !== slot) return;
    mesh.geometry.computeBoundingBox();
    top = Math.max(top, mesh.geometry.boundingBox!.max.y);
  });
  return top;
}

describe("D'Life fixtures", () => {
  it('has the pieces, sizes and anchors the reference fit-out needs', () => {
    const got = Object.fromEntries(DLIFE_FIXTURES_ENTRIES.map((e) => [e.id, [e.dims.w, e.dims.d, e.dims.h, e.anchor, e.mountHeight ?? 0]]));
    expect(got).toEqual({
      'kitchen.dlife.base.drawers.600': [600, 600, 870, 'floor', 0],
      'kitchen.dlife.base.drawers.900': [900, 600, 870, 'floor', 0],
      'kitchen.dlife.base.door.600': [600, 600, 870, 'floor', 0],
      'kitchen.dlife.sink.900': [900, 600, 1250, 'floor', 0],
      'kitchen.dlife.hob.900': [900, 600, 920, 'floor', 0],
      'kitchen.dlife.corner': [900, 900, 870, 'floor', 0],
      'kitchen.dlife.wall.600': [600, 350, 720, 'wall', 1450],
      'kitchen.dlife.wall.900': [900, 350, 720, 'wall', 1450],
      'kitchen.dlife.wall.glass.450': [450, 350, 720, 'wall', 1450],
      'kitchen.dlife.wall.glass.600': [600, 350, 720, 'wall', 1450],
      'kitchen.dlife.wall.dark.600': [600, 350, 720, 'wall', 1450],
      'kitchen.dlife.wall.dark.900': [900, 350, 720, 'wall', 1450],
      'kitchen.dlife.tall.microwave.600': [600, 580, 2170, 'floor', 0],
      'hood.dlife.angled': [900, 400, 720, 'wall', 1450],
      'vanity.dlife.vessel.900': [900, 500, 800, 'floor', 300],
      'shelf.corner.walnut': [300, 300, 450, 'wall', 1100],
      'fan.ceiling.ring': [1200, 1200, 300, 'ceiling', 2700],
      'fan.ceiling.white4': [1200, 1200, 420, 'ceiling', 2580],
    });
    for (const e of DLIFE_FIXTURES_ENTRIES) expect(e.model.kind === 'parametric' && e.model.generator in DLIFE_FIXTURES_GENERATORS, e.id).toBe(true);
  });

  it('lines the kitchen up: every worktop at 870 mm, wall units, hood and tall unit topping out at 2170', () => {
    const counters = DLIFE_FIXTURES_ENTRIES.filter((e) => e.slots?.some((s) => s.id === 'worktop'));
    expect(counters.map((e) => e.id).sort()).toEqual(
      ['kitchen.dlife.base.door.600', 'kitchen.dlife.base.drawers.600', 'kitchen.dlife.base.drawers.900', 'kitchen.dlife.corner', 'kitchen.dlife.hob.900', 'kitchen.dlife.sink.900'].sort(),
    );
    for (const e of counters) expect(slotTop(buildParametric(e), 'worktop'), e.id).toBeCloseTo(0.87, 3);
    const upper = DLIFE_FIXTURES_ENTRIES.filter((e) => e.id.includes('.wall.') || e.id.startsWith('hood.'));
    expect(upper.length).toBe(7);
    for (const e of upper) {
      expect(e.mountHeight, e.id).toBe(DLIFE_WALL_MOUNT);
      expect(e.mountHeight! + e.dims.h, e.id).toBe(TALL);
    }
    expect(byId('kitchen.dlife.tall.microwave.600').dims.h).toBe(TALL);
    // Fronts of base and tall units stand the same distance from the wall, so a run reads flush.
    const frontOf = (e: CatalogEntry) => {
      let z = -Infinity;
      buildParametric(e).traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || mesh.userData.slot !== 'fronts') return;
        mesh.geometry.computeBoundingBox();
        z = Math.max(z, mesh.geometry.boundingBox!.max.z + e.dims.d / 2000);
      });
      return z;
    };
    const base = frontOf(byId('kitchen.dlife.base.drawers.600'));
    expect(base).toBeCloseTo(0.58, 3);
    expect(Math.abs(frontOf(byId('kitchen.dlife.tall.microwave.600')) - base)).toBeLessThanOrEqual(0.005);
  });

  it.each(DLIFE_FIXTURES_ENTRIES.map((e) => [e.id, e] as const))('%s stays within 10 meshes and 30k triangles, with sound normals', (_id, entry) => {
    const object = buildParametric(entry);
    const s = stats(object);
    expect(s.meshes).toBeLessThanOrEqual(10);
    expect(s.triangles).toBeLessThanOrEqual(30_000);
    object.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const n = mesh.geometry.getAttribute('normal');
      let bad = 0;
      for (let i = 0; i < n.count; i++) if (!(n.getX(i) ** 2 + n.getY(i) ** 2 + n.getZ(i) ** 2 > 0.25)) bad++;
      expect(bad, `${entry.id} ${mesh.name}`).toBe(0);
    });
  });

  it.each(DLIFE_FIXTURES_ENTRIES.map((e) => [e.id, e] as const))('%s fits narrower, wider, shallower and taller boxes', (_id, entry) => {
    for (const f of [
      [0.8, 0.9, 0.9],
      [1.25, 1.15, 1.08],
      [1, 1, 0.94],
      [1, 1, 1],
    ]) {
      const dims = { w: Math.round(entry.dims.w * f[0]!), d: Math.round(entry.dims.d * f[1]!), h: Math.round(entry.dims.h * f[2]!) };
      const s = stats(buildParametric(resized(entry, dims)));
      const want = [dims.w / 1000, dims.h / 1000, dims.d / 1000];
      const got = [s.size.x, s.size.y, s.size.z];
      for (let i = 0; i < 3; i++) expect(Math.abs(got[i]! - want[i]!), `${entry.id} axis ${i} at ${f.join('x')}`).toBeLessThanOrEqual(want[i]! * 0.02);
      expect(Math.abs(s.min.y), `${entry.id} underside`).toBeLessThanOrEqual(0.005);
      expect(Math.abs(s.min.x + s.max.x), `${entry.id} centred x`).toBeLessThanOrEqual(0.01);
      expect(Math.abs(s.min.z + s.max.z), `${entry.id} centred z`).toBeLessThanOrEqual(0.01);
    }
  });

  it('lights the LEDs and keeps the ring fan centred on its hub', () => {
    const emissive = (e: CatalogEntry) => {
      let lit = 0;
      buildParametric(e).traverse((o) => {
        if (!(o as THREE.Mesh).isMesh) return;
        const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat.emissiveIntensity > 0 && mat.emissive.getHex() !== 0) lit++;
      });
      return lit;
    };
    for (const id of ['kitchen.dlife.wall.glass.600', 'kitchen.dlife.wall.600', 'fan.ceiling.ring', 'hood.dlife.angled']) expect(emissive(byId(id)), id).toBeGreaterThan(0);
    const fan = buildParametric(byId('fan.ceiling.ring'));
    const sweep = fan.getObjectByName('sweep') as THREE.Mesh;
    expect(sweep.visible).toBe(false);
    expect(sweep.layers.isEnabled(0)).toBe(false);
    // The hub (the canopy at the ceiling) is at the origin, so the fan hangs where it is placed.
    const pos = (fan.getObjectByName('body') as THREE.Mesh).geometry.getAttribute('position');
    const top = new THREE.Box3();
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0.29) top.expandByPoint(new THREE.Vector3().fromBufferAttribute(pos, i));
    expect(Math.abs(top.min.x + top.max.x)).toBeLessThan(0.002);
    expect(Math.abs(top.min.z + top.max.z)).toBeLessThan(0.002);
  });

  it('offers the charcoal fronts as a finish of the same units', () => {
    const e = byId('kitchen.dlife.base.drawers.900');
    expect(e.slots!.find((s) => s.id === 'fronts')!.default).toBe('wood.walnut');
    const charcoal = buildParametric(e, { fronts: 'lacquer.graphite' });
    let name = '';
    charcoal.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && o.userData.slot === 'fronts') name = ((o as THREE.Mesh).material as THREE.Material).name;
    });
    expect(name).toBe('lacquer.graphite');
  });
});
