/**
 * Pixel work behind the texture maps: tinting a colour map towards a finish colour,
 * baking cloth shading from a normal map, evening out roughness maps, and the procedural
 * patterns (flutes, slats, wainscot panels). Pure: RGBA byte arrays in, out, no DOM.
 */
import { hexToLinear } from './materialSpecs';

const LIN = Float32Array.from({ length: 256 }, (_, v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

/** Linear 0..1 -> sRGB byte. */
export function linearToByte(c: number): number {
  const x = Math.max(0, Math.min(1, c));
  return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055));
}

/** sRGB byte -> linear 0..1. */
export const byteToLinear = (v: number): number => LIN[v]!;

/** Average colour of RGBA sRGB pixels, in linear RGB. */
export function averageLinear(data: Uint8ClampedArray): [number, number, number] {
  let r = 0;
  let g = 0;
  let b = 0;
  const n = Math.max(1, data.length / 4);
  for (let i = 0; i < data.length; i += 4) {
    r += LIN[data[i]!]!;
    g += LIN[data[i + 1]!]!;
    b += LIN[data[i + 2]!]!;
  }
  return [r / n, g / n, b / n];
}

/** Multiplies RGBA sRGB pixels by a linear-light colour, in place. */
export function tintPixels(data: Uint8ClampedArray, multiplier: readonly [number, number, number]): Uint8ClampedArray {
  const luts = multiplier.map((k) => Uint8ClampedArray.from({ length: 256 }, (_, v) => linearToByte(LIN[v]! * k)));
  for (let i = 0; i < data.length; i += 4) {
    data[i] = luts[0]![data[i]!]!;
    data[i + 1] = luts[1]![data[i + 1]!]!;
    data[i + 2] = luts[2]![data[i + 2]!]!;
  }
  return data;
}

/** A soft key light from the upper left, as a unit vector in tangent space. */
const LIGHT = (() => {
  const v = [-0.45, 0.5, 0.74];
  const l = Math.hypot(...v);
  return v.map((x) => x / l) as [number, number, number];
})();

/**
 * Turns a normal map (OpenGL convention) into a colour map of `color` (sRGB hex) shaded
 * by a fixed light: flat texels keep the colour, the sides of a weave or a grain go
 * darker or lighter by up to `strength`. Writes into `out` (RGBA) and returns it.
 */
export function shadeFromNormals(normal: Uint8ClampedArray, color: string, strength: number, out = new Uint8ClampedArray(normal.length)): Uint8ClampedArray {
  const [r, g, b] = hexToLinear(color);
  for (let i = 0; i < normal.length; i += 4) {
    const nx = normal[i]! / 127.5 - 1;
    const ny = normal[i + 1]! / 127.5 - 1;
    const nz = Math.max(0.05, normal[i + 2]! / 127.5 - 1);
    const len = Math.hypot(nx, ny, nz);
    // 1 for a flat texel; lower where the surface turns away from the light.
    const lambert = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / len / LIGHT[2];
    // Steep texels (the gaps between threads) also catch less light from anywhere.
    const occlusion = nz / len;
    const k = Math.max(0.35, Math.min(1.3, 1 + strength * (lambert - 1) - strength * 0.6 * (1 - occlusion)));
    out[i] = linearToByte(r * k);
    out[i + 1] = linearToByte(g * k);
    out[i + 2] = linearToByte(b * k);
    out[i + 3] = 255;
  }
  return out;
}

/**
 * Rescales a roughness map (green channel) so its mean is `mean` (0..1), in place. three
 * multiplies the material's roughness by the map, so the material keeps roughly the
 * roughness it was given while the map adds the variation.
 */
export function normaliseRoughness(data: Uint8ClampedArray, mean = 0.9): Uint8ClampedArray {
  let sum = 0;
  for (let i = 1; i < data.length; i += 4) sum += data[i]!;
  const avg = sum / Math.max(1, data.length / 4) / 255;
  const k = avg > 0.005 ? mean / avg : 1;
  for (let i = 0; i < data.length; i += 4) {
    const v = Math.min(255, Math.round(data[i + 1]! * k));
    data[i] = data[i + 1] = data[i + 2] = v;
  }
  return data;
}

