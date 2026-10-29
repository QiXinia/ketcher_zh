import { getChromatogramBaselineCoordinates } from './chromatogramBaselineDrag';

describe('chromatogram baseline dragging geometry', () => {
  const box = { left: 10, top: 20, width: 100, height: 70 };

  it('maps pointer coordinates into bounded baseline design coordinates', () => {
    expect(getChromatogramBaselineCoordinates(box, { x: 60, y: 55 })).toEqual({ baseline: 35 });
    expect(getChromatogramBaselineCoordinates(box, { x: 60, y: -100 })).toEqual({ baseline: 8 });
    expect(getChromatogramBaselineCoordinates(box, { x: 60, y: 500 })).toEqual({ baseline: 90 });
    expect(getChromatogramBaselineCoordinates({ ...box, height: 0 }, { x: 60, y: 55 })).toBeNull();
  });
});
