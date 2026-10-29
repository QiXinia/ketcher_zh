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
  SimpleObjectAdd,
  SimpleObjectDelete,
  SimpleObjectResize,
  SimpleObjectSettingsSet,
  SimpleObjectStyleSet,
  SimpleObjectArrowSet,
  SimpleObjectCurveSet,
  SimpleObjectBracketSet,
  SimpleObjectColorSet,
} from '../operations';
import {
  SimpleObjectArrow,
  SimpleObjectBioShape,
  SimpleObjectBracketType,
  SimpleObjectBracketUsage,
  SimpleObjectDiagramKind,
  SimpleObjectFill,
  SimpleObjectFlipType,
  SimpleObjectFrameKind,
  SimpleObjectMode,
  type SimpleObjectSymbol,
  SimpleObjectRepeatPattern,
  SimpleObjectSettings,
  SimpleObjectStyle,
  SimpleObjectZOrderCommand,
  compareSimpleObjectsZOrder,
  getSimpleObjectFrameSpec,
} from 'domain/entities/simpleObject';
import type { Vec2 } from 'domain/entities/vec2';
import type {
  SimpleObjectCurveProperty,
  SimpleObjectCurveValue,
} from '../operations/simpleObject';

import { Action } from './action';

export function fromSimpleObjectDeletion(restruct, id) {
  const action = new Action();
  action.addOp(new SimpleObjectDelete(id));
  return action.perform(restruct);
}

export function fromSimpleObjectAddition(restruct, pos, mode, toCircle) {
  const action = new Action();
  action.addOp(new SimpleObjectAdd(pos, mode, toCircle));
  return action.perform(restruct);
}

/**
 * Build (without performing) a bio-shape addition. Callers perform the action
 * themselves so they can both update the editor with the inverse action and
 * read the new object id from the performed add operation.
 */
export function fromBioShapeAddition(pos: Vec2[], shape: SimpleObjectBioShape) {
  const action = new Action();
  action.addOp(
    new SimpleObjectAdd(
      pos,
      SimpleObjectMode.bioShape,
      false,
      undefined,
      SimpleObjectStyle.plain,
      SimpleObjectArrow.none,
      SimpleObjectArrow.none,
      false,
      false,
      SimpleObjectFill.none,
      false,
      SimpleObjectBracketType.bracket,
      undefined,
      1,
      1,
      SimpleObjectBracketUsage.unspecified,
      SimpleObjectRepeatPattern.unspecified,
      SimpleObjectFlipType.unspecified,
      shape,
    ),
  );
  return action;
}

/**
 * Build (without performing) a professional canvas diagram addition. Callers
 * perform the action themselves so they can both update the editor with the
 * inverse action and read the new object id from the performed add operation.
 */
export function fromDiagramAddition(
  pos: Vec2[],
  diagramKind: SimpleObjectDiagramKind,
  diagramOptions: import('domain/entities/simpleObject').SimpleObjectDiagramOptions = {},
) {
  const action = new Action();
  action.addOp(
    new SimpleObjectAdd(
      pos,
      SimpleObjectMode.diagram,
      false,
      undefined,
      SimpleObjectStyle.plain,
      SimpleObjectArrow.none,
      SimpleObjectArrow.none,
      false,
      false,
      SimpleObjectFill.none,
      false,
      SimpleObjectBracketType.bracket,
      undefined,
      1,
      1,
      SimpleObjectBracketUsage.unspecified,
      SimpleObjectRepeatPattern.unspecified,
      SimpleObjectFlipType.unspecified,
      undefined,
      undefined,
      diagramKind,
      diagramOptions,
    ),
  );
  return action;
}

/** Build a ChemDraw Chemical Symbols glyph as a native simple object. */
export function fromSymbolAddition(pos: Vec2[], symbol: SimpleObjectSymbol) {
  const action = new Action();
  action.addOp(
    new SimpleObjectAdd(
      pos,
      SimpleObjectMode.symbol,
      false,
      undefined,
      SimpleObjectStyle.plain,
      SimpleObjectArrow.none,
      SimpleObjectArrow.none,
      false,
      false,
      SimpleObjectFill.none,
      false,
      SimpleObjectBracketType.bracket,
      undefined,
      1,
      1,
      SimpleObjectBracketUsage.unspecified,
      SimpleObjectRepeatPattern.unspecified,
      SimpleObjectFlipType.unspecified,
      SimpleObjectBioShape.dnaHelix,
      [],
      SimpleObjectDiagramKind.table,
      {},
      0,
      false,
      undefined,
      false,
      undefined,
      symbol,
    ),
  );
  return action;
}

export function fromSimpleObjectResizing(
  restruct,
  id,
  d,
  current,
  anchor,
  toCircle,
) {
  const action = new Action();
  action.addOp(new SimpleObjectResize(id, d, current, anchor, false, toCircle));
  return action.perform(restruct);
}

export function fromSimpleObjectStyle(
  id: number,
  style: SimpleObjectStyle,
) {
  const action = new Action();
  action.addOp(new SimpleObjectStyleSet(id, style));
  return action;
}

export function fromSimpleObjectColor(id: number, color?: string) {
  const action = new Action();
  action.addOp(new SimpleObjectColorSet(id, color));
  return action;
}

export function fromSimpleObjectArrow(
  id: number,
  endpoint: 'start' | 'end',
  arrow: SimpleObjectArrow,
) {
  const action = new Action();
  action.addOp(new SimpleObjectArrowSet(id, endpoint, arrow));
  return action;
}

