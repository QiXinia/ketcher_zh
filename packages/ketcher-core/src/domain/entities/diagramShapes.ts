/****************************************************************************
 * Copyright 2025 EPAM Systems
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *    http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ***************************************************************************/

import { SimpleObjectDiagramKind, type SimpleObjectDiagramOptions } from './simpleObject';

/**
 * Every diagram is authored in a 100 x 70 design box and then mapped onto the
 * object bounding box. The output is a single SVG path string with multiple
 * subpaths so the legacy Raphael renderer only needs one path per object.
 */
const DESIGN_WIDTH = 100;
const DESIGN_HEIGHT = 70;

function format(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

/** Small helper that maps design coordinates onto canvas/model coordinates. */
class DiagramPathBuilder {
  private readonly commands: string[] = [];
  private readonly left: number;
  private readonly top: number;
  private readonly scaleX: number;
  private readonly scaleY: number;

  constructor(left: number, top: number, width: number, height: number) {
    this.left = left;
    this.top = top;
    this.scaleX = width / DESIGN_WIDTH;
    this.scaleY = height / DESIGN_HEIGHT;
  }

  private x(u: number): number {
    return this.left + u * this.scaleX;
  }

  private y(v: number): number {
    return this.top + v * this.scaleY;
  }

  private point(u: number, v: number): string {
    return `${format(this.x(u))},${format(this.y(v))}`;
  }

  moveTo(u: number, v: number): this {
    this.commands.push(`M${this.point(u, v)}`);
    return this;
  }

  lineTo(u: number, v: number): this {
    this.commands.push(`L${this.point(u, v)}`);
    return this;
  }

  quadTo(u1: number, v1: number, u2: number, v2: number): this {
    this.commands.push(`Q${this.point(u1, v1)} ${this.point(u2, v2)}`);
    return this;
  }

  close(): this {
    this.commands.push('Z');
    return this;
  }

  /** Axis aligned closed rectangle. */
  rect(left: number, top: number, right: number, bottom: number): this {
    return this.moveTo(left, top)
      .lineTo(right, top)
      .lineTo(right, bottom)
      .lineTo(left, bottom)
      .close();
  }

  /** Closed rectangle with quarter-ellipse corners (radius in design units). */
  roundedRect(
    left: number,
    top: number,
    right: number,
    bottom: number,
    radius: number,
  ): this {
    const r = Math.min(radius, (right - left) / 2, (bottom - top) / 2);
    return this.moveTo(left + r, top)
      .lineTo(right - r, top)
      .quadTo(right, top, right, top + r)
      .lineTo(right, bottom - r)
      .quadTo(right, bottom, right - r, bottom)
      .lineTo(left + r, bottom)
      .quadTo(left, bottom, left, bottom - r)
      .lineTo(left, top + r)
      .quadTo(left, top, left + r, top)
      .close();
  }

  /** Full ellipse built from two 180 degree arcs. */
  ellipse(cx: number, cy: number, rx: number, ry: number): this {
    const start = this.point(cx - rx, cy);
    const end = this.point(cx + rx, cy);
    const radiusX = format(Math.abs(rx) * this.scaleX);
    const radiusY = format(Math.abs(ry) * this.scaleY);
    this.commands.push(
      `M${start}A${radiusX},${radiusY} 0 1 1 ${end}A${radiusX},${radiusY} 0 1 1 ${start}`,
    );
    return this;
  }

  circle(cx: number, cy: number, radius: number): this {
    return this.ellipse(cx, cy, radius, radius);
  }

  toString(): string {
    return this.commands.join('');
  }
}

/** Horizontal dash run used for the TLC solvent front. */
function drawDashes(
  builder: DiagramPathBuilder,
  from: number,
  to: number,
  v: number,
  dash: number,
  gap: number,
): void {
  for (let u = from; u < to; u += dash + gap) {
    builder.moveTo(u, v).lineTo(Math.min(u + dash, to), v);
  }
}

/** Table with a header row and a 4 x 4 grid of cells. */
function drawTable(builder: DiagramPathBuilder, options: SimpleObjectDiagramOptions = {}): void {
  const rows = Math.max(1, Math.min(20, Math.round(options.tableRows ?? 4)));
  const columns = Math.max(1, Math.min(12, Math.round(options.tableColumns ?? 4)));
  const rowWeights = Array.from({ length: rows }, (_, index) => {
    const value = options.tableRowHeights?.[index];
    return typeof value === 'number' && value > 0 ? value : 1;
  });
  const columnWeights = Array.from({ length: columns }, (_, index) => {
    const value = options.tableColumnWidths?.[index];
    return typeof value === 'number' && value > 0 ? value : 1;
  });
  const rowTotal = rowWeights.reduce((sum, value) => sum + value, 0);
  const columnTotal = columnWeights.reduce((sum, value) => sum + value, 0);
  const rowEdges = [5];
  const columnEdges = [4];
  for (let row = 0; row < rows; row += 1) rowEdges.push(rowEdges[row] + 60 * rowWeights[row] / rowTotal);
  for (let column = 0; column < columns; column += 1) columnEdges.push(columnEdges[column] + 92 * columnWeights[column] / columnTotal);
  builder.rect(4, 5, 96, 65);
  const merges = (options.tableMerges ?? []).map((merge) => ({
    row: Math.max(0, Math.min(rows - 1, Math.round(merge.row))),
    column: Math.max(0, Math.min(columns - 1, Math.round(merge.column))),
    rowSpan: Math.max(1, Math.min(rows, Math.round(merge.rowSpan ?? 1))),
    colSpan: Math.max(1, Math.min(columns, Math.round(merge.colSpan ?? 1))),
  }));
  const covered = (row: number, column: number) => merges.some((merge) => row >= merge.row && row < Math.min(rows, merge.row + merge.rowSpan) && column >= merge.column && column < Math.min(columns, merge.column + merge.colSpan));
  for (let row = 1; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      if (covered(row - 1, column) && covered(row, column)) continue;
      builder.moveTo(columnEdges[column], rowEdges[row]).lineTo(columnEdges[column + 1], rowEdges[row]);
    }
  }
  for (let column = 1; column < columns; column += 1) {
    for (let row = 0; row < rows; row += 1) {
      if (covered(row, column - 1) && covered(row, column)) continue;
      builder.moveTo(columnEdges[column], rowEdges[row]).lineTo(columnEdges[column], rowEdges[row + 1]);
    }
  }
}

