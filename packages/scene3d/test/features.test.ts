import { MATERIALS, createSampleLevel, selectLevelMesh, type Level } from '@interio/core';
import { describe, expect, it } from 'vitest';
import { createFaceFeatureMaterial, featureRegion } from '../src/faceFinishes';
import { GROOVES, INLAY, MOSAIC, featureSeed, grooveHeights, inlayLines, isFaceMappedFeature, mosaicAt, mosaicCells } from '../src/featureSpecs';
import { SURFACE_TEXTURES, textureSpecFor, uvTransform } from '../src/materialSpecs';
import { applyMuralTransform, muralSpan, muralTransform } from '../src/muralSpecs';
import { floorReflection } from '../src/reflectance';
import { groovedPixels, mottleField } from '../src/texturePixels';

describe('inlay wall layout', () => {
  it('is stable: the same run of wall always gets the same strips; another size gets its own', () => {
    expect(inlayLines(3.6, 3)).toEqual(inlayLines(3.6, 3));
    expect(featureSeed(3.6, 3)).toBe(featureSeed(3.6004, 3.0002));
    expect(inlayLines(4.2, 3)).not.toEqual(inlayLines(3.6, 3).slice(0, inlayLines(4.2, 3).length));
  });

  it.each([
    [3.6, 3],
    [7, 3],
    [1.2, 2.7],
    [11.4, 2.8],
  ])('spans a %s m run once, at irregular spacing, strips of uneven lengths clear of skirting and ceiling (%s m tall)', (length, height) => {
    const lines = inlayLines(length, height);
    expect(lines.length).toBeGreaterThanOrEqual(Math.floor(length / INLAY.gap[1]) - 1);
    // From one end of the run to the other: no strip repeats a pattern, none is cut by the ends.
    expect(lines[0]!.x).toBeGreaterThanOrEqual(INLAY.margin[0]);
    expect(lines[0]!.x).toBeLessThanOrEqual(INLAY.margin[1]);
    expect(lines.at(-1)!.x).toBeGreaterThan(length - INLAY.margin[0] - INLAY.gap[1]);
    expect(lines.at(-1)!.x).toBeLessThan(length);
    const gaps = lines.slice(1).map((l, i) => l.x - lines[i]!.x);
    for (const g of gaps) {
      expect(g).toBeGreaterThanOrEqual(INLAY.gap[0]);
      expect(g).toBeLessThanOrEqual(INLAY.gap[1]);
    }
    if (gaps.length > 3) expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(0.05);
    for (const [i, l] of lines.entries()) {
      expect(l.y0).toBeGreaterThanOrEqual(INLAY.minBottom);
      expect(l.y1).toBeLessThan(height);
      expect(l.y1 - l.y0).toBeGreaterThanOrEqual(height * INLAY.minLength - 1e-9);
      // Neighbours never start or stop level with each other.
      const prev = lines[i - 1];
      if (prev) expect(Math.abs(prev.y0 - l.y0) >= 0.1 || Math.abs(prev.y1 - l.y1) >= 0.08).toBe(true);
    }
    const lengths = lines.map((l) => l.y1 - l.y0);
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeGreaterThan(0.2);
  });

  it('is laid out over the whole in-line run of wall, from the floor up, and painted to fill it exactly', () => {
    // The sample's outside wall along y = 9000 is split where partitions meet it: the pieces in line with the same finish form one run.
    const level: Level = createSampleLevel();
    const north = Object.values(level.walls).filter((w) => level.vertices[w.a]!.y === 9000 && level.vertices[w.b]!.y === 9000);
    expect(north.length).toBeGreaterThan(1);
    for (const w of north) w.finishLeft = 'wall.texture.inlay';
    const wall = north[0]!;
    const span = muralSpan(level, wall.id, 'left', 'wall.texture.inlay')!;
    const face = selectLevelMesh(level).groups.find((g) => g.kind === 'wallSide' && g.wallId === wall.id && g.side === 'left')!;
    const region = featureRegion(face.geometry.uvs, span);
    expect(region.v0).toBe(0);
    expect(region.u1 - region.u0).toBeCloseTo(span.u1 - span.u0, 6);
    expect(span.u1 - span.u0).toBeCloseTo(12, 6);
    // The painting fills the region exactly: no crop, so strips land where the layout puts them.
    const t = muralTransform(region, (region.u1 - region.u0) / (region.v1 - region.v0), false);
    expect(applyMuralTransform(t, region.u0, 0)).toEqual([expect.closeTo(0, 9), expect.closeTo(0, 9)]);
    expect(applyMuralTransform(t, region.u1, region.v1)).toEqual([expect.closeTo(1, 9), expect.closeTo(1, 9)]);
  });

  it('is the only finish mapped per face here; it renders as its flat colour until painted', () => {
    expect(isFaceMappedFeature('wall.texture.inlay')).toBe(true);
    for (const id of ['wall.texture.grooved', 'wall.tile.stone.mosaic', 'wall.mural.meadow', undefined]) expect(isFaceMappedFeature(id)).toBe(false);
    // The inlay wall has no tiling texture; the others do.
    expect(textureSpecFor('wall.texture.inlay')).toBeUndefined();
    const face = { positions: [0, 0, 0, 1, 0, 0, 1, 1, 0], normals: [0, 0, 1, 0, 0, 1, 0, 0, 1], uvs: [0, 0, 1, 0, 1, 1] };
    const m = createFaceFeatureMaterial('wall.texture.inlay', face)!;
    expect(m.name).toBe('wall.texture.inlay');
    expect(createFaceFeatureMaterial('wall.texture.grooved', face)).toBeNull();
  });
});

