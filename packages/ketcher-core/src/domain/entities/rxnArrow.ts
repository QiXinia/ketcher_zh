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

export enum RxnArrowMode {
  OpenAngle = 'open-angle',
  OneSidedLeft = 'one-sided-left',
  OneSidedRight = 'one-sided-right',
  NoGoCross = 'no-go-cross',
  NoGoHash = 'no-go-hash',
  Resonance = 'resonance',
  Rotation90CW = 'rotation-90-cw',
  Rotation90CCW = 'rotation-90-ccw',
  Rotation90SingleCW = 'rotation-90-single-cw',
  Rotation90SingleCCW = 'rotation-90-single-ccw',
  Rotation90TwoHeaded = 'rotation-90-two-headed',
  Rotation120CW = 'rotation-120-cw',
  Rotation120CCW = 'rotation-120-ccw',
  Rotation120SingleCW = 'rotation-120-single-cw',
  Rotation120SingleCCW = 'rotation-120-single-ccw',
  Rotation120TwoHeaded = 'rotation-120-two-headed',
  Rotation180CW = 'rotation-180-cw',
  Rotation180CCW = 'rotation-180-ccw',
  Rotation180SingleCW = 'rotation-180-single-cw',
  Rotation180SingleCCW = 'rotation-180-single-ccw',
  Rotation180TwoHeaded = 'rotation-180-two-headed',
  Rotation270CW = 'rotation-270-cw',
  Rotation270CCW = 'rotation-270-ccw',
  Rotation270SingleCW = 'rotation-270-single-cw',
  Rotation270SingleCCW = 'rotation-270-single-ccw',
  Rotation270TwoHeaded = 'rotation-270-two-headed',
  Rotation270EllipticalCW = 'rotation-270-elliptical-cw',
  Rotation270EllipticalCCW = 'rotation-270-elliptical-ccw',
  FilledTriangle = 'filled-triangle',
  FilledBow = 'filled-bow',
  DashedOpenAngle = 'dashed-open-angle',
  Failed = 'failed',
  Retrosynthetic = 'retrosynthetic',
  BothEndsFilledTriangle = 'both-ends-filled-triangle',
  EquilibriumFilledTriangle = 'equilibrium-filled-triangle',
  EquilibriumFilledHalfBow = 'equilibrium-filled-half-bow',
  EquilibriumOpenAngle = 'equilibrium-open-angle',
  UnbalancedEquilibriumFilledHalfBow = 'unbalanced-equilibrium-filled-half-bow',
  UnbalancedEquilibriumOpenHalfAngle = 'unbalanced-equilibrium-open-half-angle',
  UnbalancedEquilibriumLargeFilledHalfBow = 'unbalanced-equilibrium-large-filled-half-bow',
  UnbalancedEquilibriumFilledHalfTriangle = 'unbalanced-equilibrium-filled-half-triangle',
  EllipticalArcFilledBow = 'elliptical-arc-arrow-filled-bow',
  EllipticalArcFilledTriangle = 'elliptical-arc-arrow-filled-triangle',
  EllipticalArcOpenAngle = 'elliptical-arc-arrow-open-angle',
  EllipticalArcOpenHalfAngle = 'elliptical-arc-arrow-open-half-angle',
}

export interface RxnArrowAttributes {
  mode: RxnArrowMode;
  pos?: Array<Point>;
  height?: number;
  initiallySelected?: initiallySelectedType;
  arrowId?: number;
  lineWidth?: number;
  lineStyle?: 'solid' | 'dashed';
  annotations?: ObjectAnnotation[];
}

export class RxnArrow extends BaseMicromoleculeEntity {
  mode: RxnArrowMode;
  pos: Array<Vec2>;
  height?: number;
  arrowId?: number;
  lineWidth?: number;
  lineStyle?: 'solid' | 'dashed';

  static isElliptical(arrow) {
    return [
      RxnArrowMode.EllipticalArcFilledBow,
      RxnArrowMode.EllipticalArcFilledTriangle,
      RxnArrowMode.EllipticalArcOpenHalfAngle,
      RxnArrowMode.EllipticalArcOpenAngle,
    ].includes(arrow.mode);
  }

  constructor(attributes: RxnArrowAttributes) {
    super(attributes?.initiallySelected, attributes?.annotations);
    this.pos = [];
    this.arrowId = attributes.arrowId;
    this.lineWidth = attributes.lineWidth;
    this.lineStyle = attributes.lineStyle;

    if (attributes.pos) {
      for (let i = 0; i < attributes.pos.length; i++) {
        const currentP = attributes.pos[i];
        this.pos[i] = currentP ? new Vec2(attributes.pos[i]) : new Vec2();
      }
    }
    this.mode = attributes.mode;
    const defaultHeight = 1;

    if (RxnArrow.isElliptical(this)) {
      this.height = attributes.height ?? defaultHeight;
    }
  }

  clone() {
    return new RxnArrow(this);
  }

  center(): Vec2 {
    return Vec2.centre(this.pos[0], this.pos[1]);
  }
}