/** ChemDraw Rf measures travel from the origin toward the solvent front. */
export function getTlcSpotY(options: SimpleObjectDiagramOptions, spot: { y: number; rf?: number }): number {
  if (spot.rf === undefined || !Number.isFinite(spot.rf)) return spot.y;
  const origin = options.originFraction === undefined ? options.baseline ?? 57 : 66 - 60 * Math.max(0, Math.min(1, options.originFraction));
  const front = options.solventFrontFraction === undefined ? options.solventFront ?? 14 : 6 + 60 * Math.max(0, Math.min(1, options.solventFrontFraction));
  return origin + (front - origin) * spot.rf;
}

/** TLC plate: plate, baseline, dashed solvent front and four spotted lanes. */
function drawTlcPlate(builder: DiagramPathBuilder, options: SimpleObjectDiagramOptions = {}): void {
  if (options.showBorders !== false) builder.roundedRect(4, 6, 96, 66, 6);
  const clampFraction = (value: number) => Math.max(0, Math.min(1, value));
  const baseline = options.originFraction === undefined
    ? options.baseline ?? 57
    : 6 + (1 - clampFraction(options.originFraction)) * 60;
  const solventFront = options.solventFrontFraction === undefined
    ? options.solventFront ?? 14
    : 6 + clampFraction(options.solventFrontFraction) * 60;
  if (options.showOrigin !== false && options.showAxes !== false) builder.moveTo(10, baseline).lineTo(90, baseline);
  if (options.showSideTicks) {
    [10, 90].forEach((x) => builder.moveTo(x, baseline - 2).lineTo(x, baseline + 2));
  }
  if (options.showSolventFront !== false && options.showAxes !== false) drawDashes(builder, 10, 90, solventFront, 6, 4);

  // Lane-owned spots are rendered as individual Raphael children by
  // ReSimpleObject so each ChemDraw spot can retain its own color and style.
  // Keep this compound path for legacy lane-less KET spots only.
  const allSpots = options.tlcLanes === undefined ? options.spots : undefined;
  const explicit = allSpots?.map((spot) => ({
    x: spot.x, y: getTlcSpotY(options, spot),
      rx: spot.width === undefined ? (spot.radius ?? 2.5) : Math.max(0.05, spot.width / 2),
      ry: spot.height === undefined ? (spot.radius ?? 2.5) : Math.max(0.05, spot.height / 2),
    style: spot.style ?? options.spotStyle ?? 'filled',
  }));
  const chosen = explicit ?? [];
  const count = chosen.length === 0 ? 0 : Math.max(1, Math.min(chosen.length, Math.round(options.peakCount ?? chosen.length)));
  chosen.slice(0, count).forEach(({ x, y, rx, ry, style }) => {
    if (style === 'dashed') {
      for (let angle = 0; angle < 360; angle += 45) {
        const a = angle * Math.PI / 180; const b = (angle + 25) * Math.PI / 180;
        builder.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry).lineTo(x + Math.cos(b) * rx, y + Math.sin(b) * ry);
      }
    } else {
      builder.ellipse(x, y, rx, ry);
    }
  });
}

