import { BIO_SHAPE_CATALOG, SimpleObjectBioShape } from '../simpleObject';
import { buildBioShapePath } from '../bioShapes';

describe('BioDraw native glyph catalog', () => {
  it('provides drawable geometry for every catalog entry', () => {
    expect(BIO_SHAPE_CATALOG.length).toBeGreaterThanOrEqual(18);
    for (const entry of BIO_SHAPE_CATALOG) {
      const path = buildBioShapePath(entry.id, 0, 0, 100, 70);
      expect(path.length).toBeGreaterThan(10);
      expect(path).toMatch(/^M/);
    }
  });

  it('includes common organelles, antibody, bacterium and laboratory glassware', () => {
    const ids = new Set(BIO_SHAPE_CATALOG.map(({ id }) => id));
    for (const id of [
      SimpleObjectBioShape.nucleus,
      SimpleObjectBioShape.mitochondrion,
      SimpleObjectBioShape.chloroplast,
      SimpleObjectBioShape.golgi,
      SimpleObjectBioShape.endoplasmicReticulum,
      SimpleObjectBioShape.lysosome,
      SimpleObjectBioShape.antibody,
      SimpleObjectBioShape.bacterium,
      SimpleObjectBioShape.beaker,
    ]) {
      expect(ids.has(id)).toBe(true);
    }
  });
});
