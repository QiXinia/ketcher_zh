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
import { buildDiagramPath } from 'domain/entities/diagramShapes';
import {
  DIAGRAM_CATALOG,
  SimpleObject,
  SimpleObjectDiagramKind,
  SimpleObjectMode,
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

describe('professional diagrams', () => {
  it('exposes all six ChemDraw professional diagram entries with Chinese labels', () => {
    expect(DIAGRAM_CATALOG).toHaveLength(6);
    const ids = new Set(DIAGRAM_CATALOG.map((entry) => entry.id));
    expect(ids.size).toBe(6);
    expect(Array.from(ids)).toEqual(
      expect.arrayContaining([
        SimpleObjectDiagramKind.table,
        SimpleObjectDiagramKind.tlcPlate,
        SimpleObjectDiagramKind.gelPlate,
        SimpleObjectDiagramKind.chromatogram,
        SimpleObjectDiagramKind.orbital,
        SimpleObjectDiagramKind.fragmentation,
      ]),
    );
    DIAGRAM_CATALOG.forEach((entry) => {
      expect(entry.widthRatio).toBeGreaterThanOrEqual(0.65);
      expect(entry.widthRatio).toBeLessThanOrEqual(0.8);
      expect(entry.label).toMatch(/[\u4e00-\u9fa5]/);
    });
  });

  it('builds a multi-subpath SVG path for every diagram kind', () => {
    DIAGRAM_CATALOG.forEach((entry) => {
      const path = buildDiagramPath(entry.id, 0, 0, 10, 7);
      expect(path.length).toBeGreaterThan(20);
      expect((path.match(/M/g) ?? []).length).toBeGreaterThanOrEqual(2);
      expect(path).not.toContain('NaN');
      expect(path).not.toContain('undefined');
    });
    expect(buildDiagramPath(SimpleObjectDiagramKind.table, 0, 0, 0, 7)).toBe('');
  });

  it('round-trips every diagram kind through KET', () => {
    DIAGRAM_CATALOG.forEach(({ id }) => {
      const source = JSON.stringify({
        ket_version: '1.0.0',
        root: {
          nodes: [
            {
              type: 'simpleObject',
              data: {
                mode: 'diagram',
                diagramKind: id,
                pos: [{ x: 0, y: 0 }, { x: 10, y: 7 }],
              },
            },
          ],
        },
      });

      const struct = ket.deserializeMicromolecules(source);
      const item = struct.simpleObjects.get(0);
      expect(item?.mode).toBe(SimpleObjectMode.diagram);
      expect(item?.diagramKind).toBe(id);

      const serialized = JSON.parse(ket.serializeMicromolecules(struct));
      expect(serialized.root.nodes[0].data).toMatchObject({
        mode: 'diagram',
        diagramKind: id,
      });
    });
  });

  it('does not persist diagramKind for other simple object modes', () => {
    const struct = new Struct();
    struct.simpleObjects.add(
      new SimpleObject({
        mode: SimpleObjectMode.rectangle,
        diagramKind: SimpleObjectDiagramKind.gelPlate,
        pos: [new Vec2(0, 0), new Vec2(4, 4)],
      }),
    );

    const serialized = JSON.parse(ket.serializeMicromolecules(struct));
    expect(serialized.root.nodes[0].data).not.toHaveProperty('diagramKind');
  });

  it('preserves diagramKind when pasting a simple object', () => {
    const sourceStruct = new Struct();
    sourceStruct.simpleObjects.add(
      new SimpleObject({
        mode: SimpleObjectMode.diagram,
        diagramKind: SimpleObjectDiagramKind.gelPlate,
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
    expect(pasted?.mode).toBe(SimpleObjectMode.diagram);
    expect(pasted?.diagramKind).toBe(SimpleObjectDiagramKind.gelPlate);
    expect(pasted?.pos[0]).toEqual(new Vec2(6, 7));
  });

  it('restores diagramKind when an added diagram is deleted and undone', () => {
    const struct = new Struct();
    const render = new Render(
      document as unknown as HTMLElement,
      createRenderOptions(),
    );
    const restruct = new ReStruct(struct, render);

    new SimpleObjectAdd(
      [new Vec2(1, 2), new Vec2(8, 7)],
      SimpleObjectMode.diagram,
      false,
      undefined,
      undefined,
      undefined,
      undefined,
      false,
      false,
      undefined,
      false,
      undefined,
      undefined,
      1,
      1,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      SimpleObjectDiagramKind.tlcPlate,
    ).perform(restruct);

    const deleteOperation = new SimpleObjectDelete(0);
    const restoreOperation = deleteOperation.perform(restruct);
    expect(struct.simpleObjects.get(0)).toBeUndefined();

    restoreOperation.perform(restruct);
    expect(struct.simpleObjects.get(0)).toMatchObject({
      mode: SimpleObjectMode.diagram,
      diagramKind: SimpleObjectDiagramKind.tlcPlate,
    });
  });

  it('ignores a stale delete after the document has been replaced', () => {
    const render = new Render(
      document as unknown as HTMLElement,
      createRenderOptions(),
    );
    const restruct = new ReStruct(new Struct(), render);

    expect(() => new SimpleObjectDelete(42).perform(restruct)).not.toThrow();
  });

  it('renders every diagram through the legacy two-point renderer', () => {
    const render = new Render(
      document as unknown as HTMLElement,
      createRenderOptions(),
    );
    const restruct = new ReStruct(new Struct(), render);

    DIAGRAM_CATALOG.forEach((entry) => {
      const item = new SimpleObject({
        mode: SimpleObjectMode.diagram,
        diagramKind: entry.id,
        pos: [new Vec2(0, 0), new Vec2(10, 7)],
      });
      const reSimpleObject = new ReSimpleObject(item);
      expect(() => reSimpleObject.show(restruct, render.options)).not.toThrow();
      const hoverPaths = reSimpleObject.hoverPath(render);
      expect(hoverPaths.length).toBeGreaterThan(0);
      expect(reSimpleObject.getReferencePoints()).toHaveLength(8);
      expect(reSimpleObject.getReferencePointsOnObject()).toHaveLength(8);
      expect(reSimpleObject.calcDistance(new Vec2(5, 3.5), 1).minDist).toBeLessThan(4);
      expect(item.center()).toEqual(new Vec2(5, 3.5));
    });
  });
});
