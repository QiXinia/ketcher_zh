/****************************************************************************
 * Copyright 2021 EPAM Systems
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

import { type Point, Vec2 } from './vec2';
import {
  type initiallySelectedType,
  type ObjectAnnotation,
  BaseMicromoleculeEntity,
} from 'domain/entities/BaseMicromoleculeEntity';

export enum SimpleObjectMode {
  ellipse = 'ellipse',
  /** Perfect circle; rendered through the same ellipse path as `ellipse`. */
  circle = 'circle',
  rectangle = 'rectangle',
  line = 'line',
  polyline = 'polyline',
  /** Cubic Bezier curve: start, control-1, control-2, end. */
  bezier = 'bezier',
  /** Independent ChemDraw-style bracket pair. */
  bracket = 'bracket',
  /** BioDraw-style biological glyph defined by {@link SimpleObjectBioShape}. */
  bioShape = 'bio-shape',
  /** Professional canvas diagram defined by {@link SimpleObjectDiagramKind}. */
  diagram = 'diagram',
  /** ChemDraw Chemical Symbols glyph. */
  symbol = 'symbol',
}

/**
 * Professional canvas diagrams (table, TLC plate, gel plate). The identifiers
 * are persisted in KET, so they must stay stable. Geometry for every value
 * lives in `./diagramShapes`.
 */
export enum SimpleObjectDiagramKind {
  table = 'table',
  tlcPlate = 'tlc-plate',
  gelPlate = 'gel-plate',
  chromatogram = 'chromatogram',
  orbital = 'orbital',
  fragmentation = 'fragmentation',
}

export type SimpleObjectSymbol =
  | 'circle-plus' | 'plus' | 'radical-cation' | 'double-radical'
  | 'electron-pair' | 'h-dot' | 'attachment-diamond' | 'polymer-attachment'
  | 'circle-minus' | 'minus' | 'radical-anion' | 'radical'
  | 'radical-pushing' | 'electron-pushing' | 'h-dash' | 'attachment-star' | 'attachment-wavy';

/** User-editable parameters for professional diagram objects. Values use the
 * normalized 0..100 design space and are persisted in KET. */
export interface SimpleObjectDiagramOptions {
  tableRows?: number;
  tableColumns?: number;
  tableCells?: string[];
  /** Merged table cells in zero-based row/column coordinates. */
  tableMerges?: Array<{ row: number; column: number; rowSpan?: number; colSpan?: number }>;
  /** Optional relative column widths and row heights. */
  tableColumnWidths?: number[];
  tableRowHeights?: number[];
  /** Number of top rows rendered with header emphasis. */
  tableHeaderRows?: number;
  tableBorderStyle?: 'solid' | 'dashed' | 'double';
  /** ChemDraw-style orbital/fragmentation variant. */
  variant?: string;
  baseline?: number;
  solventFront?: number;
  /** ChemDraw TLC positions as fractions from the plate edges. */
  originFraction?: number;
  solventFrontFraction?: number;
  peakCount?: number;
  /** Explicit chromatogram peaks in normalized design coordinates. */
  peaks?: Array<{ x: number; height: number; width?: number; label?: string }>;
  /** Raw chromatogram trace points retained in instrument coordinates. */
  samples?: Array<{ x: number; y: number }>;
  /** Chromatogram data coordinate metadata; peak geometry remains normalized. */
  xRange?: { min: number; max: number };
  yRange?: { min: number; max: number };
  xUnit?: string;
  yUnit?: string;
  xScale?: 'linear' | 'log' | 'time';
  yScale?: 'linear' | 'log' | 'time';
  dataSource?: string;
  laneCount?: number;
  bandCount?: number;
  showAxes?: boolean;
  showBorders?: boolean;
  showOrigin?: boolean;
  showSolventFront?: boolean;
  showSideTicks?: boolean;
  showLaneLabels?: boolean;
  transparent?: boolean;
  spotStyle?: 'filled' | 'hollow' | 'dashed' | 'bold' | 'doubled';
  bandStyle?: 'filled' | 'hollow' | 'dashed' | 'bold' | 'doubled';
  /** Explicit TLC spots in normalized design coordinates (legacy, lane-less KET). */
  spots?: Array<{ x: number; y: number; radius?: number; rf?: number; width?: number; height?: number; color?: string; style?: 'filled' | 'hollow' | 'dashed' | 'bold'; showRf?: boolean }>;
  /** TLC samples; each lane owns its spots as in ChemDraw's TLCPlate → Lane → Spot model. */
  tlcLanes?: Array<{ x: number; label?: string; spots?: Array<{ x?: number; y: number; radius?: number; rf?: number; width?: number; height?: number; color?: string; style?: 'filled' | 'hollow' | 'dashed' | 'bold'; showRf?: boolean }> }>;
  /** Explicit gel lane centers in normalized design coordinates. */
  lanes?: Array<{ x: number; label?: string }>;
  /** Explicit gel bands. `lane` is a zero-based lane index. */
  bands?: Array<{ lane: number; y: number; width?: number; height?: number; label?: string }>;
}

