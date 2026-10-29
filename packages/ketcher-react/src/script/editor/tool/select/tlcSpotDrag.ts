interface TlcSpot {
  x: number;
  y: number;
  radius?: number;
  rf?: number;
  width?: number;
  height?: number;
}

type TlcLaneSpot = Omit<TlcSpot, 'x'> & { x?: number };

interface TlcOptions {
  baseline?: number;
  solventFront?: number;
  originFraction?: number;
  solventFrontFraction?: number;
}

interface TlcBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

function spotY(spot: TlcSpot, options: TlcOptions): number {
  if (spot.rf === undefined) return spot.y;
  const origin = options.originFraction === undefined
    ? options.baseline ?? 57
    : 66 - 60 * Math.max(0, Math.min(1, options.originFraction));
  const front = options.solventFrontFraction === undefined
    ? options.solventFront ?? 14
    : 6 + 60 * Math.max(0, Math.min(1, options.solventFrontFraction));
  return origin + (front - origin) * spot.rf;
}

export function findTlcSpotAtPosition(
  spots: TlcSpot[],
  options: TlcOptions,
  box: TlcBox,
  position: { x: number; y: number },
): number {
  if (!(box.width > 0) || !(box.height > 0)) return -1;
  const scaleX = box.width / 100;
  const scaleY = box.height / 70;
  let nearestIndex = -1;
  let nearestDistance = Number.POSITIVE_INFINITY;
  spots.forEach((spot, index) => {
    const dx = (position.x - (box.left + (spot.x / 100) * box.width)) / scaleX;
    const dy = (position.y - (box.top + (spotY(spot, options) / 70) * box.height)) / scaleY;
    const rx = Math.max(2.5, (spot.width ?? (spot.radius ?? 2.5) * 2) / 2);
    const ry = Math.max(2.5, (spot.height ?? (spot.radius ?? 2.5) * 2) / 2);
    const distance = Math.hypot(dx / rx, dy / ry);
    if (distance <= 1.5 && distance < nearestDistance) {
      nearestIndex = index;
      nearestDistance = distance;
    }
  });
  return nearestIndex;
}

export function findTlcLaneSpotAtPosition(
  lanes: Array<{ x: number; spots?: TlcLaneSpot[] }>,
  options: TlcOptions,
  box: TlcBox,
  position: { x: number; y: number },
): { laneIndex: number; spotIndex: number } | null {
  if (!(box.width > 0) || !(box.height > 0)) return null;
  const flattened = lanes.flatMap((lane, laneIndex) => (lane.spots ?? []).map((spot, spotIndex) => ({ laneIndex, spotIndex, spot: { ...spot, x: (spot.x ?? 0) + lane.x } })));
  const spotIndex = findTlcSpotAtPosition(flattened.map((entry) => entry.spot as TlcSpot & { x: number }), options, box, position);
  const hit = flattened[spotIndex];
  return hit ? { laneIndex: hit.laneIndex, spotIndex: hit.spotIndex } : null;
}

export function getTlcSpotCoordinates(
  box: TlcBox,
  position: { x: number; y: number },
): { x: number; y: number } | null {
  if (!(box.width > 0) || !(box.height > 0)) return null;
  return {
    x: Math.max(6, Math.min(94, ((position.x - box.left) / box.width) * 100)),
    y: Math.max(6, Math.min(66, ((position.y - box.top) / box.height) * 70)),
  };
}