describe('mosaic band', () => {
  const cells = mosaicCells();

  it('sits between worktop splash and wall units: squares only from 1.1 to 1.5 m, plain tiles below and above', () => {
    const squares = cells.filter((c) => c.kind === 'square');
    const tiles = cells.filter((c) => c.kind === 'tile');
    expect(squares.length).toBe(Math.round(MOSAIC.repeat / MOSAIC.square) * Math.round((MOSAIC.top - MOSAIC.bottom) / MOSAIC.square));
    for (const s of squares) {
      expect(s.y0).toBeGreaterThanOrEqual(MOSAIC.bottom);
      expect(s.y1).toBeLessThanOrEqual(MOSAIC.top);
      expect(s.x1 - s.x0).toBeCloseTo(MOSAIC.square - MOSAIC.grout, 6);
    }
    for (const t of tiles) expect(t.y1 <= MOSAIC.bottom || t.y0 >= MOSAIC.top).toBe(true);
    // Tile courses start from the band, up and down.
    expect(tiles.some((t) => Math.abs(t.y1 - (MOSAIC.bottom - MOSAIC.grout / 2)) < 1e-9)).toBe(true);
    expect(tiles.some((t) => Math.abs(t.y0 - (MOSAIC.top + MOSAIC.grout / 2)) < 1e-9)).toBe(true);
    for (const x of [0.05, 0.75, 1.33, 2.31]) {
      expect(mosaicAt(x, 1.15, cells)).toBe('square');
      expect(mosaicAt(x, 1.45, cells)).toBe('square');
      expect(mosaicAt(x, 0.95, cells)).toBe('tile');
      expect(mosaicAt(x, 2.0, cells)).toBe('tile');
      expect(mosaicAt(x, MOSAIC.top + 3 * MOSAIC.tile.height, cells)).toBe('grout');
    }
    // Mixed tones, never the same twice side by side.
    expect(new Set(squares.map((s) => s.color)).size).toBeGreaterThanOrEqual(5);
    const row = squares.filter((s) => s.y0 < MOSAIC.bottom + MOSAIC.square / 2).sort((a, b) => a.x0 - b.x0);
    for (let i = 1; i < row.length; i++) expect(row[i]!.color).not.toBe(row[i - 1]!.color);
  });

  it('is mapped by height: wall v is metres above the floor and one repeat is taller than a storey, so the band shows once at its height', () => {
    const spec = SURFACE_TEXTURES['wall.tile.stone.mosaic']!;
    const { repeat, repeatV } = uvTransform(spec);
    expect(repeat).toBeCloseTo(1 / MOSAIC.repeat, 9);
    expect(repeatV).toBeCloseTo(1 / MOSAIC.repeatV, 9);
    expect(MOSAIC.repeatV).toBeGreaterThan(4);
    // A wall face's v is its height above the floor (core's mesh UVs).
    const level = createSampleLevel();
    const face = selectLevelMesh(level).groups.find((g) => g.kind === 'wallSide' && g.roomId)!;
    const vs = Array.from({ length: face.geometry.uvs.length / 2 }, (_, i) => face.geometry.uvs[i * 2 + 1]!);
    expect(Math.min(...vs)).toBeCloseTo(0, 6);
    expect(Math.max(...vs)).toBeCloseTo(level.walls[face.wallId!]!.height / 1000, 6);
    // The texture coordinate of the band's bottom and top at any wall: one repeat up from the floor.
    expect(MOSAIC.bottom * repeatV).toBeCloseTo(MOSAIC.bottom / MOSAIC.repeatV, 9);
    expect(MOSAIC.top * repeatV).toBeLessThan(1);
  });
});