/* ---------------------------------------------------------------- patterns */

/**
 * A relief drawn procedurally: a height field over one repeat of the texture, turned into
 * a normal map and a shade (darker in the grooves). `u` runs left to right, `v` from the
 * bottom (floor) up, both 0..1 over the repeat.
 */
export type HeightField = (u: number, v: number) => number;

export const PATTERNS = {
  /** Vertical half-round flutes, `count` across the repeat, with a small gap between them. */
  flutes:
    (count: number): HeightField =>
    (u) => {
      const t = (u * count) % 1;
      const x = (t - 0.5) / 0.44;
      return Math.abs(x) >= 1 ? 0 : Math.sqrt(1 - x * x);
    },
  /** Parallel boards along v, `count` across the repeat, with a dark shadow gap. */
  slats:
    (count: number, gap = 0.12): HeightField =>
    (u) => {
      const t = (u * count) % 1;
      const edge = Math.min(t, 1 - t) / gap;
      return Math.min(1, edge * 2);
    },
  /**
   * Panelled wainscot: up to `top` (share of the repeat height) a dado rail over a row
   * of `count` raised panels; plain wall above.
   */
  wainscot:
    (count: number, top: number): HeightField =>
    (u, v) => {
      if (v > top + 0.012) return 0;
      // Dado rail: a rounded moulding along the top of the panelling.
      if (v > top - 0.018) {
        const x = (v - (top - 0.003)) / 0.015;
        return 0.8 + 0.4 * Math.max(0, 1 - x * x);
      }
      // Distance inside the frame (stiles and rails), in repeat units.
      const t = (u * count) % 1;
      const du = (Math.min(t, 1 - t) / count) - 0.018;
      const dv = Math.min(v - 0.05, top - 0.04 - v);
      const d = Math.min(du, dv);
      if (d <= 0) return 0.6;
      // A recessed panel with a bevelled edge.
      return 0.6 - Math.min(0.2, d * 25);
    },
  /**
   * Beadboard: vertical boards, `count` across the repeat, each starting with a narrow
   * groove (the quirk) and a half-round bead, then a flat face with a small chamfer.
   */
  beadboard:
    (count: number): HeightField =>
    (u) => {
      const t = (u * count) % 1;
      if (t < 0.03) return 0.15;
      if (t < 0.1) {
        const x = (t - 0.065) / 0.035;
        return 0.75 + 0.2 * Math.sqrt(Math.max(0, 1 - x * x));
      }
      if (t > 0.975) return 0.75 - ((t - 0.975) / 0.025) * 0.5;
      return 0.8;
    },
} as const;

/**
 * Normal map (RGBA, OpenGL convention) and shade (0..1 per texel) of a height field on a
 * `size` x `size` canvas. `depth` scales the relief.
 */
export function relief(field: HeightField, size: number, depth = 1): { normal: Uint8ClampedArray; shade: Float32Array } {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    // Canvas rows run top-down; v runs bottom-up (textures are flipped on upload).
    const v = 1 - (y + 0.5) / size;
    for (let x = 0; x < size; x++) h[y * size + x] = field((x + 0.5) / size, v);
  }
  const normal = new Uint8ClampedArray(size * size * 4);
  const shade = new Float32Array(size * size);
  const at = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)]!;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * depth;
      // +y in the normal map points up the texture, which is up the canvas (towards row 0).
      const dy = (at(x, y - 1) - at(x, y + 1)) * depth;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      normal[i] = Math.round((-dx / len + 1) * 127.5);
      normal[i + 1] = Math.round((-dy / len + 1) * 127.5);
      normal[i + 2] = Math.round((1 / len + 1) * 127.5);
      normal[i + 3] = 255;
      // Low and steep texels sit in shadow.
      shade[y * size + x] = Math.max(0.45, Math.min(1, 0.72 + 0.28 * at(x, y) + 0.15 * (1 / len - 1)));
    }
  }
  return { normal, shade };
}