/** Gel electrophoresis plate: wells, lane separators and band ladders. */
function drawGelPlate(builder: DiagramPathBuilder, options: SimpleObjectDiagramOptions = {}): void {
  if (options.showBorders !== false) builder.roundedRect(4, 4, 96, 66, 5);

  const laneTotal = Math.max(1, Math.min(8, Math.round(options.laneCount ?? options.lanes?.length ?? 5)));
  const laneCenters = options.lanes?.length ? options.lanes.slice(0, 8).map((lane) => lane.x) : Array.from({ length: laneTotal }, (_, index) => 16 + index * (64 / Math.max(1, laneTotal - 1)));
  laneCenters.forEach((cx) => {
    builder.rect(cx - 4.5, 8, cx + 4.5, 14);
  });
  if (options.showLaneLabels) {
    laneCenters.forEach((cx) => builder.moveTo(cx - 2, 17).lineTo(cx + 2, 17));
  }
  if (options.showAxes !== false) {
    laneCenters.slice(1).forEach((_, index) => {
      const x = (laneCenters[index] + laneCenters[index + 1]) / 2;
      builder.moveTo(x, 18).lineTo(x, 62);
    });
  }

  const bands: Array<[number, number]> = [
    [16, 29],
    [16, 49],
    [32, 24],
    [32, 40],
    [32, 57],
    [48, 33],
    [64, 27],
    [64, 47],
    [80, 36],
    [80, 54],
  ];
  const explicitBands = options.bands?.flatMap((band) => {
    const laneCenter = Number.isInteger(band.lane) && band.lane >= 0 && band.lane < laneCenters.length ? laneCenters[band.lane] : undefined;
    return laneCenter === undefined ? [] : [[laneCenter, band.y, band.width ?? 5, band.height ?? 2.6] as [number, number, number, number]];
  });
  const requestedBandCount = Math.max(0, Math.min(128, Math.round(options.bandCount ?? bands.length)));
  const generatedBands = Array.from({ length: requestedBandCount }, (_, index) => {
    const lane = index % laneCenters.length;
    const row = Math.floor(index / laneCenters.length);
    const rowsPerLane = Math.ceil(requestedBandCount / laneCenters.length);
    const y = 18 + ((row + 1) * 44) / (rowsPerLane + 1);
    return [laneCenters[lane], y, 3.5 + ((index * 7) % 4) * 0.45, 1.2] as [number, number, number, number];
  });
  const chosenBands = explicitBands ?? generatedBands;
  const bandTotal = chosenBands.length === 0 ? 0 : Math.max(1, Math.min(chosenBands.length, Math.round(options.bandCount ?? chosenBands.length)));
  chosenBands.slice(0, bandTotal).forEach(([cx, cy, width, height]) => builder.rect(cx - width, cy, cx + width, cy + height));
}

