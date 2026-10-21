import { Render, ReStruct } from 'application/render';
import type { RenderOptions } from 'application/render/render.types';
import ReSimpleObject from 'application/render/restruct/resimpleObject';
import { fromFrameAddition } from 'application/editor/actions/simpleobject';
import { fromPaste } from 'application/editor/actions/paste';
import {
  FRAME_CATALOG,
  FRAME_CORNER_RADIUS,
  SimpleObject,
  SimpleObjectBracketType,
  SimpleObjectFrameKind,
  SimpleObjectMode,
  SimpleObjectSettings,
  Struct,
  Vec2,
  getSimpleObjectFrameSpec,
} from 'domain/entities';
import { KetSerializer } from 'domain/serializers';

const ket = new KetSerializer();

const createRenderOptions = () =>
  ({
    scale: 40,
    width: 100,
    height: 100,
    microModeScale: 20,
  }) as unknown as RenderOptions;

function createRestruct() {
  const struct = new Struct();
  const render = new Render(
    document as unknown as HTMLElement,
    createRenderOptions(),
  );
  const restruct = new ReStruct(struct, render);
  return { struct, render, restruct };
}

describe('Frame catalog', () => {
  it('exposes seven unique presets with Chinese labels', () => {
    expect(FRAME_CATALOG).toHaveLength(7);
    expect(new Set(FRAME_CATALOG.map((entry) => entry.id)).size).toBe(7);
    expect(FRAME_CATALOG.map((entry) => entry.label)).toEqual([
      '方括号',
      '圆括号',
      '花括号',
      '矩形',
      '圆角矩形',
      '阴影矩形',
      '圆角阴影矩形',
    ]);
    FRAME_CATALOG.forEach((entry) => {
      expect(entry.widthRatio).toBeGreaterThan(0);
    });
  });

  it('maps bracket presets to bracket mode/type and rectangles to radius/shadow', () => {
    expect(getSimpleObjectFrameSpec(SimpleObjectFrameKind.bracket)).toEqual({
      mode: SimpleObjectMode.bracket,
      bracketType: SimpleObjectBracketType.bracket,
    });
    expect(
      getSimpleObjectFrameSpec(SimpleObjectFrameKind.parenthesis).bracketType,
    ).toBe(SimpleObjectBracketType.parenthesis);
    expect(
      getSimpleObjectFrameSpec(SimpleObjectFrameKind.brace).bracketType,
    ).toBe(SimpleObjectBracketType.brace);
    expect(getSimpleObjectFrameSpec(SimpleObjectFrameKind.rectangle)).toEqual({
      mode: SimpleObjectMode.rectangle,
    });
    expect(
      getSimpleObjectFrameSpec(SimpleObjectFrameKind.roundedRectangle),
    ).toEqual({
      mode: SimpleObjectMode.rectangle,
      cornerRadius: FRAME_CORNER_RADIUS,
    });
    expect(
      getSimpleObjectFrameSpec(SimpleObjectFrameKind.rectangleShadow).shadow,
    ).toBe(true);
    expect(
      getSimpleObjectFrameSpec(SimpleObjectFrameKind.roundedRectangleShadow),
    ).toEqual({
      mode: SimpleObjectMode.rectangle,
      cornerRadius: FRAME_CORNER_RADIUS,
      shadow: true,
    });
  });

  it('creates frames through the add operation with the preset attributes', () => {
    const { struct, restruct } = createRestruct();
    const pos = [new Vec2(0, 0), new Vec2(10, 7)];

    fromFrameAddition(pos, SimpleObjectFrameKind.roundedRectangleShadow).perform(
      restruct,
    );
    fromFrameAddition(pos, SimpleObjectFrameKind.brace).perform(restruct);

    expect(struct.simpleObjects.get(0)).toMatchObject({
      mode: SimpleObjectMode.rectangle,
      cornerRadius: FRAME_CORNER_RADIUS,
      shadow: true,
    });
    expect(struct.simpleObjects.get(1)).toMatchObject({
      mode: SimpleObjectMode.bracket,
      bracketType: SimpleObjectBracketType.brace,
    });
  });
});

describe('Frame rendering', () => {
  it('renders rounded corners and a shadow path beneath the main outline', () => {
    const { render, restruct } = createRestruct();
    const item = new SimpleObject({
      mode: SimpleObjectMode.rectangle,
      pos: [new Vec2(0, 0), new Vec2(10, 6)],
      cornerRadius: 1.2,
      shadow: true,
    });
    const reItem = new ReSimpleObject(item);
    reItem.show(restruct, render.options);

    const paths = reItem.visel.paths as any[];
    expect(paths).toHaveLength(2);
    // Shadow first (below), main outline second with rounded corners.
    expect(paths[0].attr('stroke')).toBe('#8f8f8f');
    expect(paths[1].attrs.path.join(' ')).toContain('Q');
    expect(reItem.getReferencePoints()).toHaveLength(8);
  });

  it('keeps a plain rectangle on the sharp-cornered rect path', () => {
    const { render, restruct } = createRestruct();
    const item = new SimpleObject({
      mode: SimpleObjectMode.rectangle,
      pos: [new Vec2(0, 0), new Vec2(10, 6)],
    });
    const reItem = new ReSimpleObject(item);
    reItem.show(restruct, render.options);
    const paths = reItem.visel.paths as any[];
    expect(paths).toHaveLength(1);
    expect(paths[0].type).toBe('rect');
  });
});

