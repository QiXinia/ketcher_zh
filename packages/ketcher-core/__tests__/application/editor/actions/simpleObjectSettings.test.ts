import { Render, ReStruct } from 'application/render';
import type { RenderOptions } from 'application/render/render.types';
import { Action } from 'application/editor/actions/action';
import {
  fromSimpleObjectGroup,
  fromSimpleObjectLock,
  fromSimpleObjectReorder,
  fromSimpleObjectSettings,
  fromSimpleObjectUngroup,
  reorderSimpleObjectIds,
} from 'application/editor/actions/simpleobject';
import { fromJoin } from 'application/editor/actions/join';
import {
  SimpleObjectDelete,
  SimpleObjectMove,
  SimpleObjectSettingsSet,
} from 'application/editor/operations/simpleObject';
import {
  SimpleObject,
  SimpleObjectFill,
  SimpleObjectMode,
  SimpleObjectStyle,
  SimpleObjectZOrderCommand,
  expandSimpleObjectGroupSelection,
  validateSimpleObjectSettings,
  Vec2,
  Struct,
} from 'domain/entities';

function createRestruct(objects: SimpleObject[]) {
  const struct = new Struct();
  objects.forEach((item) => struct.simpleObjects.add(item));
  const render = new Render(document as unknown as HTMLElement, {
    microModeScale: 20,
    width: 100,
    height: 100,
  } as RenderOptions);
  const restruct = new ReStruct(struct, render);
  return { struct, render, restruct };
}

const rectangle = () =>
  new SimpleObject({
    mode: SimpleObjectMode.rectangle,
    pos: [new Vec2(0, 0), new Vec2(10, 6)],
  });

describe('Simple object settings', () => {
  it('applies one merged settings request with a single undo/redo entry', () => {
    const first = rectangle();
    const second = rectangle();
    const { struct, restruct } = createRestruct([first, second]);

    const action = new Action()
      .mergeWith(
        fromSimpleObjectSettings(0, {
          color: '#ff0000',
          cornerRadius: 2,
          shadow: true,
          style: SimpleObjectStyle.dashed,
          fill: SimpleObjectFill.shaded,
        }),
      )
      .mergeWith(fromSimpleObjectSettings(1, { cornerRadius: 2, shadow: true }));
    expect(action.operations).toHaveLength(2);

    const undoAction = action.perform(restruct);
    expect(undoAction.operations).toHaveLength(2);
    expect(undoAction.isDummy(restruct)).toBe(false);
    expect(struct.simpleObjects.get(0)).toMatchObject({
      color: '#ff0000',
      cornerRadius: 2,
      shadow: true,
      style: SimpleObjectStyle.dashed,
      fill: SimpleObjectFill.shaded,
    });
    expect(struct.simpleObjects.get(1)).toMatchObject({
      cornerRadius: 2,
      shadow: true,
    });

    const redoAction = undoAction.perform(restruct);
    expect(struct.simpleObjects.get(0)).toMatchObject({
      color: undefined,
      cornerRadius: 0,
      shadow: false,
      style: SimpleObjectStyle.plain,
      fill: SimpleObjectFill.none,
    });
    expect(struct.simpleObjects.get(1)?.cornerRadius).toBe(0);

    redoAction.perform(restruct);
    expect(struct.simpleObjects.get(0)).toMatchObject({
      color: '#ff0000',
      cornerRadius: 2,
      shadow: true,
    });
  });

  it('treats a settings request that changes nothing as a no-op', () => {
    const item = rectangle();
    const { restruct } = createRestruct([item]);
    const undoAction = fromSimpleObjectSettings(0, {
      cornerRadius: 0,
      shadow: false,
      color: '#ff0000',
    })
      .mergeWith(fromSimpleObjectSettings(0, { color: '#ff0000' }))
      .perform(restruct);
    const changed = undoAction.operations.filter(
      (operation) => !operation.isDummy(restruct),
    );
    expect(changed).toHaveLength(1);
  });

  it('validates the complete request before applying anything', () => {
    expect(() =>
      validateSimpleObjectSettings({ color: 'red' }),
    ).toThrow('十六进制');
    expect(() => validateSimpleObjectSettings({ color: '#12345' })).toThrow(
      '十六进制',
    );
    expect(validateSimpleObjectSettings({ color: '#ABC' }).color).toBe('#ABC');
    expect(validateSimpleObjectSettings({ color: '#a1b2c3' }).color).toBe(
      '#a1b2c3',
    );
    expect(() => validateSimpleObjectSettings({ lineWidth: 0.24 })).toThrow(
      '0.25 到 8',
    );
    expect(() =>
      validateSimpleObjectSettings({ doubleLineSpacing: 8.01 }),
    ).toThrow('0.25 到 8');
    expect(() => validateSimpleObjectSettings({ cornerRadius: -1 })).toThrow(
      '0 到 20',
    );
    expect(() => validateSimpleObjectSettings({ cornerRadius: 21 })).toThrow(
      '0 到 20',
    );
    expect(() =>
      validateSimpleObjectSettings({
        style: 'wiggly' as SimpleObjectStyle,
      }),
    ).toThrow('线型');
    expect(
      validateSimpleObjectSettings({ cornerRadius: 20, shadow: true }),
    ).toEqual({ cornerRadius: 20, shadow: true });
  });

  it('keeps the operation invertible through repeated undo/redo', () => {
    const item = rectangle();
    const { restruct } = createRestruct([item]);
    const inverse = new SimpleObjectSettingsSet(0, {
      cornerRadius: 3,
      shadow: true,
    }).perform(restruct);
    const redo = inverse.perform(restruct);
    const undo = redo.perform(restruct);
    expect(item).toMatchObject({ cornerRadius: 3, shadow: true });
    expect(undo.isDummy(restruct)).toBe(false);
  });
});