/** Editable chromatogram frame with baseline, solvent front and peaks. */
function drawChromatogram(builder: DiagramPathBuilder, options: SimpleObjectDiagramOptions = {}): void {
  const baseline = options.baseline ?? 60;
  if (options.showAxes !== false) builder.moveTo(8, baseline).lineTo(94, baseline).moveTo(12, 8).lineTo(12, 64);
  if (options.samples && options.samples.length > 0 && options.xRange && options.yRange) {
    const xRange = options.xRange;
    const yRange = options.yRange;
    const ratio = (value: number, range: { min: number; max: number }, scale?: string): number => {
      if (scale === 'log' && value > 0 && range.min > 0 && range.max > 0) {
        return (Math.log(value) - Math.log(range.min)) / (Math.log(range.max) - Math.log(range.min));
      }
      return (value - range.min) / (range.max - range.min);
    };
    options.samples.forEach((sample, index) => {
      const x = 12 + Math.max(0, Math.min(1, ratio(sample.x, xRange, options.xScale))) * 80;
      const y = baseline - Math.max(0, Math.min(1, ratio(sample.y, yRange, options.yScale))) * (baseline - 8);
      if (index === 0) builder.moveTo(x, y);
      else builder.lineTo(x, y);
    });
    return;
  }
  const peaks = options.peaks?.length
    ? options.peaks.map((peak) => [peak.x, Math.max(8, Math.min(baseline - 2, peak.height)), Math.max(1, Math.min(12, peak.width ?? 3)), peak.label] as const)
    : [[25, 56, 3, undefined], [38, 45, 3, undefined], [56, 25, 3, undefined], [75, 39, 3, undefined]] as const;
  const count = Math.max(1, Math.min(peaks.length, Math.round(options.peakCount ?? peaks.length)));
  let previousX = 12;
  peaks.slice(0, count).forEach(([x, top, width]) => {
    const shoulder = Math.max(1, Math.min(width, (x - previousX) / 4));
    builder.moveTo(previousX, baseline).quadTo(x - shoulder, baseline, x, top)
      .quadTo(x + shoulder, baseline, x + shoulder * 2, baseline);
    previousX = x + shoulder * 2;
  });
  builder.lineTo(92, baseline);
  peaks.slice(0, count).forEach(([x]) => builder.moveTo(x, baseline - 3).lineTo(x, baseline + 3));
}

