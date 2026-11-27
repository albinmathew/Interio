import { describe, expect, it } from 'vitest';
import { FACE_FINISHES, MATERIALS, MATERIAL_LIST, finishBriefs, isFaceOnlyFinish, isMuralFinish, parseMuralFinish, resolveSurfaceFinish } from '../src';

const NEW = {
  'wall.texture.inlay': 'wall',
  'wall.texture.grooved': 'wall',
  'wall.tile.stone.mosaic': 'wall',
  'floor.tile.cream.gloss': 'floor',
  'floor.tile.beige.matte': 'floor',
} as const;

describe('the finishes of the designer-fitted flat', () => {
  it('are palette ids that resolve to their surface, with names and colours', () => {
    for (const [id, surface] of Object.entries(NEW)) {
      const def = resolveSurfaceFinish(id, surface);
      expect(def, id).toEqual(MATERIALS[id]);
      expect(def!.surface).toBe(surface);
      expect(def!.name.length).toBeGreaterThan(5);
      expect(def!.color).toMatch(/^#[0-9a-f]{6}$/);
      // Not murals: no panelling switch, no picture asset.
      expect(parseMuralFinish(id)).toBeNull();
      expect(isMuralFinish(id)).toBe(false);
    }
    expect(MATERIALS['wall.texture.inlay']!.name).toBe('Textured wall with black inlays');
    expect(MATERIALS['wall.tile.stone.mosaic']!.name).toBe('Stone tile with mosaic band');
    // Polished tile is smoother than matte stone, which is smoother than nothing.
    expect(MATERIALS['floor.tile.cream.gloss']!.roughness).toBeLessThan(0.2);
    expect(MATERIALS['floor.tile.beige.matte']!.roughness).toBeGreaterThan(0.6);
  });

  it('the inlay wall and the mosaic band are laid out across one face, so they are face-only like murals', () => {
    expect([...FACE_FINISHES].sort()).toEqual(['wall.texture.inlay', 'wall.tile.stone.mosaic']);
    for (const id of FACE_FINISHES) expect(isFaceOnlyFinish(id), id).toBe(true);
    expect(isFaceOnlyFinish('wall.mural.meadow')).toBe(true);
    expect(isFaceOnlyFinish('mural:abc:dado')).toBe(true);
    for (const id of ['wall.texture.grooved', 'wall.marble', 'floor.tile.cream.gloss', '#aabbcc', undefined]) expect(isFaceOnlyFinish(id), String(id)).toBe(false);
  });

  it("the assistant may put the grooved wall and the new floors on a room, never a face-only finish", () => {
    const ids = finishBriefs().map((f) => f.id);
    for (const id of ['wall.texture.grooved', 'floor.tile.cream.gloss', 'floor.tile.beige.matte']) expect(ids).toContain(id);
    for (const id of ['wall.texture.inlay', 'wall.tile.stone.mosaic', 'wall.mural.meadow']) expect(ids).not.toContain(id);
    expect(ids.length).toBe(MATERIAL_LIST.filter((m) => !isFaceOnlyFinish(m.id)).length);
  });
});
