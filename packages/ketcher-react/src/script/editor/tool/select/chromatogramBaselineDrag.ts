export function getChromatogramBaselineCoordinates(
  box: { left: number; top: number; width: number; height: number },
  position: { x: number; y: number },
): { baseline: number } | null {
  if (!(box.height > 0)) return null;
  return { baseline: Math.max(8, Math.min(90, ((position.y - box.top) / box.height) * 70)) };
}
