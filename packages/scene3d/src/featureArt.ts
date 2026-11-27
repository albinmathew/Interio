/**
 * Canvas painting of the designed finishes (layouts in `featureSpecs.ts`, pixel maths in
 * `texturePixels.ts`): the mottled walls with grooves or black inlays, the stone tile with
 * its mosaic band, and large-format floor tiles cut from a stone set. Browser only.
 */
import { MATERIALS } from '@interio/core';
import { GROOVED_FINISH, GROOVES, INLAY, INLAY_FINISH, MOSAIC, MOSAIC_FINISH, grooveHeights, inlayLines, mosaicCells, seeded } from './featureSpecs';
import { hexToLinear } from './materialSpecs';
import { byteToLinear, groovedPixels, linearToByte, mottlePixels, normalsFromHeights } from './texturePixels';

export interface PaintedMaps {
  color: HTMLCanvasElement;
  normal: HTMLCanvasElement | null;
}

function canvas(width: number, height: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}

function fromPixels(data: Uint8ClampedArray, width: number, height: number): HTMLCanvasElement {
  const c = canvas(width, height);
  c.getContext('2d')!.putImageData(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, width, height), 0, 0);
  return c;
}

/* ------------------------------------------------------------ mottled walls */

/** Metres one tile of the mottled finish covers (the inlay wall paints it at this scale). */
export const MOTTLE_TILE = GROOVES.pitch * GROOVES.perRepeat;

const mottles = new Map<string, HTMLCanvasElement>();

/** The mottled finish in `color`, one seamless tile of `MOTTLE_TILE` metres. Shared per colour. */
function mottleTile(color: string, size = 1024): HTMLCanvasElement {
  const key = `${color}@${size}`;
  let c = mottles.get(key);
  if (!c) {
    c = fromPixels(mottlePixels(size, color, 7).color, size, size);
    mottles.set(key, c);
  }
  return c;
}

/** One repeat of the grooved wall (`MOTTLE_TILE` metres square), in `color`. */
export function paintGrooved(color: string, size = 2048): PaintedMaps {
  const g = groovedPixels(size, color, MOTTLE_TILE, grooveHeights(), GROOVES);
  return { color: fromPixels(g.color, size, size), normal: fromPixels(g.normal, size, size) };
}

/** Pixels per metre of a painted wall run: sharp enough for 6 mm strips, within every GPU's texture limit. */
export function inlayDensity(length: number, height: number): number {
  return Math.min(520, 4096 / Math.max(length, height, 0.1));
}

/**
 * A whole run of the inlay wall, `length` x `height` metres: the mottled finish in `color`
 * at its real scale with the black metal strips of `inlayLines` over it, once.
 */
export function paintInlayWall(length: number, height: number, color: string): HTMLCanvasElement {
  const d = inlayDensity(length, height);
  const w = Math.max(1, Math.round(length * d));
  const h = Math.max(1, Math.round(height * d));
  const c = canvas(w, h);
  const ctx = c.getContext('2d')!;
  const tile = mottleTile(color);
  const pattern = ctx.createPattern(tile, 'repeat')!;
  const k = (MOTTLE_TILE * d) / tile.width;
  pattern.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0]));
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, w, h);
  const sx = w / length;
  const sy = h / height;
  const width = Math.max(1.6, INLAY.width * sx);
  for (const line of inlayLines(length, height)) {
    const x = line.x * sx - width / 2;
    const top = (height - line.y1) * sy;
    const bottom = (height - line.y0) * sy;
    ctx.fillStyle = INLAY.color;
    ctx.fillRect(x, top, width, bottom - top);
    // The polished edge of the strip catches the light.
    ctx.fillStyle = 'rgba(150,150,150,0.35)';
    ctx.fillRect(x, top, Math.max(0.6, width * 0.22), bottom - top);
  }
  return c;
}

/* ------------------------------------------------------------ mosaic band */

/**
 * One repeat of the stone tile with its mosaic band (`MOSAIC.repeat` x `MOSAIC.repeatV`
 * metres): sandy stone-look tiles in courses, the band of small squares in mixed tones,
 * light grout, a granular surface. Painted in the true colours, with a normal map for the grout.
 */