/**
 * BioDraw-style biological shapes. The identifiers are persisted in KET, so
 * they must stay stable. Geometry for every value lives in `./bioShapes`.
 */
export enum SimpleObjectBioShape {
  dnaHelix = 'dna-helix',
  rnaHelix = 'rna-helix',
  basePair = 'base-pair',
  trna = 'trna',
  plasmid = 'plasmid',
  protein = 'protein',
  membrane = 'membrane',
  cell = 'cell',
  virus = 'virus',
  nucleus = 'nucleus',
  mitochondrion = 'mitochondrion',
  chloroplast = 'chloroplast',
  golgi = 'golgi',
  endoplasmicReticulum = 'endoplasmic-reticulum',
  lysosome = 'lysosome',
  antibody = 'antibody',
  bacterium = 'bacterium',
  beaker = 'beaker',
}

export interface BioShapeCatalogEntry {
  id: SimpleObjectBioShape;
  label: string;
  /** Height / width ratio used when the shape is created. */
  widthRatio: number;
}

/**
 * Single source of truth for hosts that render a BioDraw shape palette.
 * Adding a shape requires an entry here and geometry in `./bioShapes`.
 */
export const BIO_SHAPE_CATALOG: ReadonlyArray<BioShapeCatalogEntry> = [
  { id: SimpleObjectBioShape.dnaHelix, label: 'DNA 双螺旋', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.rnaHelix, label: 'RNA 单链螺旋', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.basePair, label: '碱基对', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.trna, label: 'tRNA 三叶草', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.plasmid, label: '质粒', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.protein, label: '蛋白质链', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.membrane, label: '细胞膜', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.cell, label: '细胞', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.virus, label: '病毒', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.nucleus, label: '细胞核', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.mitochondrion, label: '线粒体', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.chloroplast, label: '叶绿体', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.golgi, label: '高尔基体', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.endoplasmicReticulum, label: '内质网', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.lysosome, label: '溶酶体', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.antibody, label: '抗体', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.bacterium, label: '细菌', widthRatio: 0.7 },
  { id: SimpleObjectBioShape.beaker, label: '烧杯', widthRatio: 0.7 },
];

/**
 * Single source of truth for hosts that render a professional canvas diagram
 * palette. Adding a diagram requires an entry here and geometry in
 * `./diagramShapes`.
 */
export const DIAGRAM_CATALOG: ReadonlyArray<{
  id: SimpleObjectDiagramKind;
  label: string;
  widthRatio: number;
}> = [
  { id: SimpleObjectDiagramKind.table, label: '表格', widthRatio: 0.7 },
  { id: SimpleObjectDiagramKind.tlcPlate, label: 'TLC 薄层板', widthRatio: 0.75 },
  { id: SimpleObjectDiagramKind.gelPlate, label: '凝胶电泳图', widthRatio: 0.8 },
  { id: SimpleObjectDiagramKind.chromatogram, label: '色谱图', widthRatio: 0.65 },
  { id: SimpleObjectDiagramKind.orbital, label: '轨道示意图', widthRatio: 0.7 },
  { id: SimpleObjectDiagramKind.fragmentation, label: '碎片分析图', widthRatio: 0.7 },
];

/**
 * Professional-canvas frame presets. The identifiers are consumed by
 * `Ketcher.addFrame`, so they must stay stable for hosts that keep a palette
 * selection around. Frames are persisted as ordinary simple objects (mode,
 * bracket type, corner radius, shadow), never as a distinct KET node type.
 */
export enum SimpleObjectFrameKind {
  bracket = 'bracket',
  parenthesis = 'parenthesis',
  brace = 'brace',
  rectangle = 'rectangle',
  roundedRectangle = 'rounded-rectangle',
  rectangleShadow = 'rectangle-shadow',
  roundedRectangleShadow = 'rounded-rectangle-shadow',
}

/**
 * Single source of truth for hosts that render an "Add Frame" palette.
 * `widthRatio` is the created height / width ratio (frames are created with a
 * fixed width of 10 model units).
 */
