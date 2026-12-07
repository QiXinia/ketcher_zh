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

import {
  RxnArrowMode,
  SimpleObjectMode,
  findStereoAtoms,
  IMAGE_KEY,
  MULTITAIL_ARROW_TOOL_NAME,
  CREATE_MONOMER_TOOL_NAME,
} from 'ketcher-core';

import { bond as bondSchema } from '../data/schema/struct-schema';
import isHidden from './isHidden';
import { toBondType } from '../data/convert/structconv';
import { isFlipDisabled } from './flips';
import { MONOMER_WIZARD_DISALLOWED_BOND_TYPES } from '../views/components/ContextMenu/utils';
import i18n from '../../../i18n';
import { getBondDisplayTitle } from '../../../i18n/helpers';
import type { UiAction } from './action.types';

type ToolActionEntry = Omit<UiAction, 'action'> & {
  action?: UiAction['action'];
};

const toolActions: Record<string, ToolActionEntry> = {
  hand: {
    get title() {
      return i18n.t('tools.handTool');
    },
    enabledInViewOnly: true,
    shortcut: 'Mod+Alt+h',
    action: { tool: 'hand' },
    hidden: (options) => isHidden(options, 'hand'),
  },
  'select-rectangle': {
    get title() {
      return i18n.t('tools.rectangleSelection');
    },
    enabledInViewOnly: true,
    shortcut: ['Shift+Tab', 'Escape'],
    action: { tool: 'select', opts: 'rectangle' },
    hidden: (options) => isHidden(options, 'select-rectangle'),
  },
  'select-lasso': {
    get title() {
      return i18n.t('tools.lassoSelection');
    },
    enabledInViewOnly: true,
    shortcut: ['Shift+Tab', 'Escape'],
    action: { tool: 'select', opts: 'lasso' },
  },
  'select-structure': {
    get title() {
      return i18n.t('tools.structureSelection');
    },
    shortcut: ['Shift+Tab', 'Escape'],
    action: { tool: 'select', opts: 'fragment' },
    hidden: (options) => isHidden(options, 'select-structure'),
  },
  'select-fragment': {
    get title() {
      return i18n.t('tools.fragmentSelection');
    },
    shortcut: ['Shift+Tab', 'Escape'],
    action: { tool: 'fragmentSelection' },
    hidden: (options) => isHidden(options, 'select-fragment'),
  },
  erase: {
    get title() {
      return i18n.t('tools.erase');
    },
    shortcut: ['Delete', 'Backspace'],
    action: { tool: 'eraser', opts: 1 }, // TODO last selector mode is better
    hidden: (options) => isHidden(options, 'erase'),
  },
  chain: {
    get title() {
      return i18n.t('tools.chain');
    },
    action: { tool: 'chain' },
    hidden: (options) => isHidden(options, 'chain'),
  },
  'enhanced-stereo': {
    shortcut: 'Alt+e',
    get title() {
      return i18n.t('tools.stereochemistry');
    },
    action: { tool: 'enhancedStereo' },
    disabled: (editor) =>
      editor.isMonomerCreationWizardActive ||
      findStereoAtoms(
        editor?.struct(),
        Array.from(editor?.struct().atoms.keys()),
      ).length === 0,
    hidden: (options) => isHidden(options, 'enhanced-stereo'),
  },
  'charge-plus': {
    shortcut: ['Equal', 'Shift+Equal', 'NumpadAdd'],
    get title() {
      return i18n.t('tools.chargePlus');
    },
    action: { tool: 'charge', opts: 1 },
    hidden: (options) => isHidden(options, 'charge-plus'),
  },
  'charge-minus': {
    shortcut: ['Minus', 'NumpadSubtract'],
    get title() {
      return i18n.t('tools.chargeMinus');
    },
    action: { tool: 'charge', opts: -1 },
    hidden: (options) => isHidden(options, 'charge-minus'),
  },
  'transform-rotate': {
    get title() {
      return i18n.t('tools.rotateTool');
    },
    action: { tool: 'rotate' },
    hidden: (options) => isHidden(options, 'transform-rotate'),
  },
  'transform-flip-h': {
    shortcut: 'Alt+h',
    get title() {
      return i18n.t('tools.horizontalFlip');
    },
    action: { tool: 'rotate', opts: 'horizontal' },
    disabled: isFlipDisabled,
    hidden: (options) => isHidden(options, 'transform-flip-h'),
  },
  'transform-flip-v': {
    shortcut: 'Alt+v',
    get title() {
      return i18n.t('tools.verticalFlip');
    },
    action: { tool: 'rotate', opts: 'vertical' },
    disabled: isFlipDisabled,
    hidden: (options) => isHidden(options, 'transform-flip-v'),
  },
  sgroup: {
    shortcut: 'Mod+g',
    get title() {
      return i18n.t('tools.sgroup');
    },
    action: { tool: 'sgroup' },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'sgroup'),
  },
  arrows: {
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'arrows'),
  },
  'reaction-arrow-open-angle': {
    get title() {
      return i18n.t('tools.arrowOpenAngleTool');
    },
    action: { tool: 'reactionarrow', opts: RxnArrowMode.OpenAngle },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'reaction-arrow-open-angle'),
  },
  'reaction-arrow-one-sided-left': {
    get title() {
      return i18n.t('tools.oneSidedArrowLeft');
    },
    action: { tool: 'reactionarrow', opts: RxnArrowMode.OneSidedLeft },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'reaction-arrow-one-sided-left'),
  },
  'reaction-arrow-one-sided-right': {
    get title() {
      return i18n.t('tools.oneSidedArrowRight');
    },
    action: { tool: 'reactionarrow', opts: RxnArrowMode.OneSidedRight },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'reaction-arrow-one-sided-right'),
  },
  'reaction-arrow-no-go-cross': {
    get title() {
      return i18n.t('tools.noGoCrossArrow');
    },
    action: { tool: 'reactionarrow', opts: RxnArrowMode.NoGoCross },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'reaction-arrow-no-go-cross'),
  },
  'reaction-arrow-no-go-hash': {
    get title() {
      return i18n.t('tools.noGoHashArrow');
    },
    action: { tool: 'reactionarrow', opts: RxnArrowMode.NoGoHash },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'reaction-arrow-no-go-hash'),
  },
  'reaction-arrow-resonance': {
    get title() {
      return i18n.t('tools.resonanceArrow');
    },
    action: { tool: 'reactionarrow', opts: RxnArrowMode.Resonance },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'reaction-arrow-resonance'),
  },
  ...Object.fromEntries([
    ['90-cw', RxnArrowMode.Rotation90CW, 'tools.rotationArrow90Cw'], ['90-ccw', RxnArrowMode.Rotation90CCW, 'tools.rotationArrow90Ccw'], ['90-single-cw', RxnArrowMode.Rotation90SingleCW, 'tools.rotationArrow90SingleCw'], ['90-single-ccw', RxnArrowMode.Rotation90SingleCCW, 'tools.rotationArrow90SingleCcw'], ['90-two-headed', RxnArrowMode.Rotation90TwoHeaded, 'tools.rotationArrow90TwoHeaded'],
    ['120-cw', RxnArrowMode.Rotation120CW, 'tools.rotationArrow120Cw'], ['120-ccw', RxnArrowMode.Rotation120CCW, 'tools.rotationArrow120Ccw'], ['120-single-cw', RxnArrowMode.Rotation120SingleCW, 'tools.rotationArrow120SingleCw'], ['120-single-ccw', RxnArrowMode.Rotation120SingleCCW, 'tools.rotationArrow120SingleCcw'], ['120-two-headed', RxnArrowMode.Rotation120TwoHeaded, 'tools.rotationArrow120TwoHeaded'],
    ['180-cw', RxnArrowMode.Rotation180CW, 'tools.rotationArrow180Cw'], ['180-ccw', RxnArrowMode.Rotation180CCW, 'tools.rotationArrow180Ccw'], ['180-single-cw', RxnArrowMode.Rotation180SingleCW, 'tools.rotationArrow180SingleCw'], ['180-single-ccw', RxnArrowMode.Rotation180SingleCCW, 'tools.rotationArrow180SingleCcw'], ['180-two-headed', RxnArrowMode.Rotation180TwoHeaded, 'tools.rotationArrow180TwoHeaded'],
    ['270-cw', RxnArrowMode.Rotation270CW, 'tools.rotationArrow270Cw'], ['270-ccw', RxnArrowMode.Rotation270CCW, 'tools.rotationArrow270Ccw'], ['270-single-cw', RxnArrowMode.Rotation270SingleCW, 'tools.rotationArrow270SingleCw'], ['270-single-ccw', RxnArrowMode.Rotation270SingleCCW, 'tools.rotationArrow270SingleCcw'], ['270-two-headed', RxnArrowMode.Rotation270TwoHeaded, 'tools.rotationArrow270TwoHeaded'], ['270-elliptical-cw', RxnArrowMode.Rotation270EllipticalCW, 'tools.rotationArrow270EllipticalCw'], ['270-elliptical-ccw', RxnArrowMode.Rotation270EllipticalCCW, 'tools.rotationArrow270EllipticalCcw'],
  ].map(([suffix, mode, titleKey]) => [`reaction-arrow-rotation-${suffix}`, { get title() { return i18n.t(titleKey); }, action: { tool: 'reactionarrow', opts: mode }, disabled: (editor) => editor.isMonomerCreationWizardActive, hidden: (options) => isHidden(options, `reaction-arrow-rotation-${suffix}`) }])),
  'reaction-arrow-filled-triangle': {
    get title() {
      return i18n.t('tools.arrowFilledTriangleTool');
    },
    action: { tool: 'reactionarrow', opts: RxnArrowMode.FilledTriangle },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'reaction-arrow-filled-triangle'),
  },
  'reaction-arrow-filled-bow': {
    get title() {
      return i18n.t('tools.arrowFilledBowTool');
    },
    action: { tool: 'reactionarrow', opts: RxnArrowMode.FilledBow },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'reaction-arrow-filled-bow'),
  },
  'reaction-arrow-dashed-open-angle': {
    get title() {
      return i18n.t('tools.arrowDashedOpenAngleTool');
    },
    action: { tool: 'reactionarrow', opts: RxnArrowMode.DashedOpenAngle },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'reaction-arrow-dashed-open-angle'),
  },
  'reaction-arrow-failed': {
    get title() {
      return i18n.t('tools.failedArrowTool');
    },
    action: { tool: 'reactionarrow', opts: RxnArrowMode.Failed },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'reaction-arrow-failed'),
  },
  'reaction-arrow-retrosynthetic': {
    get title() {
      return i18n.t('tools.retrosyntheticArrowTool');
    },
    action: { tool: 'reactionarrow', opts: RxnArrowMode.Retrosynthetic },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'reaction-arrow-retrosynthetic'),
  },
  'reaction-arrow-both-ends-filled-triangle': {
    get title() {
      return i18n.t('tools.arrowBothEndsFilledTriangleTool');
    },
    action: {
      tool: 'reactionarrow',
      opts: RxnArrowMode.BothEndsFilledTriangle,
    },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) =>
      isHidden(options, 'reaction-arrow-both-ends-filled-triangle'),
  },
  'reaction-arrow-equilibrium-filled-half-bow': {
    get title() {
      return i18n.t('tools.arrowEquilibriumFilledHalfBowTool');
    },
    action: {
      tool: 'reactionarrow',
      opts: RxnArrowMode.EquilibriumFilledHalfBow,
    },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) =>
      isHidden(options, 'reaction-arrow-equilibrium-filled-half-bow'),
  },
  'reaction-arrow-equilibrium-filled-triangle': {
    get title() {
      return i18n.t('tools.arrowEquilibriumFilledTriangleTool');
    },
    action: {
      tool: 'reactionarrow',
      opts: RxnArrowMode.EquilibriumFilledTriangle,
    },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) =>
      isHidden(options, 'reaction-arrow-equilibrium-filled-triangle'),
  },
  'reaction-arrow-equilibrium-open-angle': {
    get title() {
      return i18n.t('tools.arrowEquilibriumOpenAngleTool');
    },
    action: { tool: 'reactionarrow', opts: RxnArrowMode.EquilibriumOpenAngle },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) =>
      isHidden(options, 'reaction-arrow-equilibrium-open-angle'),
  },
  'reaction-arrow-unbalanced-equilibrium-filled-half-bow': {
    get title() {
      return i18n.t('tools.arrowUnbalancedEquilibriumFilledHalfBowTool');
    },
    action: {
      tool: 'reactionarrow',
      opts: RxnArrowMode.UnbalancedEquilibriumFilledHalfBow,
    },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) =>
      isHidden(
        options,
        'reaction-arrow-unbalanced-equilibrium-filled-half-bow',
      ),
  },
  'reaction-arrow-unbalanced-equilibrium-open-half-angle': {
    get title() {
      return i18n.t('tools.arrowUnbalancedEquilibriumOpenHalfAngleTool');
    },
    action: {
      tool: 'reactionarrow',
      opts: RxnArrowMode.UnbalancedEquilibriumOpenHalfAngle,
    },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) =>
      isHidden(
        options,
        'reaction-arrow-unbalanced-equilibrium-open-half-angle',
      ),
  },
  'reaction-arrow-unbalanced-equilibrium-large-filled-half-bow': {
    get title() {
      return i18n.t('tools.arrowUnbalancedEquilibriumLargeFilledHalfBowTool');
    },
    action: {
      tool: 'reactionarrow',
      opts: RxnArrowMode.UnbalancedEquilibriumLargeFilledHalfBow,
    },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) =>
      isHidden(
        options,
        'reaction-arrow-unbalanced-equilibrium-large-filled-half-bow',
      ),
  },
  'reaction-arrow-unbalanced-equilibrium-filled-half-triangle': {
    get title() {
      return i18n.t('tools.arrowUnbalancedEquilibriumFilledHalfTriangleTool');
    },
    action: {
      tool: 'reactionarrow',
      opts: RxnArrowMode.UnbalancedEquilibriumFilledHalfTriangle,
    },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) =>
      isHidden(
        options,
        'reaction-arrow-unbalanced-equilibrium-filled-half-triangle',
      ),
  },
  'reaction-arrow-elliptical-arc-arrow-filled-bow': {
    get title() {
      return i18n.t('tools.arrowEllipticalArcFilledBowTool');
    },
    action: {
      tool: 'reactionarrow',
      opts: RxnArrowMode.EllipticalArcFilledBow,
    },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) =>
      isHidden(options, 'reaction-arrow-elliptical-arc-arrow-filled-bow'),
  },
  'reaction-arrow-elliptical-arc-arrow-filled-triangle': {
    get title() {
      return i18n.t('tools.arrowEllipticalArcFilledTriangleTool');
    },
    action: {
      tool: 'reactionarrow',
      opts: RxnArrowMode.EllipticalArcFilledTriangle,
    },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) =>
      isHidden(options, 'reaction-arrow-elliptical-arc-arrow-filled-triangle'),
  },
  'reaction-arrow-elliptical-arc-arrow-open-angle': {
    get title() {
      return i18n.t('tools.arrowEllipticalArcOpenAngleTool');
    },
    action: {
      tool: 'reactionarrow',
      opts: RxnArrowMode.EllipticalArcOpenAngle,
    },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) =>
      isHidden(options, 'reaction-arrow-elliptical-arc-arrow-open-angle'),
  },
  'reaction-arrow-elliptical-arc-arrow-open-half-angle': {
    get title() {
      return i18n.t('tools.arrowEllipticalArcOpenHalfAngleTool');
    },
    action: {
      tool: 'reactionarrow',
      opts: RxnArrowMode.EllipticalArcOpenHalfAngle,
    },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) =>
      isHidden(options, 'reaction-arrow-elliptical-arc-arrow-open-half-angle'),
  },
  [MULTITAIL_ARROW_TOOL_NAME]: {
    get title() {
      return i18n.t('tools.multiTailedArrowTool');
    },
    action: {
      tool: 'reactionarrow',
      opts: MULTITAIL_ARROW_TOOL_NAME,
    },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, MULTITAIL_ARROW_TOOL_NAME),
  },
  'reaction-plus': {
    get title() {
      return i18n.t('tools.reactionPlusTool');
    },
    action: { tool: 'reactionplus' },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'reaction-plus'),
  },
  'reaction-mapping-tools': {
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'reaction-mapping-tools'),
  },
  'reaction-map': {
    get title() {
      return i18n.t('tools.reactionMappingTool');
    },
    action: { tool: 'reactionmap' },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'reaction-map'),
  },
  'reaction-unmap': {
    get title() {
      return i18n.t('tools.reactionUnmappingTool');
    },
    action: { tool: 'reactionunmap' },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'reaction-unmap'),
  },
  rgroup: {
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'rgroup'),
  },
  'rgroup-label': {
    shortcut: 'Mod+r',
    get title() {
      return i18n.t('tools.rgroupLabelTool');
    },
    action: { tool: 'rgroupatom' },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'rgroup-label'),
  },
  'rgroup-fragment': {
    shortcut: ['Mod+Shift+r', 'Mod+r'],
    get title() {
      return i18n.t('tools.rgroupFragmentTool');
    },
    action: { tool: 'rgroupfragment' },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'rgroup-fragment'),
  },
  'rgroup-attpoints': {
    shortcut: 'Mod+r',
    get title() {
      return i18n.t('tools.attachmentPointTool');
    },
    action: { tool: 'apoint' },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'rgroup-attpoints'),
  },
  [CREATE_MONOMER_TOOL_NAME]: {
    shortcut: 'Mod+m',
    get title() {
      return i18n.t('tools.createMonomer');
    },
    action: {
      tool: CREATE_MONOMER_TOOL_NAME,
    },
    disabled: (editor) =>
      editor.isMonomerCreationWizardActive ||
      !editor.isMonomerCreationWizardEnabled,
    hidden: (options) => isHidden(options, CREATE_MONOMER_TOOL_NAME),
  },
  shapes: {
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'shapes'),
  },
  'shape-ellipse': {
    get title() {
      return i18n.t('tools.shapeEllipse');
    },
    action: { tool: 'simpleobject', opts: SimpleObjectMode.ellipse },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'shape-ellipse'),
  },
  'shape-rectangle': {
    get title() {
      return i18n.t('tools.shapeRectangle');
    },
    action: { tool: 'simpleobject', opts: SimpleObjectMode.rectangle },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'shape-rectangle'),
  },
  'shape-line': {
    get title() {
      return i18n.t('tools.shapeLine');
    },
    action: { tool: 'simpleobject', opts: SimpleObjectMode.line },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'shape-line'),
  },
  'shape-bezier': {
    get title() {
      return i18n.t('tools.shapeBezier');
    },
    action: { tool: 'simpleobject', opts: SimpleObjectMode.bezier },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'shape-bezier'),
  },
  'shape-bracket': {
    get title() {
      return i18n.t('tools.shapeBracket');
    },
    action: { tool: 'simpleobject', opts: SimpleObjectMode.bracket },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'shape-bracket'),
  },
  text: {
    shortcut: 'Alt+t',
    get title() {
      return i18n.t('tools.addText');
    },
    action: { tool: 'text' },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, 'text'),
  },
  bonds: {
    hidden: (options) => isHidden(options, 'bonds'),
  },
  [IMAGE_KEY]: {
    get title() {
      return i18n.t('tools.addImage');
    },
    action: { tool: IMAGE_KEY },
    disabled: (editor) => editor.isMonomerCreationWizardActive,
    hidden: (options) => isHidden(options, IMAGE_KEY),
  },
};

const bondCuts: Record<string, string> = {
  single: '1',
  double: '2',
  triple: '3',
  up: '1',
  down: '1',
  updown: '1',
  crossed: '2',
  any: '0',
  aromatic: '4',
};

const typeSchema = bondSchema.properties.type;
const bondTypes = typeSchema.enum as string[];
const bondTypeNames = typeSchema.enumNames as string[];

const monomerWizardDisallowedBondTypes: Set<string> = new Set(
  MONOMER_WIZARD_DISALLOWED_BOND_TYPES,
);

export default bondTypes.reduce<Record<string, ToolActionEntry>>(
  (res, type, i) => {
    res[`bond-${type}`] = {
      get title() {
        return type
          ? getBondDisplayTitle(type)
          : bondTypeNames[i] || i18n.t('bondProperties.type');
      },
      shortcut: bondCuts[type],
      action: {
        tool: 'bond',
        opts: toBondType(type),
      },
      hidden: (options) => isHidden(options, `bond-${type}`),
      ...(monomerWizardDisallowedBondTypes.has(type) && {
        disabled: (editor) => editor.isMonomerCreationWizardActive,
      }),
    };
    return res;
  },
  toolActions,
);