describe('Frame KET persistence', () => {
  it('round-trips every new simple-object field', () => {
    const source = JSON.stringify({
      ket_version: '1.0.0',
      root: {
        nodes: [
          {
            type: 'simpleObject',
            data: {
              mode: 'rectangle',
              pos: [{ x: 0, y: 0 }, { x: 10, y: 6 }],
              groupId: 'cw-group-1',
              locked: true,
              zIndex: 3,
              cornerRadius: 1.2,
              shadow: true,
            },
          },
        ],
      },
    });

    const struct = ket.deserializeMicromolecules(source);
    const item = struct.simpleObjects.get(0);
    expect(item).toMatchObject({
      groupId: 'cw-group-1',
      locked: true,
      zIndex: 3,
      cornerRadius: 1.2,
      shadow: true,
    });
    expect(item?.clone()).toMatchObject({
      groupId: 'cw-group-1',
      locked: true,
      zIndex: 3,
      cornerRadius: 1.2,
      shadow: true,
    });

    const serialized = JSON.parse(ket.serializeMicromolecules(struct));
    expect(serialized.root.nodes[0].data).toMatchObject({
      mode: 'rectangle',
      groupId: 'cw-group-1',
      locked: true,
      zIndex: 3,
      cornerRadius: 1.2,
      shadow: true,
    });
  });

  it('omits default values from KET', () => {
    const struct = new Struct();
    struct.simpleObjects.add(
      new SimpleObject({
        mode: SimpleObjectMode.rectangle,
        pos: [new Vec2(0, 0), new Vec2(10, 6)],
      }),
    );
    const serialized = JSON.parse(ket.serializeMicromolecules(struct));
    const data = serialized.root.nodes[0].data;
    expect(data.groupId).toBeUndefined();
    expect(data.locked).toBeUndefined();
    expect(data.zIndex).toBeUndefined();
    expect(data.cornerRadius).toBeUndefined();
    expect(data.shadow).toBeUndefined();
  });

  it('keeps frame fields through paste and delete/undo', () => {
    const { struct, restruct } = createRestruct();
    const action = fromFrameAddition(
      [new Vec2(0, 0), new Vec2(10, 7)],
      SimpleObjectFrameKind.roundedRectangle,
    );
    const undoAction = action.perform(restruct);
    expect(struct.simpleObjects.get(0)).toMatchObject({
      cornerRadius: FRAME_CORNER_RADIUS,
      shadow: false,
    });

    // Undo (delete) restores the same fields on redo (add).
    const redoAction = undoAction.perform(restruct);
    expect(struct.simpleObjects.get(0)).toBeUndefined();
    redoAction.perform(restruct);
    expect(struct.simpleObjects.get(0)).toMatchObject({
      mode: SimpleObjectMode.rectangle,
      cornerRadius: FRAME_CORNER_RADIUS,
    });
  });

  it('keeps every new field when a simple object is pasted', () => {
    const source = new Struct();
    source.simpleObjects.add(
      new SimpleObject({
        mode: SimpleObjectMode.rectangle,
        pos: [new Vec2(0, 0), new Vec2(10, 6)],
        cornerRadius: 1.5,
        shadow: true,
        groupId: 'cw-group-paste',
        locked: true,
        zIndex: 4,
      }),
    );
    const { struct, restruct } = createRestruct();
    fromPaste(restruct, source, new Vec2(10, 10));
    expect(struct.simpleObjects.get(0)).toMatchObject({
      cornerRadius: 1.5,
      shadow: true,
      groupId: 'cw-group-paste',
      locked: true,
      zIndex: 4,
    });
  });
});

describe('SimpleObjectSettings type exports', () => {
  it('accepts the documented optional fields', () => {
    const settings: SimpleObjectSettings = {
      style: undefined,
      color: '#112233',
      lineWidth: 2,
      doubleLineSpacing: 1.5,
      doubled: true,
      closed: true,
      fill: undefined,
      faded: true,
      startArrow: undefined,
      endArrow: undefined,
      bracketType: undefined,
      bracketUsage: undefined,
      repeatPattern: undefined,
      flipType: undefined,
      cornerRadius: 4,
      shadow: true,
    };
    expect(settings.cornerRadius).toBe(4);
  });
});