export const FRAME_CATALOG: ReadonlyArray<{
  id: SimpleObjectFrameKind;
  label: string;
  widthRatio: number;
}> = [
  { id: SimpleObjectFrameKind.bracket, label: '方括号', widthRatio: 1.4 },
  { id: SimpleObjectFrameKind.parenthesis, label: '圆括号', widthRatio: 1.4 },
  { id: SimpleObjectFrameKind.brace, label: '花括号', widthRatio: 1.4 },
  { id: SimpleObjectFrameKind.rectangle, label: '矩形', widthRatio: 0.7 },
  { id: SimpleObjectFrameKind.roundedRectangle, label: '圆角矩形', widthRatio: 0.7 },
  { id: SimpleObjectFrameKind.rectangleShadow, label: '阴影矩形', widthRatio: 0.7 },
  {
    id: SimpleObjectFrameKind.roundedRectangleShadow,
    label: '圆角阴影矩形',
    widthRatio: 0.7,
  },
];

/** Corner radius (model units) used by the rounded frame presets. */
export const FRAME_CORNER_RADIUS = 1.2;

export interface SimpleObjectFrameSpec {
  mode: SimpleObjectMode.bracket | SimpleObjectMode.rectangle;
  bracketType?: SimpleObjectBracketType;
  cornerRadius?: number;
  shadow?: boolean;
}

/** Maps a frame catalog id to the simple-object attributes it creates. */
export function getSimpleObjectFrameSpec(
  kind: SimpleObjectFrameKind,
): SimpleObjectFrameSpec {
  switch (kind) {
    case SimpleObjectFrameKind.bracket:
      return {
        mode: SimpleObjectMode.bracket,
        bracketType: SimpleObjectBracketType.bracket,
      };
    case SimpleObjectFrameKind.parenthesis:
      return {
        mode: SimpleObjectMode.bracket,
        bracketType: SimpleObjectBracketType.parenthesis,
      };
    case SimpleObjectFrameKind.brace:
      return {
        mode: SimpleObjectMode.bracket,
        bracketType: SimpleObjectBracketType.brace,
      };
    case SimpleObjectFrameKind.roundedRectangle:
      return {
        mode: SimpleObjectMode.rectangle,
        cornerRadius: FRAME_CORNER_RADIUS,
      };
    case SimpleObjectFrameKind.rectangleShadow:
      return { mode: SimpleObjectMode.rectangle, shadow: true };
    case SimpleObjectFrameKind.roundedRectangleShadow:
      return {
        mode: SimpleObjectMode.rectangle,
        cornerRadius: FRAME_CORNER_RADIUS,
        shadow: true,
      };
    case SimpleObjectFrameKind.rectangle:
    default:
      return { mode: SimpleObjectMode.rectangle };
  }
}

export enum SimpleObjectBracketType {
  bracket = 'bracket',
  parenthesis = 'parenthesis',
  brace = 'brace',
}

export enum SimpleObjectBracketUsage {
  unspecified = 'unspecified',
  polymer = 'polymer',
  repeatingUnit = 'repeating-unit',
  monomer = 'monomer',
  mer = 'mer',
  copolymer = 'copolymer',
  graft = 'graft',
  source = 'source',
  fragment = 'fragment',
}

export enum SimpleObjectRepeatPattern {
  unspecified = 'unspecified',
  headToTail = 'head-to-tail',
  headToHead = 'head-to-head',
  either = 'either',
}

export enum SimpleObjectFlipType {
  unspecified = 'unspecified',
  noFlip = 'no-flip',
  flip = 'flip',
}

export enum SimpleObjectStyle {
  plain = 'plain',
  dashed = 'dashed',
  bold = 'bold',
}

export enum SimpleObjectArrow {
  none = 'none',
  full = 'full',
  halfLeft = 'half-left',
  halfRight = 'half-right',
}

export enum SimpleObjectFill {
  none = 'none',
  solid = 'solid',
  shaded = 'shaded',
}

