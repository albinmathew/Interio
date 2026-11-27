/**
 * Layouts of the designed wall finishes, in metres: the black inlay lines of
 * `wall.texture.inlay` (laid out once across a whole run of wall), the grooves of
 * `wall.texture.grooved` and the tiles and mosaic band of `wall.tile.stone.mosaic` (both set
 * by height above the floor). Pure: the canvas painting is in `featureArt.ts`.
 *
 * Coordinates: `x` along the wall from the left end of the run (or of one texture repeat),
 * `y` up from the floor, which is where wall UVs start (`v` is metres above the level floor).
 */

export const INLAY_FINISH = 'wall.texture.inlay';
export const GROOVED_FINISH = 'wall.texture.grooved';
export const MOSAIC_FINISH = 'wall.tile.stone.mosaic';

/** The finishes painted per wall run (face-mapped) rather than tiled. */
export function isFaceMappedFeature(finish: string | undefined): boolean {
  return finish === INLAY_FINISH;
}

/** Small fast seeded generator (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A seed from the size of a run of wall, in whole millimetres: the same wall always gets the same layout. */
export function featureSeed(length: number, height: number): number {
  return (Math.imul(Math.round(length * 1000), 73856093) ^ Math.imul(Math.round(height * 1000), 19349663) ^ 0x5eed) >>> 0;
}

/* ------------------------------------------------------------------ inlays */

export const INLAY = {
  /** Width of a metal inlay strip. */
  width: 0.006,
  /** Gap between neighbouring strips. */
  gap: [0.15, 0.4] as const,
  /** Where the first strip may start from the end of the run. */
  margin: [0.12, 0.3] as const,
  /** Lowest a strip starts: clear of the skirting. */
  minBottom: 0.15,
  /** Shortest strip, as a share of the wall height. */
  minLength: 0.45,
  color: '#232325',
};

export interface InlayLine {
  /** Centre of the strip along the run. */
  x: number;
  /** Bottom and top of the strip above the floor. */
  y0: number;
  y1: number;
}

/**
 * The inlay strips of a run of wall `length` x `height`: vertical, of uneven lengths, at
 * irregular spacing, each starting and stopping at its own height (neighbours never end
 * level with each other). Seeded by the run's size, so a wall keeps its layout.
 */
export function inlayLines(length: number, height: number, seed = featureSeed(length, height)): InlayLine[] {
  const r = seeded(seed);
  const u = (a: number, b: number) => a + (b - a) * r();
  const lines: InlayLine[] = [];
  if (!(length > 0.3 && height > 0.6)) return lines;
  const low = INLAY.minBottom;
  // Bottoms between the skirting and about a third of the wall up; tops from just under the ceiling to a quarter down.
  const bottomMax = Math.max(low + 0.1, height * 0.36);
  const topMin = height * 0.74;
  const topMax = height - Math.min(0.08, height * 0.03);
  let x = u(...INLAY.margin);
  let prev: InlayLine | null = null;
  let long = r() < 0.5;
  while (x < length - INLAY.margin[0] * 0.8) {
    let y0 = 0;
    let y1 = 0;
    for (let tries = 0; tries < 12; tries++) {
      // Alternate longer and shorter strips, as on the wall in the photos.
      y0 = long ? u(low, low + (bottomMax - low) * 0.5) : u(low + (bottomMax - low) * 0.35, bottomMax);
      y1 = long ? u(topMin + (topMax - topMin) * 0.4, topMax) : u(topMin, topMin + (topMax - topMin) * 0.7);
      if (y1 - y0 < height * INLAY.minLength) continue;
      if (prev && (Math.abs(prev.y0 - y0) < 0.1 || Math.abs(prev.y1 - y1) < 0.08)) continue;
      break;
    }
    const line = { x, y0, y1 };
    lines.push(line);
    prev = line;
    long = r() < 0.7 ? !long : long;
    x += u(...INLAY.gap);
  }
  return lines;
}

/* ------------------------------------------------------------------ grooves */

