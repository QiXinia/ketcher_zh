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
/* eslint-disable @typescript-eslint/no-explicit-any */

import {
  Action,
  type ReSGroup,
  type ReStruct,
  type Vec2,
  CoordinateTransformation,
  fromImageResize,
  fromItemsFuse,
  fromMultipleMove,
  fromSimpleObjectResizing,
  fromSimpleObjectSettings,
  fromTextDeletion,
  fromTextUpdating,
  FunctionalGroup,
  getHoverToFuse,
  getItemsToFuse,
  IMAGE_KEY,
  KetcherLogger,
  MULTITAIL_ARROW_KEY,
  SimpleObjectDiagramKind,
  SimpleObjectMode,
  isControlKey,
  SGroup,
  vectorUtils,
} from 'ketcher-core';

import LassoHelper from '../helper/lasso';
import { isMergingToMacroMolecule } from '../helper/isMacroMolecule';
import { atomLongtapEvent } from '../atom';
import SGroupTool from '../sgroup';
import type { Editor } from '../../Editor';
import { dropAndMerge } from '../helper/dropAndMerge';
import { getGroupIdsFromItemArrays } from '../helper/getGroupIdsFromItems';
import { updateSelectedAtoms } from '../../../ui/state/modal/atoms';
import { updateSelectedBonds } from '../../../ui/state/modal/bonds';
import { filterNotInContractedSGroup } from '../helper/filterNotInCollapsedSGroup';
import type { HoverTarget, Tool } from '../Tool';
import { handleMovingPosibilityCursor } from '../../utils';
import { getItemCursor } from '../../utils/getItemCursor';
import type {
  ArrowMoveTool,
  MultitailArrowClosestItem,
  ReactionArrowClosestItem,
} from '../arrow/arrow.types';
import { CommonArrowTool } from '../arrow/commonArrow';
import { MultitailArrowMoveTool } from '../arrow/multitailArrowMoveTool';
import { ReactionArrowMoveTool } from '../arrow/reactionArrowMoveTool';
import type { ClosestItemWithMap } from '../../shared/closest.types';
import {
  getFragSelection,
  getNewSelectedItems,
  getSelectedAtoms,
  getSelectedBonds,
  isItemSelected,
  onSelectionEnd,
  onSelectionLeave,
  onSelectionMove,
  onSelectionStart,
  selMerge,
} from './select.helpers';
import { findTlcLaneSpotAtPosition, findTlcSpotAtPosition, getTlcSpotCoordinates } from './tlcSpotDrag';
import { findGelBandAtPosition, getGelBandCoordinates } from './gelBandDrag';
import {
  type DragContext,
  type SelectMode,
  type SimpleObjectSelectionDragContext,
  isArrowDragContext,
  isImageSelectionDragContext,
  isSelectionMoveDragContext,
  isSimpleObjectSelectionDragContext,
} from './select.types';
import { createCopyOfSelected } from 'src/script/ui/action/createCopyOfSelected';

enum Direction {
  LEFT,
  TOP,
  RIGHT,
  DOWN,
}

class SelectTool implements Tool {
  readonly #mode: SelectMode;
  readonly #lassoHelper: LassoHelper;
  private readonly editor: Editor;
  private dragCtx: DragContext = null;
  private previousMouseMoveEvent?: PointerEvent;
  isMouseDown = false;
  isReadyForCopy = false;
  isCopied = false;
  readonly isMoving = false;
  private lastHoveredFragmentId?: number;
  private lastHoveredFragmentTarget: HoverTarget | null = null;
  private readonly multitailArrowMoveTool: ArrowMoveTool<MultitailArrowClosestItem>;
  private readonly reactionArrowMoveTool: ArrowMoveTool<ReactionArrowClosestItem>;

