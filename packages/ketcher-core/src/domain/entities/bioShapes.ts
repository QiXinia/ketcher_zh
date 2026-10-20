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

import { SimpleObjectBioShape } from './simpleObject';

/**
 * Every glyph is authored in a 100 x 70 design box (the 0.7 height/width
 * ratio used by the catalog) and then mapped onto the object bounding box.
 * The output is a single SVG path string with multiple subpaths so the legacy
 * Raphael renderer only needs one path per object.
 */
const DESIGN_WIDTH = 100;
const DESIGN_HEIGHT = 70;

const HELIX_CENTER_Y = 35;
const HELIX_AMPLITUDE = 22;
const HELIX_HALF_PERIOD = 50;
const HELIX_CONTROL_X = HELIX_HALF_PERIOD / 3;
const HELIX_CONTROL_AMPLITUDE = (HELIX_AMPLITUDE * 4) / 3;

const HELIX_CONTROL_TOP_Y = HELIX_CENTER_Y - HELIX_CONTROL_AMPLITUDE;
const HELIX_CONTROL_BOTTOM_Y = HELIX_CENTER_Y + HELIX_CONTROL_AMPLITUDE;

/** x positions (design units) where DNA rungs connect the two strands. */
const HELIX_RUNG_POSITIONS = [12.5, 25, 37.5, 62.5, 75, 87.5];
/** x positions (design units) of the single-strand RNA base ticks. */
const HELIX_TICK_POSITIONS = [12.5, 25, 37.5, 50, 62.5, 75, 87.5];

