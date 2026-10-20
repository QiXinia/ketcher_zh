import {
  Atom,
  SimpleObject,
  SimpleObjectMode,
  Struct,
  Vec2,
} from 'ketcher-core';

import { isGraphicsOnlyStruct } from './hotkeys';

describe('graphics-only clipboard selections', () => {
  it('treats empty and simple-object-only structs as graphics-only', () => {
    const emptyStruct = new Struct();
    expect(isGraphicsOnlyStruct(emptyStruct)).toBe(true);

    const graphicsStruct = new Struct();
    graphicsStruct.simpleObjects.add(
      new SimpleObject({
        mode: SimpleObjectMode.line,
        pos: [new Vec2(0, 0), new Vec2(4, 4)],
      }),
    );
    expect(isGraphicsOnlyStruct(graphicsStruct)).toBe(true);
  });

  it('keeps chemical and reaction selections out of the fallback', () => {
    const chemicalStruct = new Struct();
    chemicalStruct.atoms.add(
      new Atom({ label: 'C', pp: new Vec2(0, 0) }),
    );
    expect(isGraphicsOnlyStruct(chemicalStruct)).toBe(false);
  });
});
