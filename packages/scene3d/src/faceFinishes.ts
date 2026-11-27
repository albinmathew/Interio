/**
 * Designed walls painted once across a whole run of wall, like a mural: the inlay wall
 * (`wall.texture.inlay`), whose strips are laid out over the run rather than repeating.
 * Same face mapping as murals (`muralSpecs.ts`): the mesh keeps its metre UVs and the
 * texture transform places the painting, so openings cut through it where they cut the
 * wall and the path tracer shows it in the same place.
 */
import { resolveSurfaceFinish } from '@interio/core';
import { invalidate } from '@react-three/fiber';
import * as THREE from 'three';
import { paintInlayWall } from './featureArt';
import { isFaceMappedFeature } from './featureSpecs';
import type { MuralFace } from './murals';
import { faceExtent, faceRunsLeftward, muralTransform, type FaceExtent } from './muralSpecs';

const paintings = new Map<string, Promise<THREE.Texture | null>>();

/**
 * The part of the wall a face-mapped finish covers: the run along the wall (the face, or the
 * in-line run `span` it is part of) and from the floor to the top of the face.
 */
export function featureRegion(uvs: ArrayLike<number>, span?: { u0: number; u1: number } | null): FaceExtent {
  const own = faceExtent(uvs);
  return { u0: Math.min(own.u0, span?.u0 ?? own.u0), u1: Math.max(own.u1, span?.u1 ?? own.u1), v0: 0, v1: Math.max(own.v1, 0.1) };
}

/** One painting per finish and size of run, shared by every piece of that run. */
function painting(finishId: string, color: string, length: number, height: number): Promise<THREE.Texture | null> {
  const key = `${finishId}@${Math.round(length * 1000)}x${Math.round(height * 1000)}@${color}`;
  let p = paintings.get(key);
  if (!p) {
    p = new Promise((resolve) => {
      // Painting takes a moment: let the frame with the flat colour go out first.
      setTimeout(() => {
        try {
          const t = new THREE.CanvasTexture(paintInlayWall(length, height, color));
          t.colorSpace = THREE.SRGBColorSpace;
          t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
          t.anisotropy = 8;
          resolve(t);
        } catch {
          resolve(null);
        }
      }, 0);
    });
    paintings.set(key, p);
  }
  return p;
}

/**
 * A new material showing a face-mapped finish across one wall face (the part of `span`,
 * the run of in-line walls showing it, that this face covers); null for other finishes.
 * Starts as the finish's flat colour. Dispose it when done.
 */
export function createFaceFeatureMaterial(finishId: string, face: MuralFace, span?: { u0: number; u1: number } | null): THREE.MeshStandardMaterial | null {
  const def = resolveSurfaceFinish(finishId, 'wall');
  if (!isFaceMappedFeature(finishId) || !def) return null;
  const material = new THREE.MeshStandardMaterial({ name: def.id, color: def.color, roughness: def.roughness, metalness: 0 });
  if (typeof document === 'undefined') return material;
  const region = featureRegion(face.uvs, span);
  const length = region.u1 - region.u0;
  const height = region.v1 - region.v0;
  const mirror = faceRunsLeftward(face.positions, face.normals, face.uvs, face.indices);
  let disposed = false;
  let placed: THREE.Texture | null = null;
  material.addEventListener('dispose', () => {
    disposed = true;
    placed?.dispose();
  });
  void painting(finishId, def.color, length, height).then((texture) => {
    if (disposed || !texture) return;
    const t = texture.clone();
    // Painted at the run's own shape, so the transform only places it: no crop, no stretch.
    const { repeat, offset } = muralTransform(region, length / height, mirror);
    t.repeat.set(repeat[0], repeat[1]);
    t.offset.set(offset[0], offset[1]);
    placed = t;
    material.map = t;
    material.color.set('#ffffff');
    material.needsUpdate = true;
    invalidate();
  });
  return material;
}