describe('Simple object groups', () => {
  it('keeps group and stacking metadata through join', () => {
    const first = new SimpleObject({
      mode: SimpleObjectMode.line,
      pos: [new Vec2(0, 0), new Vec2(1, 0)],
      groupId: 'cw-group-join',
      zIndex: 5,
    });
    const second = new SimpleObject({
      mode: SimpleObjectMode.line,
      pos: [new Vec2(1, 0), new Vec2(2, 0)],
    });
    const { struct, restruct } = createRestruct([first, second]);
    fromJoin(restruct, { simpleObjects: [0, 1] });
    expect(struct.simpleObjects.get(2)).toMatchObject({
      mode: SimpleObjectMode.polyline,
      groupId: 'cw-group-join',
      zIndex: 5,
    });
  });
  it('expands a selection to every object sharing a group id', () => {
    const objects = [rectangle(), rectangle(), rectangle()];
    objects[0].groupId = 'cw-group-a';
    objects[2].groupId = 'cw-group-a';
    const { struct } = createRestruct(objects);

    expect(expandSimpleObjectGroupSelection(struct.simpleObjects, [2])).toEqual([
      0, 2,
    ]);
    expect(expandSimpleObjectGroupSelection(struct.simpleObjects, [1])).toEqual([
      1,
    ]);
    expect(
      expandSimpleObjectGroupSelection(struct.simpleObjects, [0, 1]),
    ).toEqual([0, 1, 2]);
  });

  it('groups and ungroups through one invertible action', () => {
    const { struct, restruct } = createRestruct([rectangle(), rectangle()]);
    const undoAction = fromSimpleObjectGroup([0, 1], 'cw-group-test').perform(
      restruct,
    );
    expect(struct.simpleObjects.get(0)?.groupId).toBe('cw-group-test');
    expect(struct.simpleObjects.get(1)?.groupId).toBe('cw-group-test');

    const redoAction = undoAction.perform(restruct);
    expect(struct.simpleObjects.get(0)?.groupId).toBeUndefined();
    redoAction.perform(restruct);
    expect(struct.simpleObjects.get(1)?.groupId).toBe('cw-group-test');

    fromSimpleObjectUngroup([0, 1]).perform(restruct);
    expect(struct.simpleObjects.get(0)?.groupId).toBeUndefined();
    expect(struct.simpleObjects.get(1)?.groupId).toBeUndefined();
  });

  it('locks and unlocks objects through one invertible action', () => {
    const { struct, restruct } = createRestruct([rectangle()]);
    const undoAction = fromSimpleObjectLock([0], true).perform(restruct);
    expect(struct.simpleObjects.get(0)?.locked).toBe(true);
    undoAction.perform(restruct);
    expect(struct.simpleObjects.get(0)?.locked).toBe(false);
  });
});

