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
      this.mode === SimpleObjectMode.diagram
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