export interface SimpleObjectAttributes {
  mode: SimpleObjectMode;
  style?: SimpleObjectStyle;
  startArrow?: SimpleObjectArrow;
  endArrow?: SimpleObjectArrow;
  doubled?: boolean;
  closed?: boolean;
  fill?: SimpleObjectFill;
  faded?: boolean;
  /** Relative to the editor's normal curve stroke width. */
  lineWidth?: number;
  /** Relative to the editor's normal doubled-curve spacing. */
  doubleLineSpacing?: number;
  color?: string;
  bracketType?: SimpleObjectBracketType;
  bracketUsage?: SimpleObjectBracketUsage;
  repeatPattern?: SimpleObjectRepeatPattern;
  flipType?: SimpleObjectFlipType;
  /** Glyph drawn when `mode` is {@link SimpleObjectMode.bioShape}. */
  bioShape?: SimpleObjectBioShape;
  /** Diagram drawn when `mode` is {@link SimpleObjectMode.diagram}. */
  diagramKind?: SimpleObjectDiagramKind;
  diagramOptions?: SimpleObjectDiagramOptions;
  symbol?: SimpleObjectSymbol;
  /** Shared by objects that are selected together as one logical group. */
  groupId?: string;
  /** Locked objects stay selectable but cannot be moved, resized or deleted. */
  locked?: boolean;
  /** Stacking order; lower values are drawn first (further back). */
  zIndex?: number;
  /** Rectangle corner radius in model units (0 = sharp corners). */
  cornerRadius?: number;
  /** Draws a muted offset shadow behind a rectangle. */
  shadow?: boolean;
  pos?: Array<Point>;
  initiallySelected?: initiallySelectedType;
  annotations?: ObjectAnnotation[];
}

/**
 * Complete geometric/paint settings accepted by
 * `Editor.setSelectedSimpleObjectSettings`. Every field is optional; only the
 * supplied fields are changed.
 */
export interface SimpleObjectSettings {
  style?: SimpleObjectStyle;
  color?: string;
  lineWidth?: number;
  doubleLineSpacing?: number;
  doubled?: boolean;
  closed?: boolean;
  fill?: SimpleObjectFill;
  faded?: boolean;
  startArrow?: SimpleObjectArrow;
  endArrow?: SimpleObjectArrow;
  bracketType?: SimpleObjectBracketType;
  bracketUsage?: SimpleObjectBracketUsage;
  repeatPattern?: SimpleObjectRepeatPattern;
  flipType?: SimpleObjectFlipType;
  cornerRadius?: number;
  shadow?: boolean;
  diagramOptions?: SimpleObjectDiagramOptions;
}

const HEX_COLOR = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;

function assertEnumValue(
  value: unknown,
  allowed: Record<string, string>,
  label: string,
) {
  if (!Object.values(allowed).includes(value as string)) {
    throw new Error(`图形${label}无效：${String(value)}`);
  }
}

/**
 * Validates a settings request before anything is changed. Unknown keys are
 * ignored so hosts can forward their whole settings panel; the returned copy
 * contains only the supported fields.
 */