export function paintMosaic(width = 2048): PaintedMaps {
  const pxm = width / MOSAIC.repeat;
  const height = Math.round(MOSAIC.repeatV * pxm);
  const c = canvas(width, height);
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = MOSAIC.groutColor;
  ctx.fillRect(0, 0, width, height);
  const r = seeded(4242);
  const cells = mosaicCells();
  const shade = (hex: string, k: number) => {
    const [a, b, d] = hexToLinear(hex);
    return `rgb(${linearToByte(a * k)},${linearToByte(b * k)},${linearToByte(d * k ** 1.2)})`;
  };
  // Which pixels are tile faces (the rest is grout).
  const face = new Uint8Array(width * height);
  for (const cell of cells) {
    const k = cell.kind === 'tile' ? 1 + (r() - 0.5) * 0.06 : 1 + (r() - 0.5) * 0.1;
    ctx.fillStyle = shade(cell.color, k);
    const x0 = Math.round(cell.x0 * pxm);
    const x1 = Math.round(cell.x1 * pxm);
    const y0 = Math.round(height - cell.y1 * pxm);
    const y1 = Math.round(height - cell.y0 * pxm);
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let y = Math.max(0, y0); y < Math.min(height, y1); y++) face.fill(1, y * width + x0, y * width + Math.min(width, x1));
  }
  // Granular stone: the mottle at a small scale over the tiles, plus speckles; the grout stays smooth.
  const img = ctx.getImageData(0, 0, width, height);
  const g = mottlePixels(512, '#ffffff', 31, { clouds: 0.035, detail: 0.06, grain: 0.09 }).color;
  const heights = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      if (!face[p]) continue;
      const i = p * 4;
      // The grain tile is 512 px across, two canvas pixels to each of its own.
      const k = byteToLinear(g[(((y >> 1) & 511) * 512 + ((x >> 1) & 511)) * 4]!);
      img.data[i] = linearToByte(byteToLinear(img.data[i]!) * k);
      img.data[i + 1] = linearToByte(byteToLinear(img.data[i + 1]!) * k);
      img.data[i + 2] = linearToByte(byteToLinear(img.data[i + 2]!) * k);
      heights[p] = 1 + (k - 1) * 0.5;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { color: c, normal: fromPixels(normalsFromHeights(heights, width, height, 1.2), width, height) };
}

/* ------------------------------------------------------------ tiled floors */

export interface TilesOptions {
  /** Tiles across one repeat. */
  count: number;
  /** Metres of one repeat. */
  size: number;
  /** The colour the tiles are painted in (sRGB hex). */
  tone: string;
  /** How much of the stone's own figure (veining, clouds) shows: 1 as is, less for fainter. */
  figure: number;
  /** How much of the source each tile shows (1 the whole image, 0.5 a quarter of it). */
  crop?: number;
  /** Grout darkness, 0 (invisible) to 1 (black). */
  grout?: number;
  seed?: number;
}

/**
 * Large-format floor tiles, `count` x `count` over one repeat, each cut from its own part of
 * a stone image (turned a random quarter) so no two neighbours match, repainted in `tone`
 * with the stone's figure at strength `figure`, and a fine grout joint between them.
 */