describe('Locked simple objects', () => {
  it('cannot be moved or deleted, but stays selectable/unlockable', () => {
    const item = rectangle();
    item.locked = true;
    const { struct, restruct } = createRestruct([item]);

    const moveInverse = new SimpleObjectMove(
      0,
      new Vec2(2, 2),
      false,
    ).perform(restruct);
    expect(item.pos[0]).toEqual(new Vec2(0, 0));
    expect(moveInverse.isDummy(restruct)).toBe(true);

    const deleteOperation = new SimpleObjectDelete(0);
    const deleteInverse = deleteOperation.perform(restruct);
    expect(struct.simpleObjects.get(0)).toBeDefined();
    expect(deleteInverse).not.toBe(deleteOperation);
    expect(deleteInverse.isDummy(restruct)).toBe(true);
    // The inverse of a skipped delete can never remove the object later.
    deleteInverse.perform(restruct);
    expect(struct.simpleObjects.get(0)).toBeDefined();
    expect(deleteOperation.isDummy()).toBe(true);

    item.locked = false;
    new SimpleObjectDelete(0).perform(restruct);
    expect(struct.simpleObjects.get(0)).toBeUndefined();
  });

  it('can still be moved after unlocking', () => {
    const item = rectangle();
    item.locked = true;
    const { restruct } = createRestruct([item]);
    new SimpleObjectMove(0, new Vec2(1.5, 0), false).perform(restruct);
    expect(item.pos[0]).toEqual(new Vec2(0, 0));
    item.locked = false;
    new SimpleObjectMove(0, new Vec2(1.5, 0), false).perform(restruct);
    expect(item.pos[0]).toEqual(new Vec2(1.5, 0));
  });
});

describe('Simple object z-order', () => {
  it('moves a selected block one step for the relative commands', () => {
    const ids = [0, 1, 2, 3];
    const selected = new Set([0, 1]);
    expect(
      reorderSimpleObjectIds(ids, selected, 'bring-forward'),
    ).toEqual([2, 0, 1, 3]);
    expect(reorderSimpleObjectIds(ids, selected, 'send-backward')).toEqual([
      0, 1, 2, 3,
    ]);
    expect(
      reorderSimpleObjectIds(ids, new Set([2, 3]), 'send-backward'),
    ).toEqual([0, 2, 3, 1]);
    expect(
      reorderSimpleObjectIds(ids, new Set([0, 2]), 'bring-to-front'),
    ).toEqual([1, 3, 0, 2]);
    expect(
      reorderSimpleObjectIds(ids, new Set([0, 2]), 'send-to-back'),
    ).toEqual([0, 2, 1, 3]);
  });

  it('redraws simple objects sorted by zIndex with id fallback', () => {
    const { struct, restruct } = createRestruct([
      rectangle(),
      rectangle(),
      rectangle(),
    ]);
    struct.simpleObjects.get(0)!.zIndex = 3;
    struct.simpleObjects.get(1)!.zIndex = 0;
    // id 2 keeps the id fallback (2).

    const drawOrder: number[] = [];
    struct.simpleObjects.forEach((_item, id) => {
      restruct.simpleObjects.get(id)!.show = () => {
        drawOrder.push(id);
      };
      restruct.markItem('simpleObjects', id, 1);
    });
    restruct.showSimpleObjects();
    expect(drawOrder).toEqual([1, 2, 0]);
  });

  it('reorders, stores dense zIndexes and restores them on undo', () => {
    const { struct, restruct } = createRestruct([
      rectangle(),
      rectangle(),
      rectangle(),
    ]);
    const command: SimpleObjectZOrderCommand = 'bring-to-front';
    const action = fromSimpleObjectReorder(restruct, [0], command);
    expect(action.operations).toHaveLength(3);

    const undoAction = action.perform(restruct);
    expect(struct.simpleObjects.get(0)?.zIndex).toBe(2);
    expect(struct.simpleObjects.get(1)?.zIndex).toBe(0);
    expect(struct.simpleObjects.get(2)?.zIndex).toBe(1);

    undoAction.perform(restruct);
    expect(struct.simpleObjects.get(0)?.zIndex).toBeUndefined();
    expect(struct.simpleObjects.get(1)?.zIndex).toBeUndefined();
    expect(struct.simpleObjects.get(2)?.zIndex).toBeUndefined();
  });

  it('returns an empty action when the order does not change', () => {
    const { restruct } = createRestruct([rectangle(), rectangle()]);
    expect(fromSimpleObjectReorder(restruct, [0], 'bring-to-front').operations)
      .toHaveLength(2);
    const objects = restruct.molecule.simpleObjects;
    objects.get(0)!.zIndex = 0;
    objects.get(1)!.zIndex = 1;
    // 1 is already on top: nothing to do.
    expect(fromSimpleObjectReorder(restruct, [1], 'bring-to-front').operations)
      .toHaveLength(0);
  });
});
