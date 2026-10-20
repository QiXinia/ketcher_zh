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

import { SimpleObjectDiagramKind } from './simpleObject';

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
function drawTable(builder: DiagramPathBuilder): void {
  builder.rect(4, 5, 96, 65);
  builder.moveTo(4, 19).lineTo(96, 19);
  [27, 50, 73].forEach((u) => {
    builder.moveTo(u, 19).lineTo(u, 65);
  });
  [30.5, 42, 53.5].forEach((v) => {
    builder.moveTo(4, v).lineTo(96, v);
  });
}

/** TLC plate: plate, baseline, dashed solvent front and four spotted lanes. */
function drawTlcPlate(builder: DiagramPathBuilder): void {
  builder.roundedRect(4, 6, 96, 66, 6);
  builder.moveTo(10, 57).lineTo(90, 57);
  drawDashes(builder, 10, 90, 14, 6, 4);

  const spots: Array<[number, number, number]> = [
    [20, 47, 3],
    [20, 38, 2.4],
    [40, 41, 3.2],
    [60, 50, 3],
    [60, 31, 2.6],
    [80, 44, 2.8],
    [80, 34, 2.2],
  ];
  spots.forEach(([cx, cy, radius]) => builder.circle(cx, cy, radius));
}

/** Gel electrophoresis plate: wells, lane separators and band ladders. */
function drawGelPlate(builder: DiagramPathBuilder): void {
  builder.roundedRect(4, 4, 96, 66, 5);

  const laneCenters = [16, 32, 48, 64, 80];
  laneCenters.forEach((cx) => {
    builder.rect(cx - 4.5, 8, cx + 4.5, 14);
  });
  [24, 40, 56, 72].forEach((u) => {
    builder.moveTo(u, 18).lineTo(u, 62);
  });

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
  bands.forEach(([cx, cy]) => {
    builder.rect(cx - 5, cy, cx + 5, cy + 2.6);
  });
}

const DIAGRAM_DRAWERS: Record<
  SimpleObjectDiagramKind,
  (builder: DiagramPathBuilder) => void
> = {
  [SimpleObjectDiagramKind.table]: drawTable,
  [SimpleObjectDiagramKind.tlcPlate]: drawTlcPlate,
  [SimpleObjectDiagramKind.gelPlate]: drawGelPlate,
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
  draw(builder);
  return builder.toString();
}
