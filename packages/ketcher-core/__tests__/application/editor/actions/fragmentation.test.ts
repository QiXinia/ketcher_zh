import {
  fromMultipleBondDeletion,
  fromOneBondDeletion,
} from 'application/editor/actions/erase';
import { Render, ReStruct } from 'application/render';
import type { RenderOptions } from 'application/render/render.types';
import { Atom, Bond, Fragment, Struct, Vec2 } from 'domain/entities';
import { KetSerializer } from 'domain/serializers';

describe('fragmentation preserves atoms', () => {
  it('splits ethane and restores its atoms and bond through undo/redo', () => {
    const struct = new Struct();
    const fragment = struct.frags.add(new Fragment());
    const begin = struct.atoms.add(
      new Atom({ label: 'C', fragment, pp: new Vec2(0, 0) }),
    );
    const end = struct.atoms.add(
      new Atom({ label: 'C', fragment, pp: new Vec2(1, 0) }),
    );
    const bond = new Bond({ begin, end, type: Bond.PATTERN.TYPE.SINGLE });
    const bid = struct.bonds.add(bond);
    struct.bondInitHalfBonds(bid, bond);
    struct.initNeighbors();
    const render = new Render(
      document as unknown as HTMLElement,
      { scale: 40, width: 100, height: 100 } as unknown as RenderOptions,
    );
    const restruct = new ReStruct(struct, render);
    const undo = fromOneBondDeletion(restruct, bid, true);
    expect(struct.atoms.size).toBe(2);
    expect(struct.bonds.size).toBe(0);
    expect(struct.atoms.get(begin)?.fragment).not.toBe(
      struct.atoms.get(end)?.fragment,
    );
    const serializer = new KetSerializer();
    const reopened = serializer.deserialize(serializer.serialize(struct));
    expect(reopened.atoms.size).toBe(2);
    expect(reopened.bonds.size).toBe(0);
    const redo = undo.perform(restruct);
    expect(struct.atoms.size).toBe(2);
    expect(struct.bonds.size).toBe(1);
    redo.perform(restruct);
    expect(struct.atoms.size).toBe(2);
    expect(struct.bonds.size).toBe(0);
  });

  it('deletes two crossed bonds as one reversible fragmentation action', () => {
    const struct = new Struct();
    const fragment = struct.frags.add(new Fragment());
    const atoms = [0, 1, 2].map((x) =>
      struct.atoms.add(new Atom({ label: 'C', fragment, pp: new Vec2(x, 0) })),
    );
    const bonds = atoms
      .slice(0, 2)
      .map(
        (begin, index) =>
          new Bond({
            begin,
            end: atoms[index + 1],
            type: Bond.PATTERN.TYPE.SINGLE,
          }),
      );
    const ids = bonds.map((bond) => struct.bonds.add(bond));
    ids.forEach((id, index) => struct.bondInitHalfBonds(id, bonds[index]));
    struct.initNeighbors();
    const render = new Render(
      document as unknown as HTMLElement,
      { scale: 40, width: 100, height: 100 } as unknown as RenderOptions,
    );
    const restruct = new ReStruct(struct, render);
    const undo = fromMultipleBondDeletion(restruct, ids, true);
    expect(struct.atoms.size).toBe(3);
    expect(struct.bonds.size).toBe(0);
    expect(
      new Set([...struct.atoms.values()].map((atom) => atom.fragment)).size,
    ).toBe(3);
    undo.perform(restruct);
    expect(struct.atoms.size).toBe(3);
    expect(struct.bonds.size).toBe(2);
  });
});