/** Orbital lobes and nodal axis, kept as one selectable/resizable object. */
function drawOrbital(builder: DiagramPathBuilder, options: SimpleObjectDiagramOptions = {}): void {
  const variant = options.variant ?? 'p-shaded';
  if (variant.startsWith('s-') || variant.startsWith('sigma-')) {
    builder.circle(50, 35, 20);
    if (variant.endsWith('open')) builder.circle(50, 35, 9);
    return;
  }
  if (variant.startsWith('sp-lobe-')) {
    builder.ellipse(30, 35, 20, 9).ellipse(70, 35, 20, 9);
    if (variant.endsWith('open')) builder.circle(50, 35, 7);
    return;
  }
  if (variant.startsWith('sp3-')) {
    builder.ellipse(27, 28, 13, 8).ellipse(73, 28, 13, 8)
      .ellipse(27, 48, 13, 8).ellipse(73, 48, 13, 8);
    if (variant.endsWith('2')) builder.circle(50, 35, 6);
    return;
  }
  if (variant.startsWith('dxy-')) {
    builder.ellipse(28, 25, 18, 9).ellipse(72, 25, 18, 9)
      .ellipse(28, 45, 18, 9).ellipse(72, 45, 18, 9);
    return;
  }
  if (variant.startsWith('dz2-')) {
    builder.ellipse(50, 22, 11, 19).ellipse(50, 48, 11, 19).circle(50, 35, 7);
    if (variant.endsWith('2')) builder.circle(50, 35, 11);
    return;
  }
  builder.ellipse(32, 35, 23, 12).ellipse(68, 35, 23, 12);
  builder.moveTo(50, 8).lineTo(50, 62).moveTo(8, 35).lineTo(92, 35);
  builder.circle(50, 35, 3);
}

/** Fragmentation tree with a parent ion and three daughter ions. */
function drawFragmentation(builder: DiagramPathBuilder, options: SimpleObjectDiagramOptions = {}): void {
  if (options.variant === 'synthesis') {
    builder.moveTo(12, 35).lineTo(36, 35).moveTo(64, 35).lineTo(88, 35);
    builder.rect(36, 24, 64, 46).moveTo(48, 28).lineTo(48, 42).moveTo(42, 35).lineTo(54, 35);
    return;
  }
  if (options.variant === 'retrosynthesis') {
    builder.moveTo(50, 10).lineTo(50, 24).moveTo(50, 24).lineTo(28, 45)
      .moveTo(50, 24).lineTo(72, 45).moveTo(44, 18).lineTo(50, 24).lineTo(56, 18);
    builder.rect(18, 45, 38, 61).rect(62, 45, 82, 61);
    return;
  }
  builder.moveTo(50, 10).lineTo(50, 25).moveTo(50, 25).lineTo(25, 47)
    .moveTo(50, 25).lineTo(50, 47).moveTo(50, 25).lineTo(75, 47);
  [25, 50, 75].forEach((x, index) => {
    builder.rect(x - 8, 47, x + 8, 61);
    builder.moveTo(x - 4, 54).lineTo(x + 4, 54);
    if (index === 1) builder.moveTo(x, 50).lineTo(x, 58);
  });
  builder.roundedRect(38, 4, 62, 16, 3);
}

const DIAGRAM_DRAWERS: Record<
  SimpleObjectDiagramKind,
  (builder: DiagramPathBuilder, options?: SimpleObjectDiagramOptions) => void
> = {
  [SimpleObjectDiagramKind.table]: drawTable,
  [SimpleObjectDiagramKind.tlcPlate]: drawTlcPlate,
  [SimpleObjectDiagramKind.gelPlate]: drawGelPlate,
  [SimpleObjectDiagramKind.chromatogram]: drawChromatogram,
  [SimpleObjectDiagramKind.orbital]: drawOrbital,
  [SimpleObjectDiagramKind.fragmentation]: drawFragmentation,
};

/**
 * Build the SVG path (multiple subpaths) for `kind` inside the given box.
 * Returns an empty string for degenerate boxes so the renderer never has to
 * special-case zero-sized objects (e.g. while a KET file is malformed).
 */
export function buildDiagramPath(
  kind: SimpleObjectDiagramKind,
  left: number,
  top: number,
  width: number,
  height: number,
  options: SimpleObjectDiagramOptions = {},
): string {
  if (
    !Number.isFinite(left) ||
    !Number.isFinite(top) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return '';
  }

  const draw = DIAGRAM_DRAWERS[kind] ?? DIAGRAM_DRAWERS[SimpleObjectDiagramKind.table];
  const builder = new DiagramPathBuilder(left, top, width, height);
  draw(builder, options);
  return builder.toString();
}
