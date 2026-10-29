jest.mock(
  'ketcher-core',
  () => ({
    fromMultipleBondDeletion: jest.fn(() => ({ fragmentationAction: true })),
  }),
  { virtual: true },
);

import { fromMultipleBondDeletion } from 'ketcher-core';
import FragmentationTool from './fragmentation';
import type Editor from '../Editor';

const pointer = (clientX: number, clientY: number) =>
  new MouseEvent('pointermove', { clientX, clientY }) as PointerEvent;

describe('FragmentationTool', () => {
  const makeTool = () => {
    const bond = { id: 7 };
    const editor = {
      findItem: jest.fn(() => ({ map: 'bonds', id: bond.id })),
      selection: jest.fn(),
      hover: jest.fn(),
      render: {
        ctab: {
          molecule: {
            bonds: new Map([[bond.id, bond]]),
            getBondFragment: jest.fn(() => -1),
          },
        },
        options: {},
      },
      update: jest.fn(),
    };
    const tool = new FragmentationTool(editor as unknown as Editor);
    return { editor, tool, bond };
  };

  it('does nothing for a click without a drag', () => {
    const { editor, tool } = makeTool();
    tool.mousedown(pointer(10, 10));
    tool.mouseup();
    expect(editor.update).not.toHaveBeenCalled();
  });

  it('splits the structure at the starting bond after a deliberate drag', () => {
    const { editor, tool } = makeTool();
    tool.mousedown(pointer(10, 10));
    tool.mousemove(pointer(30, 10));
    tool.mouseup();
    expect(editor.update).toHaveBeenCalledTimes(1);
    expect(editor.update).toHaveBeenCalledWith({ fragmentationAction: true });
    expect(fromMultipleBondDeletion).toHaveBeenCalledWith(
      editor.render.ctab,
      [7],
      true,
    );
    expect(editor.selection).toHaveBeenLastCalledWith(null);
  });

  it('cancels a drag when the pointer leaves the canvas', () => {
    const { editor, tool } = makeTool();
    tool.mousedown(pointer(10, 10));
    tool.mousemove(pointer(30, 10));
    tool.mouseLeaveClientArea();
    tool.mouseup();
    expect(editor.update).not.toHaveBeenCalled();
  });

  it('uses the release position when move events are coalesced', () => {
    const { editor, tool } = makeTool();
    tool.mousedown(pointer(10, 10));
    tool.mouseup(pointer(30, 10));
    expect(editor.update).toHaveBeenCalledTimes(1);
  });

  it('does not cut when a drag returns to its starting position', () => {
    const { editor, tool } = makeTool();
    tool.mousedown(pointer(10, 10));
    tool.mousemove(pointer(30, 10));
    tool.mouseup(pointer(11, 10));
    expect(editor.update).not.toHaveBeenCalled();
  });
});