export function validateSimpleObjectSettings(
  settings: SimpleObjectSettings,
): SimpleObjectSettings {
  if (!settings || typeof settings !== 'object') {
    throw new Error('图形设置必须是对象');
  }
  const result: SimpleObjectSettings = {};
  const entries = Object.entries(settings) as Array<
    [keyof SimpleObjectSettings, unknown]
  >;
  entries.forEach(([key, value]) => {
    if (value === undefined) {
      (result as Record<string, unknown>)[key] = undefined;
      return;
    }
    switch (key) {
      case 'style':
        assertEnumValue(value, SimpleObjectStyle, '线型');
        break;
      case 'fill':
        assertEnumValue(value, SimpleObjectFill, '填充');
        break;
      case 'startArrow':
      case 'endArrow':
        assertEnumValue(value, SimpleObjectArrow, '箭头');
        break;
      case 'bracketType':
        assertEnumValue(value, SimpleObjectBracketType, '括号类型');
        break;
      case 'bracketUsage':
        assertEnumValue(value, SimpleObjectBracketUsage, '括号用途');
        break;
      case 'repeatPattern':
        assertEnumValue(value, SimpleObjectRepeatPattern, '重复模式');
        break;
      case 'flipType':
        assertEnumValue(value, SimpleObjectFlipType, '翻转类型');
        break;
      case 'color':
        if (typeof value !== 'string' || !HEX_COLOR.test(value)) {
          throw new Error('图形对象颜色必须是 #rgb 或 #rrggbb 十六进制颜色');
        }
        break;
      case 'lineWidth':
      case 'doubleLineSpacing':
        if (
          typeof value !== 'number' ||
          !Number.isFinite(value) ||
          value < 0.25 ||
          value > 8
        ) {
          throw new Error('曲线线宽和双线间距倍率必须在 0.25 到 8 之间');
        }
        break;
      case 'cornerRadius':
        if (
          typeof value !== 'number' ||
          !Number.isFinite(value) ||
          value < 0 ||
          value > 20
        ) {
          throw new Error('圆角半径必须在 0 到 20 之间');
        }
        break;
      case 'diagramOptions':
        if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('图表参数必须是对象');
        for (const [option, optionValue] of Object.entries(value as Record<string, unknown>)) {
          if (optionValue === undefined) continue;
          const bounds: Record<string, [number, number]> = {
            baseline: [0, 100], solventFront: [0, 100], peakCount: [1, 64],
            laneCount: [1, 16], bandCount: [1, 128],
          };
          if (option in bounds) {
            const [min, max] = bounds[option];
            if (typeof optionValue !== 'number' || !Number.isInteger(optionValue) || optionValue < min || optionValue > max) {
              throw new Error(`图表参数 ${option} 超出范围`);
            }
          } else if (option === 'peaks' && Array.isArray(optionValue) && optionValue.length <= 64) {
            optionValue.forEach((peak) => {
              const p = peak as Record<string, unknown> | null;
              const inRange = (n: unknown, min: number, max: number) => typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max;
              if (!p || typeof p !== 'object' || Array.isArray(p) || !inRange(p.x, 0, 100) || !inRange(p.height, 0, 100)
                || (p.width !== undefined && !inRange(p.width, 0.1, 20))
                || (p.label !== undefined && (typeof p.label !== 'string' || p.label.length > 80))
                || Object.keys(p).some((key) => !['x', 'height', 'width', 'label'].includes(key))) {
                throw new Error('色谱峰参数无效');
              }
            });
          } else if (option === 'samples' && Array.isArray(optionValue) && optionValue.length <= 16384) {
            optionValue.forEach((sample) => {
              const point = sample as Record<string, unknown> | null;
              if (!point || typeof point !== 'object' || Array.isArray(point)
                || typeof point.x !== 'number' || !Number.isFinite(point.x)
                || typeof point.y !== 'number' || !Number.isFinite(point.y)
                || Object.keys(point).some((key) => !['x', 'y'].includes(key))) {
                throw new Error('色谱采样点必须包含有限的 x/y 数值');
              }
            });
          } else if (['xRange', 'yRange'].includes(option)) {
            const range = optionValue as { min?: unknown; max?: unknown } | null;
            if (!range || typeof range !== 'object' || Array.isArray(range)
              || typeof range.min !== 'number' || typeof range.max !== 'number'
              || !Number.isFinite(range.min) || !Number.isFinite(range.max) || range.max <= range.min
              || Object.keys(range).some((key) => !['min', 'max'].includes(key))) {
              throw new Error('色谱坐标范围必须有限且递增');
            }
          } else if (['xScale', 'yScale'].includes(option) && ['linear', 'log', 'time'].includes(String(optionValue))) {
            continue;
          } else if (['xUnit', 'yUnit', 'dataSource'].includes(option) && typeof optionValue === 'string' && optionValue.length <= (option === 'dataSource' ? 160 : 24)) {
            continue;
          } else if (['originFraction', 'solventFrontFraction'].includes(option)) {
            if (typeof optionValue !== 'number' || !Number.isFinite(optionValue) || optionValue < 0 || optionValue > 1) {
              throw new Error(`TLC 比例 ${option} 必须在 0 到 1 之间`);
            }
          } else if (['showAxes', 'showBorders', 'showOrigin', 'showSolventFront', 'showSideTicks', 'showLaneLabels', 'transparent'].includes(option) && typeof optionValue === 'boolean') {
            continue;
          } else if (option === 'tableRows' && typeof optionValue === 'number' && Number.isInteger(optionValue) && optionValue >= 1 && optionValue <= 20) {
            continue;
          } else if (option === 'tableColumns' && typeof optionValue === 'number' && Number.isInteger(optionValue) && optionValue >= 1 && optionValue <= 12) {
            continue;
          } else if (option === 'tableCells' && Array.isArray(optionValue) && optionValue.every((cell) => typeof cell === 'string' && cell.length <= 120)) {
            continue;
          } else if (option === 'tableMerges' && Array.isArray(optionValue)) {
            optionValue.forEach((merge) => {
              if (!merge || typeof merge !== 'object' || !Number.isInteger((merge as any).row) || !Number.isInteger((merge as any).column) || (merge as any).row < 0 || (merge as any).column < 0 || ((merge as any).rowSpan !== undefined && (!Number.isInteger((merge as any).rowSpan) || (merge as any).rowSpan < 1 || (merge as any).rowSpan > 20)) || ((merge as any).colSpan !== undefined && (!Number.isInteger((merge as any).colSpan) || (merge as any).colSpan < 1 || (merge as any).colSpan > 12))) throw new Error('表格合并单元格参数无效');
            });
            continue;
          } else if (option === 'tableColumnWidths' && Array.isArray(optionValue) && optionValue.length <= 12 && optionValue.every((width) => typeof width === 'number' && Number.isFinite(width) && width > 0)) {
            continue;
          } else if (option === 'tableRowHeights' && Array.isArray(optionValue) && optionValue.length <= 20 && optionValue.every((height) => typeof height === 'number' && Number.isFinite(height) && height > 0)) {
            continue;
          } else if (option === 'tableHeaderRows' && typeof optionValue === 'number' && Number.isInteger(optionValue) && optionValue >= 0 && optionValue <= 20) {
            continue;
          } else if (option === 'tableBorderStyle' && ['solid', 'dashed', 'double'].includes(String(optionValue))) {
            continue;
          } else if (option === 'spots' && Array.isArray(optionValue)) {
            if (optionValue.length > 64) throw new Error('TLC 斑点数量不能超过 64');
            optionValue.forEach((spot) => {
              if (!spot || typeof spot !== 'object' || typeof (spot as any).x !== 'number' || typeof (spot as any).y !== 'number') throw new Error('TLC 斑点参数无效');
              const s = spot as { x: number; y: number; rf?: number; radius?: number };
              if (!Number.isFinite(s.x) || !Number.isFinite(s.y)
                || s.x < 6 || s.x > 94 || s.y < 6 || s.y > 66
                || (s.rf !== undefined && (typeof s.rf !== 'number' || !Number.isFinite(s.rf) || s.rf < 0 || s.rf > 1))
                || (s.radius !== undefined && (typeof s.radius !== 'number' || !Number.isFinite(s.radius) || s.radius < 0.1 || s.radius > 10))
                || Object.keys(s).some((key) => !['x', 'y', 'rf', 'radius'].includes(key))) throw new Error('TLC 斑点坐标、半径或 Rf 无效');
            });
            continue;
          } else if (option === 'tlcLanes' && Array.isArray(optionValue)) {
            if (optionValue.length > 16) throw new Error('TLC 泳道数量不能超过 16');
            let totalSpots = 0;
            optionValue.forEach((lane) => {
              if (!lane || typeof lane !== 'object' || Array.isArray(lane) || typeof (lane as any).x !== 'number'
                || !Number.isFinite((lane as any).x) || (lane as any).x < 8 || (lane as any).x > 92
                || ((lane as any).label !== undefined && (typeof (lane as any).label !== 'string' || (lane as any).label.length > 80))
                || !Array.isArray((lane as any).spots ?? [])
                || Object.keys(lane).some((key) => !['x', 'label', 'spots'].includes(key))) throw new Error('TLC 泳道参数无效');
              totalSpots += (lane as any).spots?.length ?? 0;
              if (((lane as any).spots?.length ?? 0) > 64) throw new Error('TLC 单泳道斑点数量不能超过 64');
              (lane as any).spots?.forEach((spot: any) => {
                const numeric = (n: unknown, min: number, max: number) => typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max;
                if (!spot || typeof spot !== 'object' || Array.isArray(spot) || !numeric(spot.y, 6, 66)
                  || (spot.x !== undefined && !numeric(spot.x, -12, 12))
                  || (spot.rf !== undefined && !numeric(spot.rf, 0, 1))
                  || (spot.radius !== undefined && !numeric(spot.radius, 0.1, 10))
                  || (spot.width !== undefined && !numeric(spot.width, 0.1, 20))
                  || (spot.height !== undefined && !numeric(spot.height, 0.1, 20))
                  || (spot.color !== undefined && (typeof spot.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(spot.color)))
                  || (spot.style !== undefined && !['filled', 'hollow', 'dashed', 'bold'].includes(spot.style))
                  || (spot.showRf !== undefined && typeof spot.showRf !== 'boolean')
                  || Object.keys(spot).some((key) => !['x', 'y', 'rf', 'radius', 'width', 'height', 'color', 'style', 'showRf'].includes(key))) throw new Error('TLC 泳道斑点参数无效');
              });
            });
            if (totalSpots > 64) throw new Error('TLC 斑点数量不能超过 64');
            continue;
          } else if (option === 'lanes' && Array.isArray(optionValue)) {
            if (optionValue.length > 8) throw new Error('凝胶泳道数量不能超过 8');
            optionValue.forEach((lane) => {
              if (!lane || typeof lane !== 'object' || typeof (lane as any).x !== 'number'
                || !Number.isFinite((lane as any).x) || (lane as any).x < 8.5 || (lane as any).x > 91.5
                || ((lane as any).label !== undefined && (typeof (lane as any).label !== 'string' || (lane as any).label.length > 80))
                || Object.keys(lane as object).some((key) => !['x', 'label'].includes(key))) throw new Error('凝胶泳道位置或标签参数无效');
            });
            continue;
          } else if (option === 'bands' && Array.isArray(optionValue)) {
            if (optionValue.length > 128) throw new Error('凝胶条带数量不能超过 128');
            const options = value as SimpleObjectDiagramOptions;
            const laneCount = Math.min(8, options.lanes?.length || options.laneCount || 5);
            optionValue.forEach((band) => {
              if (!band || typeof band !== 'object' || !Number.isInteger((band as any).lane) || typeof (band as any).y !== 'number') throw new Error('凝胶条带参数无效');
              const b = band as { lane: number; y: number; width?: number; height?: number; label?: string };
              if (b.lane < 0 || b.lane >= laneCount || !Number.isFinite(b.y) || b.y < 18 || b.y > 64
                || (b.width !== undefined && (!Number.isFinite(b.width) || b.width < 0.1 || b.width > 20))
                || (b.height !== undefined && (!Number.isFinite(b.height) || b.height < 0.1 || b.height > 10))
                || (b.label !== undefined && (typeof b.label !== 'string' || b.label.length > 80))
                || Object.keys(b).some((key) => !['lane', 'y', 'width', 'height', 'label'].includes(key))) throw new Error('凝胶条带泳道、位置、尺寸或标签参数无效');
            });
            continue;
          } else if (['spotStyle', 'bandStyle'].includes(option) && ['filled', 'hollow', 'dashed', 'bold', 'doubled'].includes(String(optionValue))) {
            continue;
          } else if (option === 'variant' && typeof optionValue === 'string' && /^[a-z0-9-]{1,48}$/.test(optionValue)) {
            continue;
          } else {
            throw new Error(`不支持的图表参数：${option}`);
          }
        }
        for (const axis of ['x', 'y'] as const) {
          const options = value as SimpleObjectDiagramOptions;
          const range = options[`${axis}Range`];
          if (options[`${axis}Scale`] === 'log' && range && (range.min <= 0 || range.max <= 0)) {
            throw new Error('对数坐标范围必须为正数');
          }
          if (options[`${axis}Scale`] === 'log' && options.samples?.some((sample) => sample[axis] <= 0)) {
            throw new Error('对数坐标的色谱采样点必须为正数');
          }
        }
        break;
      case 'doubled':
      case 'closed':
      case 'faded':
      case 'shadow':
        if (typeof value !== 'boolean') {
          throw new Error(`图形${String(key)}设置必须是布尔值`);
        }
        break;
      default:
        // Unknown key: ignore it rather than failing the whole request.
        return;
    }
    (result as Record<string, unknown>)[key] = value;
  });
  return result;
}

