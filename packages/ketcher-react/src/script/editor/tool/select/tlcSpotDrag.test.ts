import { findTlcLaneSpotAtPosition, findTlcSpotAtPosition, getTlcSpotCoordinates } from './tlcSpotDrag';

describe('TLC spot dragging geometry', () => {
  const box = { left: 10, top: 20, width: 100, height: 70 };

  it('hits the nearest explicit spot using its rendered Rf position', () => {
    expect(findTlcSpotAtPosition(
      [{ x: 50, y: 99, rf: 0.25 }, { x: 51, y: 99, rf: 0.75 }],
      { originFraction: 0.2, solventFrontFraction: 0.3 },
      box,
      { x: 60, y: 20 + ((46.5 / 70) * 70) },
    )).toBe(0);
  });

  it('maps pointer coordinates into bounded TLC design coordinates', () => {
    expect(getTlcSpotCoordinates(box, { x: 110, y: 55 })).toEqual({ x: 94, y: 35 });
    expect(getTlcSpotCoordinates(box, { x: -100, y: 500 })).toEqual({ x: 6, y: 66 });
    expect(getTlcSpotCoordinates({ ...box, width: 0 }, { x: 10, y: 20 })).toBeNull();
  });

  it('hits a lane-owned spot while retaining its ChemDraw lane identity', () => {
    expect(findTlcLaneSpotAtPosition(
      [{ x: 25, spots: [{ y: 35, rf: 0.5 }, { x: 1.5, y: 40, rf: 0.25 }] }, { x: 72, spots: [{ y: 30, rf: 0.75 }] }],
      { originFraction: 0.2, solventFrontFraction: 0.75 },
      box,
      { x: 36.5, y: 20 + ((53.25 / 70) * 70) },
    )).toEqual({ laneIndex: 0, spotIndex: 1 });
  });

  it('uses the rendered spot width and height for off-center hit testing', () => {
    expect(findTlcLaneSpotAtPosition(
      [{ x: 25, spots: [{ y: 35, width: 10, height: 8 }] }],
      {},
      box,
      { x: 10 + 30 / 100 * 100, y: 20 + 35 / 70 * 70 },
    )).toEqual({ laneIndex: 0, spotIndex: 0 });
  });
});
