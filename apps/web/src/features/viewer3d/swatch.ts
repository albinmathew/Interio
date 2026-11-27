/**
 * Swatch images for the finishes palette: a small cut of the finish's texture, tinted
 * the way the 3D view tints it. Finishes without a texture have no image (the caller
 * shows their flat colour).
 */
import { MATERIALS, parseMuralFinish } from '@interio/core';
import { featureSwatch, hasPaintedSwatch, muralThumbnail, paintTiles, textureSpecFor, tintToward } from '@interio/scene3d';
import { useEffect, useState } from 'react';
import { tintPixels } from './finishes';

const SIZE = 96;
const ready = new Map<string, string>();
const pending = new Map<string, Promise<string | null>>();

/** A built-in mural's swatch: the painting itself, small. */
function muralSwatch(id: string): Promise<string | null> {
  const mural = parseMuralFinish(id);
  if (mural?.source.kind !== 'builtin') return Promise.resolve(null);
  const { dado } = mural;
  const art = mural.source.art;
  return new Promise((resolve) => {
    // Painting takes a few milliseconds: let the panel draw first.
    setTimeout(() => {
      try {
        // Painted at the shape it is shown at (the area above the panelling, or the whole square), at twice the size for sharp screens.
        const painted = dado ? muralThumbnail(art, SIZE * 2, Math.round(SIZE * 1.2)) : muralThumbnail(art, SIZE * 2, SIZE * 2);
        const url = dado ? withPanelling(painted) : Promise.resolve(painted);
        void url.then((u) => {
          ready.set(id, u);
          resolve(u);
        });
      } catch {
        resolve(null);
      }
    }, 0);
  });
}

/** The mural swatch with cream beadboard across its lower part, as on the wall. */
function withPanelling(painted: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = SIZE;
      canvas.height = SIZE;
      const ctx = canvas.getContext('2d')!;
      // The painting above, the panelling below.
      const top = Math.round(SIZE * 0.6);
      ctx.drawImage(img, 0, 0, SIZE, top);
      ctx.fillStyle = '#efe6d4';
      ctx.fillRect(0, top, SIZE, SIZE - top);
      ctx.fillStyle = '#d6c9b0';
      for (let x = 4; x < SIZE; x += 8) ctx.fillRect(x, top, 1, SIZE - top);
      ctx.fillStyle = '#f7f1e6';
      ctx.fillRect(0, top, SIZE, 3);
      ctx.fillStyle = '#cbbda2';
      ctx.fillRect(0, top + 3, SIZE, 1);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => resolve(painted);
    img.src = painted;
  });
}

/** A designed wall's swatch, painted in code (the inlay strips, the grooves, the mosaic band). */
function paintedSwatch(id: string): Promise<string | null> {
  return new Promise((resolve) => {
    setTimeout(() => {
      try {
        const url = featureSwatch(id, SIZE);
        if (url) ready.set(id, url);
        resolve(url);
      } catch {
        resolve(null);
      }
    }, 0);
  });
}

const hasSwatch = (id: string): boolean => !!textureSpecFor(id) || parseMuralFinish(id)?.source.kind === 'builtin' || hasPaintedSwatch(id);

function build(id: string): Promise<string | null> {
  if (parseMuralFinish(id)) return muralSwatch(id);
  if (hasPaintedSwatch(id)) return paintedSwatch(id);
  const spec = textureSpecFor(id);
  const def = MATERIALS[id];
  if (!spec || !def) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const pattern = spec.pattern;
        let canvas: HTMLCanvasElement;
        if (pattern?.kind === 'tiles') {
          // Large tiles: four of them, cut from the stone and painted as the floor paints them.
          canvas = paintTiles(img, SIZE, { count: 2, size: 1.6, tone: spec.avg, figure: pattern.figure ?? 1, crop: 0.8, grout: pattern.grout }).color;
        } else {
          canvas = document.createElement('canvas');
          canvas.width = canvas.height = SIZE;
          const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
          ctx.drawImage(img, 0, 0, SIZE, SIZE);
          const pixels = ctx.getImageData(0, 0, SIZE, SIZE);
          tintPixels(pixels.data, tintToward(def.color, spec.avg));
          ctx.putImageData(pixels, 0, 0);
        }
        const url = canvas.toDataURL('image/jpeg', 0.85);
        ready.set(id, url);
        resolve(url);
      } catch {
        resolve(null);
      }
    };
    // Missing file: the flat colour stays.
    img.onerror = () => resolve(null);
    img.src = `/textures/${spec.set}/swatch.jpg`;
  });
}

/** Data URL of the finish's swatch once it is ready; null for flat colours and while it loads. */
export function useSwatch(id: string): string | null {
  const [url, setUrl] = useState<string | null>(() => ready.get(id) ?? null);
  useEffect(() => {
    let alive = true;
    setUrl(ready.get(id) ?? null);
    if (ready.has(id) || !hasSwatch(id)) return;
    let p = pending.get(id);
    if (!p) {
      p = build(id);
      pending.set(id, p);
    }
    void p.then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [id]);
  return url;
}