function format(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

/** Small helper that maps design coordinates onto canvas/model coordinates. */
class BioShapePathBuilder {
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

  curveTo(
    u1: number,
    v1: number,
    u2: number,
    v2: number,
    u3: number,
    v3: number,
  ): this {
    this.commands.push(
      `C${this.point(u1, v1)} ${this.point(u2, v2)} ${this.point(u3, v3)}`,
    );
    return this;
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

function drawHelixStrand(builder: BioShapePathBuilder, startPeakUp: boolean): void {
  const firstControlY = startPeakUp
    ? HELIX_CONTROL_TOP_Y
    : HELIX_CONTROL_BOTTOM_Y;
  const secondControlY = startPeakUp
    ? HELIX_CONTROL_BOTTOM_Y
    : HELIX_CONTROL_TOP_Y;

  builder
    .moveTo(0, HELIX_CENTER_Y)
    .curveTo(
      HELIX_CONTROL_X,
      firstControlY,
      HELIX_HALF_PERIOD - HELIX_CONTROL_X,
      firstControlY,
      HELIX_HALF_PERIOD,
      HELIX_CENTER_Y,
    )
    .curveTo(
      HELIX_HALF_PERIOD + HELIX_CONTROL_X,
      secondControlY,
      DESIGN_WIDTH - HELIX_CONTROL_X,
      secondControlY,
      DESIGN_WIDTH,
      HELIX_CENTER_Y,
    );
}

function halfWaveY(t: number, peakUp: boolean): number {
  const controlY = peakUp ? HELIX_CONTROL_TOP_Y : HELIX_CONTROL_BOTTOM_Y;
  const mt = 1 - t;
  return (
    mt ** 3 * HELIX_CENTER_Y +
    3 * mt ** 2 * t * controlY +
    3 * mt * t ** 2 * controlY +
    t ** 3 * HELIX_CENTER_Y
  );
}

/**
 * The x coordinate of the cubic helix halves is linear in the Bezier
 * parameter (control points sit at one and two thirds), so the rung endpoints
 * can be evaluated at the exact parameter instead of approximating a sine.
 */
function helixYAt(x: number, oppositeStrand: boolean): number {
  const inFirstHalf = x <= HELIX_HALF_PERIOD;
  const t = (inFirstHalf ? x : x - HELIX_HALF_PERIOD) / HELIX_HALF_PERIOD;
  const peakUp = inFirstHalf !== oppositeStrand;
  return halfWaveY(t, peakUp);
}

function drawDnaHelix(builder: BioShapePathBuilder): void {
  drawHelixStrand(builder, true);
  drawHelixStrand(builder, false);
  HELIX_RUNG_POSITIONS.forEach((x) => {
    builder.moveTo(x, helixYAt(x, false)).lineTo(x, helixYAt(x, true));
  });
}

function drawRnaHelix(builder: BioShapePathBuilder): void {
  drawHelixStrand(builder, true);
  HELIX_TICK_POSITIONS.forEach((x) => {
    const y = helixYAt(x, false);
    builder.moveTo(x, y).lineTo(x, Math.min(y + 9, DESIGN_HEIGHT - 2));
  });
}

function drawBasePair(builder: BioShapePathBuilder): void {
  builder
    .moveTo(8, 24)
    .lineTo(92, 24)
    .moveTo(8, 46)
    .lineTo(92, 46)
    .moveTo(8, 29)
    .lineTo(8, 41)
    .moveTo(92, 29)
    .lineTo(92, 41);
  [30, 50, 70].forEach((x) => {
    builder.moveTo(x, 24).lineTo(x, 46);
  });
}

function drawTrna(builder: BioShapePathBuilder): void {
  // Acceptor stem at the top.
  builder
    .moveTo(42, 6)
    .lineTo(42, 20)
    .moveTo(58, 6)
    .lineTo(58, 20)
    .moveTo(42, 20)
    .lineTo(35, 27)
    .moveTo(58, 20)
    .lineTo(65, 27);
  // Three cloverleaf loops.
  builder.circle(30, 36, 15);
  builder.circle(70, 36, 15);
  builder.circle(50, 55, 13);
}

function drawPlasmid(builder: BioShapePathBuilder): void {
  builder.ellipse(50, 35, 44, 26);
  // Gene arrow drawn on the plasmid map.
  builder
    .moveTo(30, 35)
    .lineTo(70, 35)
    .moveTo(61, 30)
    .lineTo(70, 35)
    .lineTo(61, 40);
}

function drawProtein(builder: BioShapePathBuilder): void {
  const domains: Array<[number, number, number]> = [
    [20, 42, 11],
    [40, 22, 11],
    [60, 46, 11],
    [80, 24, 11],
  ];
  domains.forEach(([cx, cy, radius]) => builder.circle(cx, cy, radius));
  builder
    .moveTo(20, 42)
    .lineTo(40, 22)
    .moveTo(40, 22)
    .lineTo(60, 46)
    .moveTo(60, 46)
    .lineTo(80, 24)
    .moveTo(9, 45)
    .lineTo(14, 42)
    .moveTo(86, 21)
    .lineTo(92, 18);
}

function drawMembrane(builder: BioShapePathBuilder): void {
  builder
    .moveTo(4, 20)
    .curveTo(16, 10, 28, 30, 40, 20)
    .curveTo(52, 10, 64, 30, 76, 20)
    .curveTo(84, 14, 90, 17, 96, 20)
    .moveTo(4, 50)
    .curveTo(16, 40, 28, 60, 40, 50)
    .curveTo(52, 40, 64, 60, 76, 50)
    .curveTo(84, 44, 90, 47, 96, 50);
  // Lipid tails between the two leaflets.
  [10, 22, 34, 46, 58, 70, 82].forEach((x) => {
    builder.moveTo(x, 21).lineTo(x, 49);
  });
}

function drawCell(builder: BioShapePathBuilder): void {
  builder.ellipse(50, 35, 46, 32);
  builder.ellipse(62, 38, 15, 12);
  builder.circle(31, 25, 5);
  builder.circle(38, 48, 4);
  builder.circle(70, 18, 3);
}

function drawVirus(builder: BioShapePathBuilder): void {
  builder.circle(50, 35, 20);
  builder.circle(50, 35, 6);
  for (let index = 0; index < 8; index += 1) {
    const angle = (Math.PI * index) / 4;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    builder
      .moveTo(50 + cos * 20, 35 + sin * 20)
      .lineTo(50 + cos * 29, 35 + sin * 29);
    builder.circle(50 + cos * 29, 35 + sin * 29, 3);
  }
}

const BIO_SHAPE_DRAWERS: Record<
  SimpleObjectBioShape,
  (builder: BioShapePathBuilder) => void
> = {
  [SimpleObjectBioShape.dnaHelix]: drawDnaHelix,
  [SimpleObjectBioShape.rnaHelix]: drawRnaHelix,
  [SimpleObjectBioShape.basePair]: drawBasePair,
  [SimpleObjectBioShape.trna]: drawTrna,
  [SimpleObjectBioShape.plasmid]: drawPlasmid,
  [SimpleObjectBioShape.protein]: drawProtein,
  [SimpleObjectBioShape.membrane]: drawMembrane,
  [SimpleObjectBioShape.cell]: drawCell,
  [SimpleObjectBioShape.virus]: drawVirus,
};

/**
 * Build the SVG path (multiple subpaths) for `shape` inside the given box.
 * Returns an empty string for degenerate boxes so the renderer never has to
 * special-case zero-sized objects (e.g. while a KET file is malformed).
 */
export function buildBioShapePath(
  shape: SimpleObjectBioShape,
  left: number,
  top: number,
  width: number,
  height: number,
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

  const draw = BIO_SHAPE_DRAWERS[shape] ?? BIO_SHAPE_DRAWERS[SimpleObjectBioShape.dnaHelix];
  const builder = new BioShapePathBuilder(left, top, width, height);
  draw(builder);
  return builder.toString();
}