export class SimpleObject extends BaseMicromoleculeEntity {
  pos: Array<Vec2>;
  mode: SimpleObjectMode;
  style: SimpleObjectStyle;
  startArrow: SimpleObjectArrow;
  endArrow: SimpleObjectArrow;
  doubled: boolean;
  closed: boolean;
  fill: SimpleObjectFill;
  faded: boolean;
  lineWidth: number;
  doubleLineSpacing: number;
  color?: string;
  bracketType: SimpleObjectBracketType;
  bracketUsage: SimpleObjectBracketUsage;
  repeatPattern: SimpleObjectRepeatPattern;
  flipType: SimpleObjectFlipType;
  bioShape: SimpleObjectBioShape;
  diagramKind: SimpleObjectDiagramKind;
  diagramOptions: SimpleObjectDiagramOptions;
  symbol: SimpleObjectSymbol;
  groupId?: string;
  locked: boolean;
  zIndex?: number;
  cornerRadius: number;
  shadow: boolean;

  constructor(attributes?: SimpleObjectAttributes) {
    super(attributes?.initiallySelected, attributes?.annotations);
    this.pos = [];

    if (attributes?.pos) {
      for (let i = 0; i < attributes.pos.length; i++) {
        const currentP = attributes.pos[i];
        this.pos[i] = currentP ? new Vec2(attributes.pos[i]) : new Vec2();
      }
    }

    this.mode = attributes?.mode ?? SimpleObjectMode.line;
    this.style = attributes?.style ?? SimpleObjectStyle.plain;
    this.startArrow = attributes?.startArrow ?? SimpleObjectArrow.none;
    this.endArrow = attributes?.endArrow ?? SimpleObjectArrow.none;
    this.doubled = attributes?.doubled ?? false;
    this.closed = attributes?.closed ?? false;
    this.fill = attributes?.fill ?? SimpleObjectFill.none;
    this.faded = attributes?.faded ?? false;
    this.lineWidth = attributes?.lineWidth ?? 1;
    this.doubleLineSpacing = attributes?.doubleLineSpacing ?? 1;
    this.color = attributes?.color;
    this.bracketType = attributes?.bracketType ?? SimpleObjectBracketType.bracket;
    this.bracketUsage = attributes?.bracketUsage ?? SimpleObjectBracketUsage.unspecified;
    this.repeatPattern = attributes?.repeatPattern ?? SimpleObjectRepeatPattern.unspecified;
    this.flipType = attributes?.flipType ?? SimpleObjectFlipType.unspecified;
    this.bioShape = attributes?.bioShape ?? SimpleObjectBioShape.dnaHelix;
    this.diagramKind = attributes?.diagramKind ?? SimpleObjectDiagramKind.table;
    this.diagramOptions = { ...(attributes?.diagramOptions ?? {}) };
    this.symbol = attributes?.symbol ?? 'plus';
    this.groupId = attributes?.groupId;
    this.locked = attributes?.locked ?? false;
    this.zIndex = attributes?.zIndex;
    this.cornerRadius = attributes?.cornerRadius ?? 0;
    this.shadow = attributes?.shadow ?? false;
  }