describe('grooved wall', () => {
  it('has a groove every 325 mm from the floor, tiling with the texture repeat', () => {
    expect(grooveHeights()).toEqual([0, 0.325, 0.65, 0.975, 1.3, 1.625].map((v) => expect.closeTo(v, 9) as unknown as number));
    expect(SURFACE_TEXTURES['wall.texture.grooved']!.size).toBeCloseTo(GROOVES.pitch * GROOVES.perRepeat, 9);
  });

  it('paints the grooves dark across the whole width, the panels in the finish colour', () => {
    const n = 128;
    const repeat = GROOVES.pitch * GROOVES.perRepeat;
    const { color, normal } = groovedPixels(n, '#e0ceb5', repeat, grooveHeights(), { width: 0.02, color: '#504a44' });
    const rowAt = (h: number) => n - 1 - Math.floor((h / repeat) * n);
    const lum = (row: number) => {
      let s = 0;
      for (let x = 0; x < n; x++) s += color[(row * n + x) * 4 + 1]!;
      return s / n;
    };
    const groove = lum(rowAt(0.65));
    const panel = lum(rowAt(0.65 + GROOVES.pitch / 2));
    expect(groove).toBeLessThan(panel - 40);
    // Normals tilt at the groove's edges, not in the middle of a panel.
    const tilt = (row: number) => Math.abs(normal[(row * n + 5) * 4 + 1]! - 128);
    expect(Math.max(tilt(rowAt(0.65) - 1), tilt(rowAt(0.65) + 1))).toBeGreaterThan(20);
  });

  it('its mottle tiles seamlessly and is normalised', () => {
    const n = 64;
    const f = mottleField(n, 3);
    const mean = f.reduce((a, b) => a + b, 0) / f.length;
    expect(mean).toBeCloseTo(0, 6);
    const sd = Math.sqrt(f.reduce((a, b) => a + (b - mean) ** 2, 0) / f.length);
    expect(sd).toBeCloseTo(1, 6);
    // Across the wrap the field changes no more than between neighbours inside it.
    let inside = 0;
    let wrap = 0;
    for (let y = 0; y < n; y++) {
      inside = Math.max(inside, Math.abs(f[y * n + 1]! - f[y * n]!));
      wrap = Math.max(wrap, Math.abs(f[y * n + n - 1]! - f[y * n]!));
    }
    expect(wrap).toBeLessThan(inside * 2.5);
  });
});

describe('the new floors', () => {
  it('polished cream tile mirrors the room crisply, matte beige stone only faintly', () => {
    const gloss = floorReflection('floor.tile.cream.gloss')!;
    const matte = floorReflection('floor.tile.beige.matte');
    expect(gloss.strength).toBeGreaterThan(floorReflection('floor.tile.white')!.strength);
    expect(gloss.blur).toBeLessThan(0.2);
    expect(matte?.strength ?? 0).toBeLessThan(0.25);
    expect(matte?.blur ?? 1).toBeGreaterThan(0.5);
  });

  it('are large tiles cut from a stone set: 800 mm polished, 600 mm matte', () => {
    const gloss = SURFACE_TEXTURES['floor.tile.cream.gloss']!;
    const matte = SURFACE_TEXTURES['floor.tile.beige.matte']!;
    expect(gloss.pattern?.kind).toBe('tiles');
    expect(gloss.size / gloss.pattern!.count).toBeCloseTo(0.8, 9);
    expect(matte.size / matte.pattern!.count).toBeCloseTo(0.6, 9);
    // Painted in their finish colour, so the tint leaves them as painted.
    expect(gloss.avg).toBe(MATERIALS['floor.tile.cream.gloss']!.color);
    expect(matte.avg).toBe(MATERIALS['floor.tile.beige.matte']!.color);
    for (const id of ['wall.texture.grooved', 'wall.tile.stone.mosaic']) expect(SURFACE_TEXTURES[id]!.avg, id).toBe(MATERIALS[id]!.color);
    expect(gloss.pattern!.figure!).toBeLessThan(0.5);
  });
});
