import { findGelBandAtPosition, getGelBandCoordinates } from './gelBandDrag';

describe('gel band dragging geometry', () => {
  const box = { left: 10, top: 20, width: 100, height: 70 };
  const lanes = [{ x: 25 }, { x: 75 }];
  const bands = [
    { lane: 0, y: 24, width: 12, height: 3 },
    { lane: 1, y: 48, width: 8, height: 2.5, label: 'target' },
    { lane: 1, y: 58, width: 8, height: 2.5 },
  ];

  it('hits only the nearest rendered band and preserves its lane identity', () => {
    expect(findGelBandAtPosition(bands, lanes, box, { x: 85, y: 20 + 48 })).toBe(1);
  });

  it('maps pointer coordinates into bounded gel design coordinates', () => {
    expect(getGelBandCoordinates(box, { x: 60, y: 55 })).toEqual({ y: 35 });
    expect(getGelBandCoordinates(box, { x: 60, y: -100 })).toEqual({ y: 18 });
    expect(getGelBandCoordinates(box, { x: 60, y: 500 })).toEqual({ y: 64 });
    expect(getGelBandCoordinates({ ...box, height: 0 }, { x: 60, y: 55 })).toBeNull();
  });
});