  constructor(editor: Editor, mode: SelectMode) {
    this.editor = editor;
    this.multitailArrowMoveTool = new MultitailArrowMoveTool(editor);
    this.reactionArrowMoveTool = new ReactionArrowMoveTool(editor);
    this.#mode = mode;
    this.#lassoHelper = new LassoHelper(
      this.#mode === 'lasso' ? 0 : 1,
      editor,
      this.#mode === 'fragment',
    );
  }

  private isCurveEditMode(): boolean {
    return this.#mode === 'curve-edit';
  }

  isSelectionRunning() {
    return this.#lassoHelper.running();
  }

  mousedown(event: PointerEvent) {
    this.isMouseDown = true;
    const rnd = this.editor.render;
    const ctab = rnd.ctab;
    const molecule = ctab.molecule;

    const map = getMapsForClosestItem(
      this.#lassoHelper.fragment || event.altKey,
    );
    const ci = this.editor.findItem(event, map, null);

    const selected = {
      ...(ci?.map === 'atoms' && { atoms: [ci.id] }),
      ...(ci?.map === 'bonds' && { bonds: [ci.id] }),
    };
    const selectedSgroups = ci
      ? getGroupIdsFromItemArrays(molecule, selected)
      : [];
    const newSelected = getNewSelectedItems(this.editor, selectedSgroups);
    // Only auto-expand the selection to the enclosing sgroup(s) when the
    // clicked item is not already part of the current selection. Otherwise
    // a click on, say, an inter-monomer bond would overwrite an existing
    // multi-selection with the atoms/bonds of just the sgroup containing one
    // of that bond's endpoints, breaking multi-drag.
    const isClickedItemInSelection =
      ci && isItemSelected(this.editor.selection(), ci, ctab);
    if (
      !isClickedItemInSelection &&
      (newSelected.atoms?.length || newSelected.bonds?.length)
    ) {
      this.editor.selection(newSelected);
    }
    const currentPosition = CoordinateTransformation.pageToModel(
      event,
      this.editor.render,
    );

    if (!ci) {
      if (this.isCurveEditMode()) {
        this.editor.selection(null);
        return;
      }
      onSelectionStart(event, this.editor, this.#lassoHelper);
      return;
    }

    if (this.isCurveEditMode() && ci.map !== 'simpleObjects') {
      this.editor.selection(null);
      return;
    }

    if (ci.map === MULTITAIL_ARROW_KEY && ci.ref) {
      this.dragCtx = this.multitailArrowMoveTool.mousedown(
        event,
        ci as MultitailArrowClosestItem,
      );
    } else if (ci.map === 'rxnArrows' && ci.ref) {
      this.dragCtx = this.reactionArrowMoveTool.mousedown(
        event,
        ci as ReactionArrowClosestItem,
      );
    } else {
      this.dragCtx = {
        item: ci,
        xy0: currentPosition,
      };
      const tableResize = ci.map === 'simpleObjects'
        ? getTableColumnResizeContext(ctab, ci.id, currentPosition)
        : null;
      if (tableResize) {
        (this.dragCtx as any).tableColumnResize = tableResize;
      }
      const tlcSpotMove = ci.map === 'simpleObjects'
        ? getTlcSpotMoveContext(ctab, ci.id, currentPosition)
        : null;
      if (tlcSpotMove && this.dragCtx?.item.map === 'simpleObjects') {
        this.dragCtx.tlcSpotMove = tlcSpotMove;
        this.dragCtx.action = new Action();
      }
      const tlcGuideMove = ci.map === 'simpleObjects'
        ? getTlcGuideMoveContext(ctab, ci.id, currentPosition)
        : null;
      if (tlcGuideMove && this.dragCtx?.item.map === 'simpleObjects' && !tlcSpotMove) {
        this.dragCtx.tlcGuideMove = tlcGuideMove;
        this.dragCtx.action = new Action();
      }
      const chromatogramPeakMove = ci.map === 'simpleObjects'
        ? getChromatogramPeakMoveContext(ctab, ci.id, currentPosition)
        : null;
      if (chromatogramPeakMove && this.dragCtx?.item.map === 'simpleObjects') {
        this.dragCtx.chromatogramPeakMove = chromatogramPeakMove;
        this.dragCtx.action = new Action();
      }
      const chromatogramBaselineMove = ci.map === 'simpleObjects'
        ? getChromatogramBaselineMoveContext(ctab, ci.id, currentPosition)
        : null;
      if (chromatogramBaselineMove && this.dragCtx?.item.map === 'simpleObjects' && !chromatogramPeakMove) {
        this.dragCtx.chromatogramBaselineMove = chromatogramBaselineMove;
        this.dragCtx.action = new Action();
      }
      const gelBandMove = ci.map === 'simpleObjects'
        ? getGelBandMoveContext(ctab, ci.id, currentPosition)
        : null;
      if (gelBandMove && this.dragCtx?.item.map === 'simpleObjects') {
        this.dragCtx.gelBandMove = gelBandMove;
        this.dragCtx.action = new Action();
      }
      if (!gelBandMove && ci.map === 'simpleObjects') {
        const gelLaneMove = getGelLaneMoveContext(ctab, ci.id, currentPosition);
        if (gelLaneMove && this.dragCtx?.item.map === 'simpleObjects') {
          this.dragCtx.gelLaneMove = gelLaneMove;
          this.dragCtx.action = new Action();
        }
      }
    }

    if (!ci || (ci.map === 'atoms' && !event.ctrlKey)) {
      atomLongtapEvent(this, rnd);
    }

    let sel = closestToSel(ci);
    const sgroups = ctab.sgroups.get(ci.id);
    const selection = this.editor.selection();
    if (ci.map === 'frags') {
      sel = getFragSelection(ctab, ci.id) ?? sel;
    } else if (
      (ci.map === 'sgroups' || ci.map === 'functionalGroups') &&
      sgroups
    ) {
      const sgroup = sgroups.item;
      sel = {
        atoms: SGroup.getAtoms(molecule, sgroup),
        bonds: SGroup.getBonds(molecule, sgroup),
      };
    } else if (ci.map === 'rgroups') {
      const rgroup = ctab.rgroups.get(ci.id);
      sel = {
        atoms: rgroup.getAtoms(rnd),
        bonds: rgroup.getBonds(rnd),
      };
    } else if (ci.map === 'sgroupData') {
      if (isSelected(selection, ci)) return;
    }

    if (event.shiftKey) {
      this.editor.selection(selMerge(sel, selection, true));
    } else {
      this.editor.selection(null);
      this.editor.selection(
        isItemSelected(selection, ci, ctab) ? selection : sel,
      );
    }

    this.handleMoveCloseToEdgeOfCanvas();

    this.isReadyForCopy = false;
    this.isCopied = false;
    if (isControlKey(event) && this.dragCtx) {
      this.isReadyForCopy = true;
    }
  }

  mousemove(event: PointerEvent) {
    this.previousMouseMoveEvent = event;
    const editor = this.editor;
    const rnd = editor.render;
    const restruct = editor.render.ctab;
    const dragCtx = this.dragCtx;

    if (this.isReadyForCopy && !this.isCopied) {
      const point = CoordinateTransformation.pageToModel(event, rnd);
      const { action, items } = createCopyOfSelected(editor, point);
      editor.selection(items);

      if (dragCtx) {
        dragCtx.copyAction = action;
      }
      this.isCopied = true;
      return;
    }

    if (dragCtx?.stopTapping) dragCtx.stopTapping();

    if (isArrowDragContext(dragCtx)) {
      if (dragCtx.action) {
        dragCtx.action.perform(restruct);
      }

      if (CommonArrowTool.isDragContextReaction(dragCtx)) {
        dragCtx.action = this.reactionArrowMoveTool.mousemove(event, dragCtx);
      } else if (CommonArrowTool.isDragContextMultitail(dragCtx)) {
        dragCtx.action = this.multitailArrowMoveTool.mousemove(event, dragCtx);
      }
      if (dragCtx.action) {
        editor.update(dragCtx.action, true);
        return true;
      }
    }

    if (isSelectionMoveDragContext(dragCtx)) {
      const selectionDragCtx = dragCtx;
      const atoms = restruct.molecule.atoms;
      const selection = editor.selection();
      if (selectionDragCtx.tlcSpotMove) {
        const current = CoordinateTransformation.pageToModel(event, rnd);
        const coordinates = getTlcSpotCoordinates(selectionDragCtx.tlcSpotMove, current);
        if (!coordinates) return true;
        const { x, y } = coordinates;
        const currentOptions = rnd.ctab.molecule.simpleObjects.get(selectionDragCtx.tlcSpotMove.id)?.diagramOptions ?? {};
        if (selectionDragCtx.tlcSpotMove.laneIndex !== undefined) {
          const lanes = (selectionDragCtx.tlcSpotMove.baseLanes ?? []).map((lane) => ({ ...lane, spots: (lane.spots ?? []).map((spot) => ({ ...spot })) }));
          const lane = lanes[selectionDragCtx.tlcSpotMove.laneIndex];
          const spot = lane?.spots?.[selectionDragCtx.tlcSpotMove.spotIndex];
          if (!lane || !spot) return true;
          const absoluteX = coordinates.x;
          const absoluteY = coordinates.y;
          const origin = currentOptions.originFraction === undefined ? currentOptions.baseline ?? 57 : 66 - 60 * Math.max(0, Math.min(1, currentOptions.originFraction));
          const front = currentOptions.solventFrontFraction === undefined ? currentOptions.solventFront ?? 14 : 6 + 60 * Math.max(0, Math.min(1, currentOptions.solventFrontFraction));
          spot.x = Math.max(-12, Math.min(12, absoluteX - lane.x));
          if (spot.rf === undefined) spot.y = absoluteY;
          else if (front !== origin) spot.rf = Math.max(0, Math.min(1, (absoluteY - origin) / (front - origin)));
          const nextAction = fromSimpleObjectSettings(selectionDragCtx.tlcSpotMove.id, { diagramOptions: { ...currentOptions, tlcLanes: lanes } });
          if (selectionDragCtx.action) selectionDragCtx.action.perform(rnd.ctab);
          selectionDragCtx.action = nextAction.perform(rnd.ctab);
          editor.update(true);
          return true;
        }
        const spots = selectionDragCtx.tlcSpotMove.baseSpots.map((spot, index) => {
          if (index !== selectionDragCtx.tlcSpotMove!.spotIndex) return { ...spot };
          if (spot.rf === undefined) return { ...spot, x, y };
          const origin = currentOptions.originFraction === undefined
            ? currentOptions.baseline ?? 57
            : 66 - 60 * Math.max(0, Math.min(1, currentOptions.originFraction));
          const front = currentOptions.solventFrontFraction === undefined
            ? currentOptions.solventFront ?? 14
            : 6 + 60 * Math.max(0, Math.min(1, currentOptions.solventFrontFraction));
          const rf = front === origin ? spot.rf : Math.max(0, Math.min(1, (y - origin) / (front - origin)));
          return { ...spot, x, y, rf };
        });
        const nextAction = fromSimpleObjectSettings(selectionDragCtx.tlcSpotMove.id, {
          diagramOptions: { ...currentOptions, spots },
        });
        if (selectionDragCtx.action) selectionDragCtx.action.perform(rnd.ctab);
        selectionDragCtx.action = nextAction.perform(rnd.ctab);
        editor.update(true);
        return true;
      }
      if (selectionDragCtx.tlcGuideMove) {
        const move = selectionDragCtx.tlcGuideMove;
        const position = CoordinateTransformation.pageToModel(event, rnd);
        const normalizedY = Math.max(6, Math.min(66, ((position.y - move.top) / move.height) * 70));
        const currentOptions = rnd.ctab.molecule.simpleObjects.get(move.id)?.diagramOptions ?? {};
        const patch = move.guide === 'origin'
          ? { originFraction: Math.max(0, Math.min(1, (66 - normalizedY) / 60)) }
          : { solventFrontFraction: Math.max(0, Math.min(1, (normalizedY - 6) / 60)) };
        const nextAction = fromSimpleObjectSettings(move.id, { diagramOptions: { ...currentOptions, ...patch } });
        if (selectionDragCtx.action) selectionDragCtx.action.perform(rnd.ctab);
        selectionDragCtx.action = nextAction.perform(rnd.ctab);
        editor.update(true);
        return true;
      }
      if (selectionDragCtx.chromatogramPeakMove) {
        const move = selectionDragCtx.chromatogramPeakMove;
        const coordinates = getChromatogramPeakCoordinates(move, CoordinateTransformation.pageToModel(event, rnd));
        if (!coordinates) return true;
        const item = rnd.ctab.molecule.simpleObjects.get(move.id);
        const currentOptions = item?.diagramOptions ?? {};
        const peaks = move.basePeaks.map((peak, index) => index === move.peakIndex
          ? { ...peak, x: coordinates.x, height: coordinates.height }
          : { ...peak });
        const nextAction = fromSimpleObjectSettings(move.id, {
          diagramOptions: { ...currentOptions, peaks },
        });
        if (selectionDragCtx.action) selectionDragCtx.action.perform(rnd.ctab);
        selectionDragCtx.action = nextAction.perform(rnd.ctab);
        editor.update(true);
        return true;
      }
      if (selectionDragCtx.chromatogramBaselineMove) {
        const move = selectionDragCtx.chromatogramBaselineMove;
        const position = CoordinateTransformation.pageToModel(event, rnd);
        const baseline = Math.max(8, Math.min(90, ((position.y - move.top) / move.height) * 70));
        const item = rnd.ctab.molecule.simpleObjects.get(move.id);
        const currentOptions = item?.diagramOptions ?? {};
        const nextAction = fromSimpleObjectSettings(move.id, { diagramOptions: { ...currentOptions, baseline } });
        if (selectionDragCtx.action) selectionDragCtx.action.perform(rnd.ctab);
        selectionDragCtx.action = nextAction.perform(rnd.ctab);
        editor.update(true);
        return true;
      }
      if (selectionDragCtx.gelBandMove) {
        const move = selectionDragCtx.gelBandMove;
        const coordinates = getGelBandCoordinates(move, CoordinateTransformation.pageToModel(event, rnd));
        if (!coordinates) return true;
        const item = rnd.ctab.molecule.simpleObjects.get(move.id);
        const currentOptions = item?.diagramOptions ?? {};
        const bands = move.baseBands.map((band, index) => index === move.bandIndex
          ? { ...band, y: coordinates.y }
          : { ...band });
        const nextAction = fromSimpleObjectSettings(move.id, {
          diagramOptions: { ...currentOptions, bands },
        });
        if (selectionDragCtx.action) selectionDragCtx.action.perform(rnd.ctab);
        selectionDragCtx.action = nextAction.perform(rnd.ctab);
        editor.update(true);
        return true;
      }
      if (selectionDragCtx.gelLaneMove) {
        const move = selectionDragCtx.gelLaneMove;
        if (!(move.width > 0)) return true;
        const position = CoordinateTransformation.pageToModel(event, rnd);
        const x = Math.max(8, Math.min(92, ((position.x - move.left) / move.width) * 100));
        const lanes = move.baseLanes.map((lane, index) => index === move.laneIndex ? { ...lane, x } : { ...lane });
        const item = rnd.ctab.molecule.simpleObjects.get(move.id);
        const currentOptions = item?.diagramOptions ?? {};
        const nextAction = fromSimpleObjectSettings(move.id, { diagramOptions: { ...currentOptions, lanes } });
        if (selectionDragCtx.action) selectionDragCtx.action.perform(rnd.ctab);
        selectionDragCtx.action = nextAction.perform(rnd.ctab);
        editor.update(true);
        return true;
      }

      /* handle atoms */
      const shouldDisplayDegree =
        selectionDragCtx.item.map === 'atoms' &&
        atoms?.get(selectionDragCtx.item.id)?.neighbors.length === 1 &&
        selection?.atoms?.length === 1 &&
        !selection.bonds;
      if (shouldDisplayDegree) {
        // moving selected objects
        const pos = CoordinateTransformation.pageToModel(event, rnd);
        const angle = vectorUtils.calcAngle(selectionDragCtx.xy0, pos);
        const degrees = vectorUtils.degrees(angle);
        editor.event.message.dispatch({ info: degrees + 'º' });
      }
      /* end */

      /* handle image resize */
      if (isImageSelectionDragContext(selectionDragCtx)) {
        if (selectionDragCtx.action) selectionDragCtx.action.perform(rnd.ctab);
        const position = CoordinateTransformation.pageToModel(event, rnd);
        selectionDragCtx.action = fromImageResize(
          rnd.ctab,
          selectionDragCtx.item.id,
          position,
          selectionDragCtx.item.ref,
        );
        editor.update(selectionDragCtx.action, true);
        return true;
      }
      /* end + fullstop */

      /* handle simpleObjects */
      if (isSimpleObjectSelectionDragContext(selectionDragCtx)) {
        const tableColumnResize = (selectionDragCtx as any).tableColumnResize as TableColumnResizeContext | undefined;
        if (tableColumnResize) {
          if (selectionDragCtx.action) selectionDragCtx.action.perform(rnd.ctab);
          const current = CoordinateTransformation.pageToModel(event, rnd);
          const widths = tableColumnResize.baseWidths.slice();
          const delta = ((current.x - tableColumnResize.startX) / tableColumnResize.tableWidth) * tableColumnResize.totalWeight;
          const left = Math.max(0.1, tableColumnResize.baseWidths[tableColumnResize.column] + delta);
          const right = Math.max(0.1, tableColumnResize.baseWidths[tableColumnResize.column + 1] - (left - tableColumnResize.baseWidths[tableColumnResize.column]));
          widths[tableColumnResize.column] = left;
          widths[tableColumnResize.column + 1] = right;
          selectionDragCtx.action = fromSimpleObjectSettings(tableColumnResize.id, {
            diagramOptions: { tableColumnWidths: widths },
          });
          editor.update(selectionDragCtx.action, true);
          return true;
        }
        if (this.isCurveEditMode()) {
          const item = restruct.molecule.simpleObjects.get(selectionDragCtx.item.id);
          if (!item || !['line', 'polyline', 'bezier'].includes(item.mode)) return true;
        }
        if (selectionDragCtx.action) selectionDragCtx.action.perform(rnd.ctab);
        const props = getResizingProps(editor, selectionDragCtx, event);
        selectionDragCtx.action = fromSimpleObjectResizing(
          ...props,
          event.shiftKey,
        );
        editor.update(selectionDragCtx.action, true);
        return true;
      }
      /* end + fullstop */

      /* handle functionalGroups */
      if (
        selectionDragCtx.item.map === 'functionalGroups' &&
        !selectionDragCtx.action
      ) {
        editor.event.showInfo.dispatch(null);
      }
      /* end */

      if (selectionDragCtx.action) {
        selectionDragCtx.action.perform(restruct);
      }

      const expSel = editor.explicitSelected();
      selectionDragCtx.action = fromMultipleMove(
        restruct,
        expSel,
        CoordinateTransformation.pageToModel(event, editor.render).sub(
          selectionDragCtx.xy0,
        ),
      );

      const visibleSelectedItems = filterNotInContractedSGroup(
        expSel,
        this.editor.struct(),
      );
      selectionDragCtx.mergeItems = getItemsToFuse(
        editor,
        visibleSelectedItems,
      );
      editor.hover(getHoverToFuse(selectionDragCtx.mergeItems));

      editor.update(selectionDragCtx.action, true);
    } else {
      const isSelectionRunning = onSelectionMove(
        event,
        this.editor,
        this.#lassoHelper,
      );
      if (!isSelectionRunning) {
        const maps = getMapsForClosestItem(
          this.#lassoHelper.fragment || event.altKey,
        );
        const item = editor.findItem(event, maps, null);
        let hoverTarget: HoverTarget | null = item;

        if (item?.map === 'frags') {
          if (this.lastHoveredFragmentId !== item.id) {
            this.lastHoveredFragmentId = item.id;
            this.lastHoveredFragmentTarget = getHoverTarget(item, editor);
          }
          hoverTarget = this.lastHoveredFragmentTarget;
        } else {
          this.lastHoveredFragmentId = undefined;
          this.lastHoveredFragmentTarget = null;
        }

        editor.hover(hoverTarget, null, event);
        handleMovingPosibilityCursor(
          item,
          this.editor.render.paper.canvas,
          getItemCursor(this.editor.render, item),
        );
      }
    }

    return true;
  }

  mouseup(event: PointerEvent) {
    if (!this.isMouseDown) {
      return;
    }
    this.isMouseDown = false;
    this.isReadyForCopy = false;

    const editor = this.editor;
    const selected = editor.selection();
    const struct = editor.render.ctab;
    const molecule = struct.molecule;
    const dragCtx = this.dragCtx;

    // add all items of all selectedSGroups to selection
    const selectedSgroups = selected
      ? getGroupIdsFromItemArrays(molecule, selected)
      : [];

    if (dragCtx?.stopTapping) dragCtx.stopTapping();

    /* ignore salts and solvents */
    const possibleSaltOrSolvent = struct.sgroups.get(
      selectedSgroups[selectedSgroups.length - 1],
    );
    const isDraggingSaltOrSolventOnStructure = SGroup.isSaltOrSolvent(
      possibleSaltOrSolvent?.item?.data?.name,
    );
    const isDraggingCustomSgroupOnStructure =
      SGroup.isSuperAtom(possibleSaltOrSolvent?.item) &&
      !FunctionalGroup.isFunctionalGroup(possibleSaltOrSolvent?.item);
    if (
      dragCtx &&
      (isDraggingCustomSgroupOnStructure ||
        isDraggingSaltOrSolventOnStructure ||
        this.isDraggingStructureOnSaltOrSolvent(dragCtx, struct.sgroups))
    ) {
      preventSaltAndSolventsMerge(struct, dragCtx, editor);
      this.dragCtx = null;
    }
    /* end */
    if (isArrowDragContext(dragCtx)) {
      if (CommonArrowTool.isDragContextReaction(dragCtx)) {
        dragCtx.action = this.reactionArrowMoveTool.mouseup(event, dragCtx);
      } else if (CommonArrowTool.isDragContextMultitail(dragCtx)) {
        dragCtx.action = this.multitailArrowMoveTool.mouseup(event, dragCtx);
      }
      if (dragCtx.action) {
        this.editor.update(dragCtx.action);
        this.editor.update(true);
      }
      this.dragCtx = null;
      editor.event.message.dispatch({ info: false });
      this.editor.rotateController.rerender();
      return;
    }

    if (isSelectionMoveDragContext(dragCtx)) {
      if (dragCtx.tlcSpotMove || dragCtx.tlcGuideMove || dragCtx.chromatogramPeakMove || dragCtx.chromatogramBaselineMove) {
        if (dragCtx.action && !dragCtx.action.isDummy(struct)) {
          editor.update(dragCtx.action);
          dragCtx.action = null;
        }
      } else if (!isMergingToMacroMolecule(this.editor, dragCtx)) {
        dropAndMerge(
          editor,
          dragCtx.mergeItems,
          dragCtx.action,
          dragCtx.copyAction,
        );
      }
    } else {
      onSelectionEnd(event, this.editor, this.#lassoHelper);
    }
    this.dragCtx = null;
    editor.event.message.dispatch({
      info: false,
    });

    this.editor.rotateController.rerender();
  }

  dblclick(event) {
    const editor = this.editor;
    const struct = editor.render.ctab;
    const { molecule, sgroups } = struct;
    const functionalGroups = molecule.functionalGroups;
    const ci = editor.findItem(
      event,
      ['atoms', 'bonds', 'sgroups', 'functionalGroups', 'sgroupData', 'texts'],
      null,
    );

    const atomResult: number[] = [];
    const bondResult: number[] = [];
    const result: number[] = [];
    if (ci && functionalGroups && ci.map === 'atoms') {
      const atomId = FunctionalGroup.atomsInFunctionalGroup(
        functionalGroups,
        ci.id,
      );
      const atomFromStruct = atomId !== null && struct.atoms.get(atomId)?.a;
      if (
        atomFromStruct &&
        !FunctionalGroup.isAtomInContractedFunctionalGroup(
          // TODO: examine if this code is really needed, seems like its a hack
          atomFromStruct,
          sgroups,
          functionalGroups,
        )
      )
        atomResult.push(atomId);
    }
    if (ci && functionalGroups && ci.map === 'bonds') {
      const bondId = FunctionalGroup.bondsInFunctionalGroup(
        molecule,
        functionalGroups,
        ci.id,
      );
      const bondFromStruct = bondId !== null && struct.bonds.get(bondId)?.b;
      if (
        bondFromStruct &&
        !FunctionalGroup.isBondInContractedFunctionalGroup(
          // TODO: examine if this code is really needed, seems like its a hack
          bondFromStruct,
          sgroups,
          functionalGroups,
        )
      )
        bondResult.push(bondId);
    }
    if (atomResult.length > 0) {
      for (const id of atomResult) {
        const fgId = FunctionalGroup.findFunctionalGroupByAtom(
          functionalGroups,
          id,
        );
        if (fgId !== null && !result.includes(fgId)) {
          result.push(fgId);
        }
      }
      editor.event.removeFG.dispatch({ fgIds: result });
      return;
    } else if (bondResult.length > 0) {
      for (const id of bondResult) {
        const fgId = FunctionalGroup.findFunctionalGroupByBond(
          molecule,
          functionalGroups,
          id,
        );
        if (fgId !== null && !result.includes(fgId)) {
          result.push(fgId);
        }
      }
      this.editor.event.removeFG.dispatch({ fgIds: result });
      return;
    }
    if (!ci) return;

    const selection = this.editor.selection();

    if (ci.map === 'atoms') {
      const atoms = getSelectedAtoms(selection, molecule);
      const changeAtomPromise = editor.event.elementEdit.dispatch(atoms);
      updateSelectedAtoms({
        atoms: selection?.atoms ?? [],
        editor,
        changeAtomPromise,
      });
    } else if (ci.map === 'bonds') {
      const bonds = getSelectedBonds(selection, molecule);
      const changeBondPromise = editor.event.bondEdit.dispatch(bonds);
      updateSelectedBonds({
        bonds: selection?.bonds ?? [],
        changeBondPromise,
        editor,
      });
    } else if (
      (ci.map === 'sgroups' &&
        !FunctionalGroup.isFunctionalGroup(molecule.sgroups.get(ci.id))) ||
      ci.map === 'sgroupData'
    ) {
      editor.selection(closestToSel(ci));
      SGroupTool.sgroupDialog(editor, ci.id);
    } else if (ci.map === 'texts') {
      editor.selection(closestToSel(ci));
      const text = molecule.texts.get(ci.id);
      const dialog = editor.event.elementEdit.dispatch({
        ...text,
        type: 'text',
      });

      dialog
        .then(({ content }) => {
          if (!content) {
            editor.update(fromTextDeletion(struct, ci.id));
          } else if (content !== text?.content) {
            editor.update(fromTextUpdating(struct, ci.id, content));
          }
        })
        .catch((e) => {
          KetcherLogger.error('select.ts::SelectTool::dblclick', e);
        });
    }
    return true;
  }

  mouseleave() {
    if (this.dragCtx?.stopTapping) this.dragCtx.stopTapping();

    if (this.dragCtx?.action) {
      const action = this.dragCtx.action;
      this.editor.update(action);
    }
    onSelectionLeave(this.editor, this.#lassoHelper);

    this.dragCtx = null;
    this.lastHoveredFragmentId = undefined;
    this.lastHoveredFragmentTarget = null;

    this.editor.hover(null);
  }

  cancel() {
    if (this.dragCtx?.stopTapping) this.dragCtx.stopTapping();

    if (this.dragCtx?.action) {
      this.dragCtx.action.perform(this.editor.render.ctab);
    }
    this.dragCtx = null;
    this.isMouseDown = false;
    this.#lassoHelper.cancel();
    this.editor.hover(null);
  }

  private isDraggingStructureOnSaltOrSolvent(
    dragCtx: Pick<NonNullable<DragContext>, 'mergeItems'> | null | undefined,
    sgroups: Map<number, ReSGroup>,
  ) {
    let isDraggingOnSaltOrSolventAtom;
    let isDraggingOnSaltOrSolventBond;
    if (dragCtx?.mergeItems) {
      const mergeAtoms = Array.from(dragCtx.mergeItems.atoms.values());
      const mergeBonds = Array.from(dragCtx.mergeItems.bonds.values());
      const sgroupsOnCanvas = Array.from(sgroups.values())
        .map(({ item }) => item)
        .filter((sgroup): sgroup is SGroup => !!sgroup);
      isDraggingOnSaltOrSolventAtom = mergeAtoms.some((atomId) =>
        SGroup.isAtomInSaltOrSolvent(atomId as number, sgroupsOnCanvas),
      );
      isDraggingOnSaltOrSolventBond = mergeBonds.some((bondId) =>
        SGroup.isBondInSaltOrSolvent(bondId as number, sgroupsOnCanvas),
      );
    }
    return isDraggingOnSaltOrSolventAtom || isDraggingOnSaltOrSolventBond;
  }

  private isCloseToEdgeOfCanvas(event: PointerEvent) {
    const EDGE_OFFSET = 50;
    const mousePositionInCanvas = CoordinateTransformation.pageToCanvas(
      event,
      this.editor.render,
    );
    const viewBox = this.editor.render.viewBox;

    const closeEdges: Direction[] = [];
    let isClose = false;

    if (mousePositionInCanvas.x < viewBox.minX + EDGE_OFFSET) {
      isClose = true;
      closeEdges.push(Direction.LEFT);
    }
    if (mousePositionInCanvas.x > viewBox.minX + viewBox.width - EDGE_OFFSET) {
      isClose = true;
      closeEdges.push(Direction.RIGHT);
    }
    if (mousePositionInCanvas.y < viewBox.minY + EDGE_OFFSET) {
      isClose = true;
      closeEdges.push(Direction.TOP);
    }
    if (mousePositionInCanvas.y > viewBox.minY + viewBox.height - EDGE_OFFSET) {
      isClose = true;
      closeEdges.push(Direction.DOWN);
    }

    return [isClose, closeEdges] as const;
  }

  private handleMoveCloseToEdgeOfCanvas() {
    const event = this.previousMouseMoveEvent;
    if (!event) {
      return;
    }

    const [isCloseToSomeEdgeOfScreen, closeEdges] =
      this.isCloseToEdgeOfCanvas(event);

    if (isCloseToSomeEdgeOfScreen) {
      this.mousemove(event);
      this.moveViewBox(closeEdges);
    }

    if (this.isMouseDown) {
      requestAnimationFrame(() => this.handleMoveCloseToEdgeOfCanvas());
    }
  }

  private moveViewBox(closeEdges: Direction[]) {
    const MOVE_STEP = 5;
    const render = this.editor.render;
    if (closeEdges.includes(Direction.RIGHT)) {
      render.setViewBox((prev) => ({
        ...prev,
        minX: prev.minX + MOVE_STEP,
      }));
    }
    if (closeEdges.includes(Direction.LEFT)) {
      render.setViewBox((prev) => ({
        ...prev,
        minX: prev.minX - MOVE_STEP,
      }));
    }
    if (closeEdges.includes(Direction.DOWN)) {
      render.setViewBox((prev) => ({
        ...prev,
        minY: prev.minY + MOVE_STEP,
      }));
    }
    if (closeEdges.includes(Direction.TOP)) {
      render.setViewBox((prev) => ({
        ...prev,
        minY: prev.minY - MOVE_STEP,
      }));
    }
  }
}

function closestToSel(ci) {
  const res = {};
  res[ci.map] = [ci.id];
  return res;
}

function isSelected(selection, item) {
  return selection?.[item.map]?.includes(item.id) ?? false;
}

function getHoverTarget(item: ClosestItemWithMap | null, editor: Editor) {
  if (item?.map !== 'frags') {
    return item;
  }

  const ctab = editor.render.ctab;
  const fragSelection = getFragSelection(ctab, item.id);

  if (!fragSelection) {
    return item;
  }

  return {
    map: 'merge',
    id: item.id,
    items: fragSelection,
  };
}

function preventSaltAndSolventsMerge(
  struct: ReStruct,
  dragCtx: Pick<NonNullable<DragContext>, 'action' | 'mergeItems'>,
  editor: Editor,
) {
  const action = dragCtx.action
    ? fromItemsFuse(struct, null).mergeWith(dragCtx.action)
    : fromItemsFuse(struct, null);
  editor.hover(null);
  if (dragCtx.mergeItems) {
    editor.selection(null);
  }
  editor.update(action);
  editor.event.message.dispatch({
    info: false,
  });
}

function getMapsForClosestItem(selectFragment: boolean) {
  return [
    'sgroups',
    'functionalGroups',
    'sgroupData',
    'rgroups',
    'rgroupAttachmentPoints',
    'rxnArrows',
    MULTITAIL_ARROW_KEY,
    'rxnPluses',
    'enhancedFlags',
    'simpleObjects',
    'texts',
    IMAGE_KEY,
    ...(selectFragment ? ['frags'] : ['atoms', 'bonds']),
  ];
}

function getResizingProps(
  editor: Editor,
  dragCtx: SimpleObjectSelectionDragContext,
  event: PointerEvent,
): [
  ReStruct,
  number,
  Vec2,
  Vec2,
  NonNullable<SimpleObjectSelectionDragContext['item']['ref']>,
] {
  const current = CoordinateTransformation.pageToModel(event, editor.render);
  const diff = current.sub(dragCtx.xy0);
  return [editor.render.ctab, dragCtx.item.id, diff, current, dragCtx.item.ref];
}

interface TableColumnResizeContext {
  id: number;
  column: number;
  baseWidths: number[];
  totalWeight: number;
  tableWidth: number;
  startX: number;
}

function getTlcSpotMoveContext(
  restruct: ReStruct,
  id: number,
  current: Vec2,
): NonNullable<SimpleObjectSelectionDragContext['tlcSpotMove']> | null {
  const item = restruct.molecule.simpleObjects.get(id);
  const spots = item?.mode === 'diagram' && item.diagramKind === 'tlc-plate'
    ? item.diagramOptions?.spots
    : undefined;
  const lanes = item?.mode === 'diagram' && item.diagramKind === 'tlc-plate' ? item.diagramOptions?.tlcLanes : undefined;
  if (!item || (!spots?.length && !lanes?.some((lane) => lane.spots?.length)) || item.pos.length < 2) return null;

  const left = Math.min(item.pos[0].x, item.pos[1].x);
  const top = Math.min(item.pos[0].y, item.pos[1].y);
  const width = Math.abs(item.pos[1].x - item.pos[0].x);
  const height = Math.abs(item.pos[1].y - item.pos[0].y);
  if (!(width > 0) || !(height > 0)) return null;

  if (lanes !== undefined) {
    const hit = findTlcLaneSpotAtPosition(lanes, item.diagramOptions ?? {}, { left, top, width, height }, current);
    return hit ? { id, laneIndex: hit.laneIndex, spotIndex: hit.spotIndex, baseSpots: [], baseLanes: lanes.map((lane) => ({ ...lane, spots: lane.spots?.map((spot) => ({ ...spot })) })), left, top, width, height } : null;
  }
  if (!spots?.length) return null;
  const nearestIndex = findTlcSpotAtPosition(spots, item.diagramOptions ?? {}, { left, top, width, height }, current);

  return nearestIndex < 0
    ? null
    : {
      id,
      spotIndex: nearestIndex,
      baseSpots: spots.map((spot) => ({ ...spot })),
      left,
      top,
      width,
      height,
    };
}

function getTlcGuideMoveContext(
  restruct: ReStruct,
  id: number,
  current: Vec2,
): NonNullable<SimpleObjectSelectionDragContext['tlcGuideMove']> | null {
  const item = restruct.molecule.simpleObjects.get(id);
  if (item?.mode !== 'diagram' || item.diagramKind !== SimpleObjectDiagramKind.tlcPlate || item.pos.length < 2) return null;
  const left = Math.min(item.pos[0].x, item.pos[1].x);
  const top = Math.min(item.pos[0].y, item.pos[1].y);
  const width = Math.abs(item.pos[1].x - item.pos[0].x);
  const height = Math.abs(item.pos[1].y - item.pos[0].y);
  if (!(width > 0) || !(height > 0)) return null;
  const options = item.diagramOptions ?? {};
  const origin = options.originFraction === undefined ? options.baseline ?? 57 : 66 - 60 * Math.max(0, Math.min(1, options.originFraction));
  const front = options.solventFrontFraction === undefined ? options.solventFront ?? 14 : 6 + 60 * Math.max(0, Math.min(1, options.solventFrontFraction));
  const normalizedX = ((current.x - left) / width) * 100;
  const normalizedY = ((current.y - top) / height) * 70;
  if (normalizedX < 8 || normalizedX > 92) return null;
  const tolerance = 1.3;
  if (Math.abs(normalizedY - origin) <= tolerance) return { id, guide: 'origin', left, top, width, height };
  if (Math.abs(normalizedY - front) <= tolerance) return { id, guide: 'solventFront', left, top, width, height };
  return null;
}

function getChromatogramPeakMoveContext(
  restruct: ReStruct,
  id: number,
  current: Vec2,
): NonNullable<SimpleObjectSelectionDragContext['chromatogramPeakMove']> | null {
  const item = restruct.molecule.simpleObjects.get(id);
  const peaks = item?.mode === SimpleObjectMode.diagram && item.diagramKind === SimpleObjectDiagramKind.chromatogram
    ? item.diagramOptions?.peaks
    : undefined;
  if (!item || !peaks?.length || item.pos.length < 2) return null;

  const left = Math.min(item.pos[0].x, item.pos[1].x);
  const top = Math.min(item.pos[0].y, item.pos[1].y);
  const width = Math.abs(item.pos[1].x - item.pos[0].x);
  const height = Math.abs(item.pos[1].y - item.pos[0].y);
  if (!(width > 0) || !(height > 0)) return null;

  const peakIndex = peaks.reduce((nearest, peak, index) => {
    const centerX = left + width * peak.x / 100;
    const centerY = top + height * peak.height / 70;
    const distance = Math.hypot(current.x - centerX, current.y - centerY);
    return distance < nearest.distance ? { index, distance } : nearest;
  }, { index: -1, distance: 0.35 });
  return peakIndex.index < 0
    ? null
    : {
      id,
      peakIndex: peakIndex.index,
      basePeaks: peaks.map((peak) => ({ ...peak })),
      left,
      top,
      width,
      height,
      baseline: item.diagramOptions?.baseline ?? 60,
    };
}

function getChromatogramBaselineMoveContext(
  restruct: ReStruct,
  id: number,
  current: Vec2,
): NonNullable<SimpleObjectSelectionDragContext['chromatogramBaselineMove']> | null {
  const item = restruct.molecule.simpleObjects.get(id);
  if (item?.mode !== SimpleObjectMode.diagram || item.diagramKind !== SimpleObjectDiagramKind.chromatogram || item.pos.length < 2) return null;
  const left = Math.min(item.pos[0].x, item.pos[1].x);
  const top = Math.min(item.pos[0].y, item.pos[1].y);
  const width = Math.abs(item.pos[1].x - item.pos[0].x);
  const height = Math.abs(item.pos[1].y - item.pos[0].y);
  const baseline = item.diagramOptions?.baseline ?? 60;
  if (!(width > 0) || !(height > 0)) return null;
  const baselineY = top + height * baseline / 70;
  const xRatio = (current.x - left) / width * 100;
  const distance = Math.abs(current.y - baselineY) / Math.max(height * 2.5 / 70, 0.2);
  if (xRatio < 12 || xRatio > 92 || distance > 1.15) return null;
  return { id, baseBaseline: baseline, left, top, width, height };
}

function getGelBandMoveContext(
  restruct: ReStruct,
  id: number,
  current: Vec2,
): NonNullable<SimpleObjectSelectionDragContext['gelBandMove']> | null {
  const item = restruct.molecule.simpleObjects.get(id);
  const bands = item?.mode === SimpleObjectMode.diagram && item.diagramKind === SimpleObjectDiagramKind.gelPlate
    ? item.diagramOptions?.bands
    : undefined;
  if (!item || !bands?.length || item.pos.length < 2) return null;
  const left = Math.min(item.pos[0].x, item.pos[1].x);
  const top = Math.min(item.pos[0].y, item.pos[1].y);
  const width = Math.abs(item.pos[1].x - item.pos[0].x);
  const height = Math.abs(item.pos[1].y - item.pos[0].y);
  if (!(width > 0) || !(height > 0)) return null;
  const lanes = item.diagramOptions?.lanes ?? [];
  const bandIndex = findGelBandAtPosition(bands, lanes, { left, top, width, height }, current);
  return bandIndex < 0
    ? null
    : { id, bandIndex, baseBands: bands.map((band) => ({ ...band })), left, top, width, height };
}

function getGelLaneMoveContext(
  restruct: ReStruct,
  id: number,
  current: Vec2,
): NonNullable<SimpleObjectSelectionDragContext['gelLaneMove']> | null {
  const item = restruct.molecule.simpleObjects.get(id);
  if (item?.mode !== SimpleObjectMode.diagram || item.diagramKind !== SimpleObjectDiagramKind.gelPlate || item.pos.length < 2) return null;
  const lanes = item.diagramOptions?.lanes;
  if (!lanes?.length) return null;
  const left = Math.min(item.pos[0].x, item.pos[1].x);
  const top = Math.min(item.pos[0].y, item.pos[1].y);
  const width = Math.abs(item.pos[1].x - item.pos[0].x);
  const height = Math.abs(item.pos[1].y - item.pos[0].y);
  if (!(width > 0) || !(height > 0)) return null;
  const normalizedY = ((current.y - top) / height) * 70;
  if (normalizedY < 18 || normalizedY > 64) return null;
  const nearest = lanes.reduce((candidate, lane, index) => {
    const distance = Math.abs(current.x - (left + width * lane.x / 100));
    return distance < candidate.distance ? { index, distance } : candidate;
  }, { index: -1, distance: Math.max(0.45, width * 0.06) });
  return nearest.index < 0
    ? null
    : { id, laneIndex: nearest.index, baseLanes: lanes.map((lane) => ({ ...lane })), left, top, width, height };
}

function getChromatogramPeakCoordinates(
  box: NonNullable<SimpleObjectSelectionDragContext['chromatogramPeakMove']>,
  position: Vec2,
): { x: number; height: number } | null {
  if (!(box.width > 0) || !(box.height > 0)) return null;
  return {
    x: Math.max(12, Math.min(92, ((position.x - box.left) / box.width) * 100)),
    height: Math.max(8, Math.min(box.baseline - 2, ((position.y - box.top) / box.height) * 70)),
  };
}

function getTableColumnResizeContext(
  restruct: ReStruct,
  id: number,
  current: Vec2,
): TableColumnResizeContext | null {
  const item = restruct.molecule.simpleObjects.get(id);
  if (!item || item.mode !== 'diagram' || item.diagramKind !== 'table' || item.pos.length < 2) return null;
  const columns = Math.max(1, Math.min(12, Math.round(item.diagramOptions?.tableColumns ?? 4)));
  if (columns < 2) return null;
  const baseWidths = Array.from({ length: columns }, (_value, index) => {
    const width = item.diagramOptions?.tableColumnWidths?.[index];
    return typeof width === 'number' && width > 0 ? width : 1;
  });
  const totalWeight = baseWidths.reduce((sum, width) => sum + width, 0);
  const tableWidth = Math.abs(item.pos[1].x - item.pos[0].x);
  if (!(tableWidth > 0) || !(totalWeight > 0)) return null;
  const left = Math.min(item.pos[0].x, item.pos[1].x);
  let cumulative = 0;
  for (let column = 0; column < columns - 1; column += 1) {
    cumulative += baseWidths[column] / totalWeight;
    const boundaryX = left + tableWidth * (0.0435 + cumulative * 0.913);
    if (Math.abs(current.x - boundaryX) <= Math.max(0.45, tableWidth * 0.018)) {
      return { id, column, baseWidths, totalWeight, tableWidth: tableWidth * 0.913, startX: current.x };
    }
  }
  return null;
}

export default SelectTool;