/** Multiplies RGBA sRGB pixels by a per-texel shade (linear), in place. */
export function applyShade(data: Uint8ClampedArray, shade: Float32Array): Uint8ClampedArray {
  for (let p = 0, i = 0; p < shade.length; p++, i += 4) {
    const k = shade[p]!;
    data[i] = linearToByte(LIN[data[i]!]! * k);
    data[i + 1] = linearToByte(LIN[data[i + 1]!]! * k);
    data[i + 2] = linearToByte(LIN[data[i + 2]!]! * k);
  }
  return data;
}

/* ------------------------------------------------------------------ mottle */

/** Seeded lattice of random values in -1..1, `n` x `n`. */
function lattice(n: number, seed: number): Float32Array {
  let a = seed >>> 0;
  const out = new Float32Array(n * n);
  for (let i = 0; i < out.length; i++) {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    out[i] = (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
  }
  return out;
}

/**
 * Soft cloudy variation that tiles seamlessly: periodic value noise over `octaves` scales,
 * the coarsest with `cells` blobs across the square, each next one twice as fine and
 * `persistence` as strong. Returns `size` x `size` values (rows top-down) with mean 0 and
 * standard deviation 1.
 */
export function mottleField(size: number, seed: number, cells = 4, octaves = 6, persistence = 0.55): Float32Array {
  const out = new Float32Array(size * size);
  let amp = 1;
  for (let o = 0; o < octaves; o++) {
    const n = cells << o;
    if (n > size) break;
    const lat = lattice(n, seed + o * 7919);
    const k = n / size;
    for (let y = 0; y < size; y++) {
      const fy = (y + 0.5) * k;
      const y0 = Math.floor(fy);
      const ty = fy - y0;
      const sy = ty * ty * (3 - 2 * ty);
      const r0 = (y0 % n) * n;
      const r1 = ((y0 + 1) % n) * n;
      for (let x = 0; x < size; x++) {
        const fx = (x + 0.5) * k;
        const x0 = Math.floor(fx);
        const tx = fx - x0;
        const sx = tx * tx * (3 - 2 * tx);
        const c0 = x0 % n;
        const c1 = (x0 + 1) % n;
        const top = lat[r0 + c0]! + (lat[r0 + c1]! - lat[r0 + c0]!) * sx;
        const bottom = lat[r1 + c0]! + (lat[r1 + c1]! - lat[r1 + c0]!) * sx;
        out[y * size + x] = out[y * size + x]! + amp * (top + (bottom - top) * sy);
      }
    }
    amp *= persistence;
  }
  let mean = 0;
  for (const v of out) mean += v;
  mean /= out.length;
  let sd = 0;
  for (const v of out) sd += (v - mean) ** 2;
  sd = Math.sqrt(sd / out.length) || 1;
  for (let i = 0; i < out.length; i++) out[i] = (out[i]! - mean) / sd;
  return out;
}

/**
 * Normal map (RGBA, OpenGL convention) of a height field given as values (rows top-down,
 * `width` x `height`, wrapping at the edges). `depth` scales the relief.
 */
export function normalsFromHeights(h: ArrayLike<number>, width: number, height: number, depth = 1, out = new Uint8ClampedArray(width * height * 4)): Uint8ClampedArray {
  const at = (x: number, y: number) => h[((y + height) % height) * width + ((x + width) % width)]!;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * depth;
      const dy = (at(x, y - 1) - at(x, y + 1)) * depth;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * width + x) * 4;
      out[i] = Math.round((-dx / len + 1) * 127.5);
      out[i + 1] = Math.round((-dy / len + 1) * 127.5);
      out[i + 2] = Math.round((1 / len + 1) * 127.5);
      out[i + 3] = 255;
    }
  }
  return out;
}