export function paintTiles(source: CanvasImageSource & { width: number; height: number }, n: number, opts: TilesOptions): PaintedMaps {
  const { count, size, tone, figure, crop = 0.5, grout = 0.18, seed = 9 } = opts;
  const c = canvas(n, n);
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const r = seeded(seed);
  const cell = n / count;
  const sw = source.width * crop;
  const sh = source.height * crop;
  for (let j = 0; j < count; j++) {
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(i * cell, j * cell, cell, cell);
      ctx.clip();
      ctx.translate((i + 0.5) * cell, (j + 0.5) * cell);
      ctx.rotate(Math.floor(r() * 4) * (Math.PI / 2));
      ctx.drawImage(source, r() * (source.width - sw), r() * (source.height - sh), sw, sh, -cell / 2, -cell / 2, cell, cell);
      ctx.restore();
    }
  }
  const img = ctx.getImageData(0, 0, n, n);
  const d = img.data;
  let mean = 0;
  for (let i = 0; i < d.length; i += 4) mean += 0.2126 * byteToLinear(d[i]!) + 0.7152 * byteToLinear(d[i + 1]!) + 0.0722 * byteToLinear(d[i + 2]!);
  mean /= d.length / 4;
  const [tr, tg, tb] = hexToLinear(tone);
  const joint = Math.max(1, (0.0025 * n) / size);
  const heights = new Float32Array(n * n);
  const tileTone = Array.from({ length: count * count }, () => 1 + (r() - 0.5) * 0.04);
  for (let y = 0; y < n; y++) {
    const ty = Math.min(count - 1, Math.floor(y / cell));
    const dy = Math.min(y + 0.5 - ty * cell, (ty + 1) * cell - (y + 0.5));
    for (let x = 0; x < n; x++) {
      const tx = Math.min(count - 1, Math.floor(x / cell));
      const dx = Math.min(x + 0.5 - tx * cell, (tx + 1) * cell - (x + 0.5));
      const p = y * n + x;
      const i = p * 4;
      const lum = 0.2126 * byteToLinear(d[i]!) + 0.7152 * byteToLinear(d[i + 1]!) + 0.0722 * byteToLinear(d[i + 2]!);
      let k = Math.max(0.2, 1 + figure * (lum / mean - 1)) * tileTone[ty * count + tx]!;
      // The joint: a fine line, softened over a pixel.
      const edge = Math.min(dx, dy);
      const inJoint = Math.max(0, Math.min(1, joint / 2 + 0.5 - edge));
      k *= 1 - grout * inJoint;
      d[i] = linearToByte(tr * k);
      d[i + 1] = linearToByte(tg * k);
      d[i + 2] = linearToByte(tb * k);
      heights[p] = -inJoint;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { color: c, normal: fromPixels(normalsFromHeights(heights, n, n, 2), n, n) };
}

/* ------------------------------------------------------------ swatches */

const swatches = new Map<string, string>();

/** True for the finishes whose swatch is painted here rather than cut from a texture set. */
export function hasPaintedSwatch(finishId: string): boolean {
  return finishId === INLAY_FINISH || finishId === GROOVED_FINISH || finishId === MOSAIC_FINISH;
}

/**
 * A palette swatch of a designed wall, as a data URL: a stretch of the inlay wall, the
 * grooved finish, or the mosaic band with tiles above and below. Null for other finishes.
 */
export function featureSwatch(finishId: string, size = 96): string | null {
  if (!hasPaintedSwatch(finishId)) return null;
  const key = `${finishId}@${size}`;
  const done = swatches.get(key);
  if (done) return done;
  const color = MATERIALS[finishId]?.color ?? '#d2c3a6';
  const out = canvas(size, size);
  const ctx = out.getContext('2d')!;
  if (finishId === INLAY_FINISH) {
    // A 1.6 m stretch of a 2.7 m wall, middle height.
    const wall = paintInlayWall(1.6, 2.7, color);
    const k = wall.width / 1.6;
    ctx.drawImage(wall, 0, 0.55 * k, wall.width, 1.6 * k, 0, 0, size, size);
  } else if (finishId === GROOVED_FINISH) {
    const g = paintGrooved(color, 512).color;
    ctx.drawImage(g, 0, 0, g.width * 0.6, g.height * 0.6, 0, 0, size, size);
  } else {
    // From 0.9 to 1.7 m above the floor: tiles, the band, tiles.
    const m = paintMosaic(1024).color;
    const pxm = m.width / MOSAIC.repeat;
    ctx.drawImage(m, 0, m.height - 1.7 * pxm, 0.8 * pxm, 0.8 * pxm, 0, 0, size, size);
  }
  const url = out.toDataURL('image/jpeg', 0.85);
  swatches.set(key, url);
  return url;
}