export function fromSimpleObjectCurve(
  id: number,
  property: SimpleObjectCurveProperty,
  value: SimpleObjectCurveValue,
) {
  if (
    (property === 'lineWidth' || property === 'doubleLineSpacing') &&
    (typeof value !== 'number' || !Number.isFinite(value) || value < 0.25 || value > 8)
  ) {
    throw new Error('曲线线宽和双线间距倍率必须在 0.25 到 8 之间');
  }
  const action = new Action();
  action.addOp(new SimpleObjectCurveSet(id, property, value));
  return action;
}

export function fromSimpleObjectBracket(id: number, bracketType: SimpleObjectBracketType) {
  const action = new Action();
  action.addOp(new SimpleObjectBracketSet(id, bracketType));
  return action;
}

/**
 * Builds the settings patch for one object. Callers merge these actions into a
 * single `Action` so one undo entry covers every selected object.
 */
export function fromSimpleObjectSettings(
  id: number,
  settings: SimpleObjectSettings,
) {
  const action = new Action();
  action.addOp(new SimpleObjectSettingsSet(id, settings));
  return action;
}

/** Assigns a group id to every object of the selection (one undo entry). */
export function fromSimpleObjectGroup(ids: number[], groupId: string) {
  const action = new Action();
  ids.forEach((id) => {
    action.addOp(new SimpleObjectSettingsSet(id, { groupId }));
  });
  return action;
}

/** Clears the group id of every object of an expanded selection. */
export function fromSimpleObjectUngroup(ids: number[]) {
  const action = new Action();
  ids.forEach((id) => {
    action.addOp(new SimpleObjectSettingsSet(id, { groupId: undefined }));
  });
  return action;
}

/** Locks or unlocks every object of the selection (one undo entry). */
export function fromSimpleObjectLock(ids: number[], locked: boolean) {
  const action = new Action();
  ids.forEach((id) => {
    action.addOp(new SimpleObjectSettingsSet(id, { locked }));
  });
  return action;
}

/**
 * Computes the new bottom-to-top id order for a z-order command. Selected
 * objects are always treated as one block so group members keep their
 * relative order.
 */
export function reorderSimpleObjectIds(
  ids: readonly number[],
  selected: ReadonlySet<number>,
  command: SimpleObjectZOrderCommand,
): number[] {
  const result = [...ids];
  const picked = result.filter((id) => selected.has(id));
  const rest = result.filter((id) => !selected.has(id));

  if (command === 'bring-to-front') return [...rest, ...picked];
  if (command === 'send-to-back') return [...picked, ...rest];

  if (command === 'bring-forward') {
    // Walk from the top so a contiguous selected block moves up exactly one
    // slot without its own members swapping between themselves.
    for (let index = result.length - 2; index >= 0; index -= 1) {
      if (
        selected.has(result[index]) &&
        !selected.has(result[index + 1])
      ) {
        [result[index], result[index + 1]] = [
          result[index + 1],
          result[index],
        ];
      }
    }
    return result;
  }

  // send-backward
  for (let index = 1; index < result.length; index += 1) {
    if (selected.has(result[index]) && !selected.has(result[index - 1])) {
      [result[index], result[index - 1]] = [result[index - 1], result[index]];
    }
  }
  return result;
}

/**
 * Builds the z-order action: reassigns dense `zIndex` values (0 = furthest
 * back) for every object whose stacking position changes. Performing the
 * action also invalidates every simple object because stacking is global.
 */
export function fromSimpleObjectReorder(
  restruct: any,
  selectedIds: readonly number[],
  command: SimpleObjectZOrderCommand,
) {
  const objects = restruct.molecule.simpleObjects;
  const visualOrder: number[] = Array.from(
    objects.keys() as Iterable<number>,
  ).sort((idA: number, idB: number) =>
    compareSimpleObjectsZOrder(
      objects.get(idA),
      idA,
      objects.get(idB),
      idB,
    ),
  );
  const selected = new Set<number>(
    selectedIds.filter((id) => objects.has(id)),
  );
  const nextOrder = reorderSimpleObjectIds(visualOrder, selected, command);

  const action = new Action();
  if (nextOrder.every((id, index) => id === visualOrder[index])) {
    return action;
  }
  nextOrder.forEach((id, index) => {
    const item = objects.get(id);
    if (!item || item.zIndex === index) return;
    action.addOp(new SimpleObjectSettingsSet(id, { zIndex: index }));
  });
  return action;
}

/**
 * Builds (without performing) a frame insertion. Callers perform the action so
 * they can record the inverse in history and select the new object.
 */
export function fromFrameAddition(pos: Vec2[], kind: SimpleObjectFrameKind) {
  const spec = getSimpleObjectFrameSpec(kind);
  const action = new Action();
  action.addOp(
    new SimpleObjectAdd(
      pos,
      spec.mode,
      false,
      undefined,
      SimpleObjectStyle.plain,
      SimpleObjectArrow.none,
      SimpleObjectArrow.none,
      false,
      false,
      SimpleObjectFill.none,
      false,
      spec.bracketType ?? SimpleObjectBracketType.bracket,
      undefined,
      1,
      1,
      SimpleObjectBracketUsage.unspecified,
      SimpleObjectRepeatPattern.unspecified,
      SimpleObjectFlipType.unspecified,
      undefined,
      undefined,
      SimpleObjectDiagramKind.table,
      {},
      spec.cornerRadius ?? 0,
      spec.shadow ?? false,
    ),
  );
  return action;
}