/* ------------------------------------------------------------ designed walls */

export interface MottleOptions {
  /** Strength of the cloudy variation (share of the colour, about one standard deviation). */
  clouds?: number;
  /** Strength of the fine sponged texture. */
  detail?: number;
  /** Strength of the per-texel sandy grain. */
  grain?: number;
}

/**
 * The warm mottled finish of the designed feature walls (a textured wall covering, like
 * sandstone or limewash): `color` (sRGB hex) with soft clouds, a fine sponged texture and
 * a sandy grain, darker patches a little browner. Tiles seamlessly over `size` x `size`.
 * Returns the colour (RGBA) and a height field (rows top-down) for the normal map.
 */
export function mottlePixels(size: number, color: string, seed: number, opts: MottleOptions = {}): { color: Uint8ClampedArray; height: Float32Array } {
  const { clouds = 0.07, detail = 0.055, grain = 0.03 } = opts;
  const big = mottleField(size, seed, 6, 4, 0.6);
  const fine = mottleField(size, seed + 101, Math.min(size, 64), 3, 0.65);
  const [r, g, b] = hexToLinear(color);
  const out = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  let a = (seed ^ 0x9e3779b9) >>> 0;
  for (let p = 0, i = 0; p < big.length; p++, i += 4) {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    const noise = (a >>> 8) / 16777216 - 0.5;
    const v = clouds * big[p]! + detail * fine[p]! + grain * 2 * noise;
    const k = Math.max(0.3, 1 + v);
    // Warm in the shade, like sandstone: red holds up, green and then blue fall away faster.
    out[i] = linearToByte(r * k ** 0.82);
    out[i + 1] = linearToByte(g * k ** 0.98);
    out[i + 2] = linearToByte(b * k ** 1.22);
    out[i + 3] = 255;
    height[p] = 0.6 * fine[p]! + noise;
  }
  return { color: out, height };
}

/**
 * One repeat of the grooved wall: the mottled finish in `color` with a dark groove across
 * at each of `heights` (metres above the floor, over a repeat `repeat` metres tall), on a
 * `size` x `size` canvas. Returns the colour (RGBA) and the normal map.
 */
export function groovedPixels(size: number, color: string, repeat: number, heights: readonly number[], groove: { width: number; color: string }, seed = 11): { color: Uint8ClampedArray; normal: Uint8ClampedArray } {
  // Smoother than the inlay wall: the grooved panels in the photos are a calmer finish.
  const m = mottlePixels(size, color, seed, { clouds: 0.05, detail: 0.04, grain: 0.025 });
  const px = size / repeat;
  const half = (groove.width * px) / 2;
  const [gr, gg, gb] = hexToLinear(groove.color);
  const depth = new Float32Array(size);
  for (let y = 0; y < size; y++) {
    // Canvas rows run top-down; heights are from the floor up.
    const yc = size - (y + 0.5);
    let cover = 0;
    for (const h of heights) {
      const c = h * px;
      for (const at of [c, c + size, c - size]) cover = Math.max(cover, Math.min(1, Math.max(0, half + 0.5 - Math.abs(yc - at))));
    }
    depth[y] = cover;
  }
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const c = depth[y]!;
    for (let x = 0; x < size; x++) {
      const p = y * size + x;
      height[p] = m.height[p]! * 0.04 - c * 2.5;
      if (c <= 0) continue;
      const i = p * 4;
      const mix = (byte: number, lin: number) => linearToByte(byteToLinear(byte) * (1 - c) + lin * c);
      m.color[i] = mix(m.color[i]!, gr);
      m.color[i + 1] = mix(m.color[i + 1]!, gg);
      m.color[i + 2] = mix(m.color[i + 2]!, gb);
    }
  }
  return { color: m.color, normal: normalsFromHeights(height, size, size, 1) };
}