  clone(): SimpleObject {
    return new SimpleObject(this);
  }

  center(): Vec2 {
    if (
      this.mode === SimpleObjectMode.rectangle ||
      this.mode === SimpleObjectMode.bracket ||
      this.mode === SimpleObjectMode.circle ||
      this.mode === SimpleObjectMode.bioShape ||
      this.mode === SimpleObjectMode.diagram ||
      this.mode === SimpleObjectMode.symbol
    ) {
      return Vec2.centre(this.pos[0], this.pos[1]);
    }
    if (
      (this.mode === SimpleObjectMode.polyline ||
        this.mode === SimpleObjectMode.bezier) &&
      this.pos.length > 1
    ) {
      return Vec2.centre(this.pos[0], this.pos[this.pos.length - 1]);
    }
    return this.pos[0] ?? new Vec2();
  }
}

/** Every persisted field an undoable simple-object patch can touch. */
export const SIMPLE_OBJECT_PATCH_KEYS = [
  'style',
  'color',
  'lineWidth',
  'doubleLineSpacing',
  'doubled',
  'closed',
  'fill',
  'faded',
  'startArrow',
  'endArrow',
  'bracketType',
  'bracketUsage',
  'repeatPattern',
  'flipType',
  'cornerRadius',
  'shadow',
  'groupId',
  'locked',
  'zIndex',
  'diagramOptions',
] as const;