export const GROOVES = {
  /** Height of one panel between grooves. */
  pitch: 0.325,
  /** Panels in one texture repeat. */
  perRepeat: 6,
  /** Width of a groove. */
  width: 0.005,
  color: '#9a948c',
};

/** Heights of the grooves in one repeat (the first at the floor, then every `pitch`). */
export function grooveHeights(): number[] {
  return Array.from({ length: GROOVES.perRepeat }, (_, i) => i * GROOVES.pitch);
}

/* ------------------------------------------------------------------ mosaic */

export const MOSAIC = {
  /** The band of small squares, above the floor: from worktop splash height to under the wall units. */
  bottom: 1.1,
  top: 1.5,
  /** Side of a mosaic square. */
  square: 0.1,
  /** The plain stone tiles, laid in courses up and down from the band. */
  tile: { width: 0.6, height: 0.3 },
  grout: 0.002,
  /** One texture repeat: along the wall, and up it (taller than any storey, so the band shows once). */
  repeat: 2.4,
  repeatV: 4.8,
  /** Tones of the plain tiles and of the squares (beige, sand, taupe, greys). */
  tileColor: '#d3c6ae',
  squareColors: ['#d4c6ab', '#cbbc9f', '#ddd0b8', '#d0c3a9', '#b8ab95', '#aca69c', '#9c978f', '#c6baa4'] as const,
  groutColor: '#d6cdbb',
};

export interface MosaicCell {
  kind: 'tile' | 'square';
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
}

/**
 * The tiles of one repeat of the mosaic wall (`MOSAIC.repeat` x `MOSAIC.repeatV`): plain
 * tiles in courses running up and down from the band, the band of squares between
 * `MOSAIC.bottom` and `MOSAIC.top`. Cells are the tile faces; the grout lies between them.
 */
export function mosaicCells(seed = 20261127): MosaicCell[] {
  const r = seeded(seed);
  const { bottom, top, square, tile, grout, repeat, repeatV } = MOSAIC;
  const g = grout / 2;
  const cells: MosaicCell[] = [];
  const across = Math.round(repeat / tile.width);
  const courses: [number, number][] = [];
  for (let y = bottom; y > 0; y -= tile.height) courses.push([Math.max(0, y - tile.height), y]);
  for (let y = top; y < repeatV; y += tile.height) courses.push([y, Math.min(repeatV, y + tile.height)]);
  for (const [c0, c1] of courses) {
    for (let i = 0; i < across; i++) {
      cells.push({ kind: 'tile', x0: i * tile.width + g, x1: (i + 1) * tile.width - g, y0: c0 + g, y1: c1 - g, color: MOSAIC.tileColor });
    }
  }
  const cols = Math.round(repeat / square);
  const rows = Math.round((top - bottom) / square);
  const colors = MOSAIC.squareColors;
  const grid: number[][] = [];
  for (let j = 0; j < rows; j++) {
    grid.push([]);
    for (let i = 0; i < cols; i++) {
      // Mostly the sandy tones, with greys and taupes scattered through; never two the same side by side.
      let k = 0;
      for (let tries = 0; tries < 8; tries++) {
        k = Math.floor(r() * colors.length);
        if (k !== grid[j]![i - 1] && k !== grid[j - 1]?.[i]) break;
      }
      grid[j]!.push(k);
      const y0 = bottom + j * square;
      cells.push({ kind: 'square', x0: i * square + g, x1: (i + 1) * square - g, y0: y0 + g, y1: y0 + square - g, color: colors[k]! });
    }
  }
  return cells;
}

/** What lies at a point of the mosaic wall (metres along one repeat, metres above the floor). */
export function mosaicAt(x: number, y: number, cells: readonly MosaicCell[] = mosaicCells()): MosaicCell['kind'] | 'grout' {
  const xr = ((x % MOSAIC.repeat) + MOSAIC.repeat) % MOSAIC.repeat;
  const yr = ((y % MOSAIC.repeatV) + MOSAIC.repeatV) % MOSAIC.repeatV;
  for (const c of cells) if (xr >= c.x0 && xr <= c.x1 && yr >= c.y0 && yr <= c.y1) return c.kind;
  return 'grout';
}
