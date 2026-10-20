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
  pos?: Array<Point>;
  initiallySelected?: initiallySelectedType;
  annotations?: ObjectAnnotation[];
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
