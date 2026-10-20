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

import { fromPaste } from 'application/editor/actions/paste';
import {
  SimpleObjectAdd,
  SimpleObjectDelete,
} from 'application/editor/operations/simpleObject';
import { Render } from 'application/render';
import ReSimpleObject from 'application/render/restruct/resimpleObject';
import type { RenderOptions } from 'application/render/render.types';
import { ReStruct } from 'application/render/restruct';
import { buildBioShapePath } from 'domain/entities/bioShapes';
import {
  BIO_SHAPE_CATALOG,
  SimpleObject,
  SimpleObjectBioShape,
  SimpleObjectBracketUsage,
  SimpleObjectFlipType,
  SimpleObjectMode,
  SimpleObjectRepeatPattern,
  Struct,
  Vec2,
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

describe('bio shapes', () => {
  it('exposes at least nine unique catalog entries', () => {
    expect(BIO_SHAPE_CATALOG.length).toBeGreaterThanOrEqual(9);
    const ids = new Set(BIO_SHAPE_CATALOG.map((entry) => entry.id));
    expect(ids.size).toBe(BIO_SHAPE_CATALOG.length);
    expect(Array.from(ids)).toEqual(
      expect.arrayContaining([
        SimpleObjectBioShape.dnaHelix,
        SimpleObjectBioShape.rnaHelix,
        SimpleObjectBioShape.basePair,
        SimpleObjectBioShape.trna,
        SimpleObjectBioShape.plasmid,
        SimpleObjectBioShape.protein,
        SimpleObjectBioShape.membrane,
        SimpleObjectBioShape.cell,
        SimpleObjectBioShape.virus,
      ]),
    );
    BIO_SHAPE_CATALOG.forEach((entry) => {
      expect(entry.widthRatio).toBeGreaterThan(0);
      expect(entry.label.length).toBeGreaterThan(0);
    });
  });

  it('builds a multi-subpath SVG path for every catalog glyph', () => {
    BIO_SHAPE_CATALOG.forEach((entry) => {
      const path = buildBioShapePath(entry.id, 0, 0, 10, 7);
      expect(path.length).toBeGreaterThan(20);
      expect((path.match(/M/g) ?? []).length).toBeGreaterThanOrEqual(2);
      expect(path).not.toContain('NaN');
      expect(path).not.toContain('undefined');
    });
  });

  it('round-trips a bio-shape object through KET', () => {
    const source = JSON.stringify({
      ket_version: '1.0.0',
      root: {
        nodes: [
          {
            type: 'simpleObject',
            data: {
              mode: 'bio-shape',
              bioShape: 'trna',
              pos: [{ x: 0, y: 0 }, { x: 10, y: 7 }],
            },
          },
        ],
      },
    });

    const struct = ket.deserializeMicromolecules(source);
    const item = struct.simpleObjects.get(0);
    expect(item?.mode).toBe(SimpleObjectMode.bioShape);
    expect(item?.bioShape).toBe(SimpleObjectBioShape.trna);

    const serialized = JSON.parse(ket.serializeMicromolecules(struct));
    expect(serialized.root.nodes[0].data).toMatchObject({
      mode: 'bio-shape',
      bioShape: 'trna',
    });
  });

  it('defaults a bio-shape without a glyph to the DNA helix', () => {
    const source = JSON.stringify({
      ket_version: '1.0.0',
      root: {
        nodes: [
          {
            type: 'simpleObject',
            data: {
              mode: 'bio-shape',
              pos: [{ x: 0, y: 0 }, { x: 10, y: 7 }],
            },
          },
        ],
      },
    });

    const struct = ket.deserializeMicromolecules(source);
    expect(struct.simpleObjects.get(0)?.bioShape).toBe(
      SimpleObjectBioShape.dnaHelix,
    );
  });

  it('round-trips a circle object through KET', () => {
    const source = JSON.stringify({
      ket_version: '1.0.0',
      root: {
        nodes: [
          {
            type: 'simpleObject',
            data: {
              mode: 'circle',
              pos: [{ x: 0, y: 0 }, { x: 5, y: 5 }],
            },
          },
        ],
      },
    });

    const struct = ket.deserializeMicromolecules(source);
    expect(struct.simpleObjects.get(0)?.mode).toBe(SimpleObjectMode.circle);
    const serialized = JSON.parse(ket.serializeMicromolecules(struct));
    expect(serialized.root.nodes[0].data.mode).toBe('circle');
  });

  it('keeps paint and bracket attributes when pasting a simple object', () => {
    const sourceStruct = new Struct();
    sourceStruct.simpleObjects.add(
      new SimpleObject({
        mode: SimpleObjectMode.bracket,
        pos: [new Vec2(2, 3), new Vec2(6, 9)],
        lineWidth: 2.5,
        doubleLineSpacing: 0.5,
        bracketUsage: SimpleObjectBracketUsage.repeatingUnit,
        repeatPattern: SimpleObjectRepeatPattern.headToTail,
        flipType: SimpleObjectFlipType.flip,
        annotations: [{ keyword: 'test', content: 'annotation' }],
      }),
    );
    sourceStruct.simpleObjects.add(
      new SimpleObject({
        mode: SimpleObjectMode.bioShape,
        bioShape: SimpleObjectBioShape.plasmid,
        pos: [new Vec2(12, 3), new Vec2(20, 9)],
      }),
    );

    const targetStruct = new Struct();
    const render = new Render(
      document as unknown as HTMLElement,
      createRenderOptions(),
    );
    const restruct = new ReStruct(targetStruct, render);

    fromPaste(restruct, sourceStruct, new Vec2(10, 10));

    const pasted = targetStruct.simpleObjects.get(0);
    expect(pasted).toBeDefined();
    expect(pasted?.mode).toBe(SimpleObjectMode.bracket);
    expect(pasted?.lineWidth).toBe(2.5);
    expect(pasted?.doubleLineSpacing).toBe(0.5);
    expect(pasted?.bracketUsage).toBe(
      SimpleObjectBracketUsage.repeatingUnit,
    );
    expect(pasted?.repeatPattern).toBe(SimpleObjectRepeatPattern.headToTail);
    expect(pasted?.flipType).toBe(SimpleObjectFlipType.flip);
    expect(pasted?.annotations).toEqual([
      { keyword: 'test', content: 'annotation' },
    ]);

    const pastedBioShape = targetStruct.simpleObjects.get(1);
    expect(pastedBioShape?.mode).toBe(SimpleObjectMode.bioShape);
    expect(pastedBioShape?.bioShape).toBe(SimpleObjectBioShape.plasmid);
    expect(pastedBioShape?.pos[0]).toEqual(new Vec2(18, 7));
  });

  it('restores every attribute when an added object is deleted and undone', () => {
    const struct = new Struct();
    const render = new Render(
      document as unknown as HTMLElement,
      createRenderOptions(),
    );
    const restruct = new ReStruct(struct, render);

    new SimpleObjectAdd(
      [new Vec2(1, 2), new Vec2(5, 8)],
      SimpleObjectMode.bioShape,
      false,
      undefined,
      undefined,
      undefined,
      undefined,
      false,
      false,
      undefined,
      true,
      undefined,
      '#112233',
      1.5,
      0.75,
      SimpleObjectBracketUsage.source,
      SimpleObjectRepeatPattern.either,
      SimpleObjectFlipType.noFlip,
      SimpleObjectBioShape.virus,
      [{ keyword: 'kind', content: 'virus' }],
    ).perform(restruct);

    const deleteOperation = new SimpleObjectDelete(0);
    const restoreOperation = deleteOperation.perform(restruct);
    expect(struct.simpleObjects.get(0)).toBeUndefined();

    restoreOperation.perform(restruct);
    expect(struct.simpleObjects.get(0)).toMatchObject({
      mode: SimpleObjectMode.bioShape,
      bioShape: SimpleObjectBioShape.virus,
      lineWidth: 1.5,
      doubleLineSpacing: 0.75,
      color: '#112233',
      faded: true,
      bracketUsage: SimpleObjectBracketUsage.source,
      repeatPattern: SimpleObjectRepeatPattern.either,
      flipType: SimpleObjectFlipType.noFlip,
      annotations: [{ keyword: 'kind', content: 'virus' }],
    });
  });

  it('renders circle and bio-shape objects without throwing', () => {
    const render = new Render(
      document as unknown as HTMLElement,
      createRenderOptions(),
    );
    const restruct = new ReStruct(new Struct(), render);

    const circleItem = new SimpleObject({
      mode: SimpleObjectMode.circle,
      pos: [new Vec2(0, 0), new Vec2(4, 4)],
    });
    const circle = new ReSimpleObject(circleItem);
    expect(() => circle.show(restruct, render.options)).not.toThrow();
    expect(circle.getReferencePoints()).toHaveLength(8);
    expect(() => circle.hoverPath(render)).not.toThrow();
    expect(circleItem.center()).toEqual(new Vec2(2, 2));

    const bioShapeItem = new SimpleObject({
      mode: SimpleObjectMode.bioShape,
      bioShape: SimpleObjectBioShape.trna,
      pos: [new Vec2(0, 0), new Vec2(10, 7)],
    });
    const bioShape = new ReSimpleObject(bioShapeItem);
    expect(() => bioShape.show(restruct, render.options)).not.toThrow();
    expect(bioShape.getReferencePoints()).toHaveLength(8);
    const hoverPaths = bioShape.hoverPath(render);
    expect(hoverPaths.length).toBeGreaterThan(0);
    expect(bioShape.calcDistance(new Vec2(5, 3.5), 1).minDist).toBeLessThan(4);
    expect(bioShapeItem.center()).toEqual(new Vec2(5, 3.5));
  });

  it('renders every catalog glyph through the legacy two-point renderer', () => {
    const render = new Render(
      document as unknown as HTMLElement,
      createRenderOptions(),
    );
    const restruct = new ReStruct(new Struct(), render);

    BIO_SHAPE_CATALOG.forEach((entry) => {
      const item = new SimpleObject({
        mode: SimpleObjectMode.bioShape,
        bioShape: entry.id,
        pos: [new Vec2(0, 0), new Vec2(10, 7)],
      });
      const reSimpleObject = new ReSimpleObject(item);
      expect(() => reSimpleObject.show(restruct, render.options)).not.toThrow();
      expect(reSimpleObject.getReferencePoints()).toHaveLength(8);
      expect(reSimpleObject.getReferencePointsOnObject().length).toBe(8);
    });
  });
});