export type SimpleObjectPatchKey = (typeof SIMPLE_OBJECT_PATCH_KEYS)[number];

export type SimpleObjectPatch = {
  [K in SimpleObjectPatchKey]?: SimpleObject[K];
};

export type SimpleObjectZOrderCommand =
  | 'bring-to-front'
  | 'bring-forward'
  | 'send-backward'
  | 'send-to-back';

export type SimpleObjectNudgeDirection = 'left' | 'right' | 'up' | 'down';

/** Step (model units) used by `Editor.nudgeSelectedSimpleObjects`. */
export const SIMPLE_OBJECT_NUDGE_STEP = 0.5;

/** Minimal read-only view of `Struct.simpleObjects` needed by group helpers. */
export interface SimpleObjectLookup {
  get(id: number): SimpleObject | undefined;
  forEach(callback: (value: SimpleObject, key: number) => void): void;
}

/**
 * Expands a selection of simple objects to every object sharing a `groupId`.
 * Used by `Editor.selection` so clicking one member selects the whole group.
 */
export function expandSimpleObjectGroupSelection(
  simpleObjects: SimpleObjectLookup,
  ids: readonly number[],
): number[] {
  const groupIds = new Set<string>();
  ids.forEach((id) => {
    const groupId = simpleObjects.get(id)?.groupId;
    if (groupId) groupIds.add(groupId);
  });
  if (groupIds.size === 0) return [...ids];

  const expanded = new Set<number>(ids);
  simpleObjects.forEach((item, id) => {
    if (item.groupId && groupIds.has(item.groupId)) expanded.add(id);
  });
  return Array.from(expanded).sort((a, b) => a - b);
}

/** Stacking key: explicit zIndex, falling back to the object id. */
export function simpleObjectZIndex(
  item: { zIndex?: number } | undefined,
  id: number,
): number {
  return typeof item?.zIndex === 'number' ? item.zIndex : id;
}

/** Ascending visual order (lowest value drawn first / furthest back). */
export function compareSimpleObjectsZOrder(
  itemA: { zIndex?: number } | undefined,
  idA: number,
  itemB: { zIndex?: number } | undefined,
  idB: number,
): number {
  const diff = simpleObjectZIndex(itemA, idA) - simpleObjectZIndex(itemB, idB);
  return diff === 0 ? idA - idB : diff;
}
