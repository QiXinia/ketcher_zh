export interface GelBand {
  lane: number;
  y: number;
  width?: number;
  height?: number;
  label?: string;
}

export interface GelBandBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function findGelBandAtPosition(
  bands: GelBand[],
  lanes: Array<{ x: number }>,
  box: GelBandBox,
  position: { x: number; y: number },
): number {
  if (!(box.width > 0) || !(box.height > 0)) return -1;
  let nearestIndex = -1;
  let nearestDistance = 1.15;
  bands.forEach((band, index) => {
    const laneX = lanes[band.lane]?.x ?? 50;
    const centerX = box.left + box.width * laneX / 100;
    const centerY = box.top + box.height * band.y / 70;
    const rx = Math.max(0.35, box.width * (band.width ?? 12) / 200);
    const ry = Math.max(0.2, box.height * (band.height ?? 2.5) / 140);
    const distance = Math.hypot(
      (position.x - centerX) / rx,
      (position.y - centerY) / ry,
    );
    if (distance <= 1.15 && distance < nearestDistance) {
      nearestIndex = index;
      nearestDistance = distance;
    }
  });
  return nearestIndex;
}

export function getGelBandCoordinates(
  box: GelBandBox,
  position: { x: number; y: number },
): { y: number } | null {
  if (!(box.height > 0)) return null;
  return {
    y: Math.max(18, Math.min(64, ((position.y - box.top) / box.height) * 70)),
  };
}
