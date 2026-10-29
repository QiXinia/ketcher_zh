import { KetSerializer } from '../ketSerializer';

describe('object annotations in KET', () => {
  it('accepts the ChemDraw electron-pushing symbol in the KET schema', () => {
    const serializer = new KetSerializer();
    const source = {
      ket_version: '2.0.0',
      root: {
        nodes: [{
          type: 'simpleObject',
          data: {
            mode: 'symbol',
            symbol: 'electron-pushing',
            pos: [{ x: 0, y: 0 }, { x: 4, y: 4 }],
          },
        }],
      },
    };

    const struct = serializer.deserializeMicromolecules(JSON.stringify(source));
    expect(struct.simpleObjects.get(0)?.symbol).toBe('electron-pushing');
    const roundTrip = JSON.parse(serializer.serializeMicromolecules(struct));
    expect(roundTrip.root.nodes[0]!.data!.symbol).toBe('electron-pushing');
  });

  it('round-trips ChemDraw Chemical Symbols as native simple objects', () => {
    const serializer = new KetSerializer();
    const source = {
      ket_version: '2.0.0',
      root: {
        nodes: [
          {
            type: 'simpleObject',
            data: {
              mode: 'symbol',
              symbol: 'attachment-wavy',
              pos: [{ x: 0, y: 0 }, { x: 4, y: 4 }],
            },
          },
        ],
      },
    };

    const struct = serializer.deserializeMicromolecules(JSON.stringify(source));
    expect(struct.simpleObjects.get(0)?.mode).toBe('symbol');
    expect(struct.simpleObjects.get(0)?.symbol).toBe('attachment-wavy');

    const roundTrip = JSON.parse(serializer.serializeMicromolecules(struct));
    expect(roundTrip.root.nodes[0]!.data!.mode).toBe('symbol');
    expect(roundTrip.root.nodes[0]!.data!.symbol).toBe('attachment-wavy');
  });

  it('round-trips editable diagram options', () => {
    const serializer = new KetSerializer();
    const diagramOptions = {
      baseline: 52,
      solventFront: 18,
      peakCount: 3,
      laneCount: 4,
      bandCount: 7,
      showAxes: false,
    };
    const source = {
      ket_version: '2.0.0',
      root: {
        nodes: [{
          type: 'simpleObject',
          data: {
            mode: 'diagram',
            diagramKind: 'chromatogram',
            diagramOptions,
            pos: [{ x: 0, y: 0 }, { x: 4, y: 3 }],
          },
        }],
      },
    };

    const struct = serializer.deserializeMicromolecules(JSON.stringify(source));
    expect(struct.simpleObjects.get(0)?.diagramOptions).toEqual(diagramOptions);

    const roundTrip = JSON.parse(serializer.serializeMicromolecules(struct));
    expect(roundTrip.root.nodes[0]!.data!.diagramOptions).toEqual(diagramOptions);
  });

  it('round-trips editable table dimensions and cell text', () => {
    const serializer = new KetSerializer();
    const diagramOptions = { tableRows: 2, tableColumns: 3, tableCells: ['A', 'B', 'C', '1', '2', '3'] };
    const source = { ket_version: '2.0.0', root: { nodes: [{ type: 'simpleObject', data: { mode: 'diagram', diagramKind: 'table', diagramOptions, pos: [{ x: 0, y: 0 }, { x: 10, y: 8 }] } }] } };
    const struct = serializer.deserializeMicromolecules(JSON.stringify(source));
    expect(struct.simpleObjects.get(0)?.diagramOptions).toEqual(diagramOptions);
    const roundTrip = JSON.parse(serializer.serializeMicromolecules(struct));
    expect(roundTrip.root.nodes[0]!.data!.diagramOptions).toEqual(diagramOptions);
  });

  it('round-trips merged table cells and custom metrics', () => {
    const serializer = new KetSerializer();
    const diagramOptions = {
      tableRows: 3,
      tableColumns: 3,
      tableCells: ['Header', '', '', 'A', 'B', 'C', '1', '2', '3'],
      tableMerges: [{ row: 0, column: 0, colSpan: 3 }],
      tableColumnWidths: [2, 1, 1],
      tableRowHeights: [1.5, 1, 2],
      tableHeaderRows: 1,
      tableBorderStyle: 'double',
    } as const;
    const source = { ket_version: '2.0.0', root: { nodes: [{ type: 'simpleObject', data: { mode: 'diagram', diagramKind: 'table', diagramOptions, pos: [{ x: 0, y: 0 }, { x: 10, y: 8 }] } }] } };
    const struct = serializer.deserializeMicromolecules(JSON.stringify(source));
    expect(struct.simpleObjects.get(0)?.diagramOptions).toEqual(diagramOptions);
    const roundTrip = JSON.parse(serializer.serializeMicromolecules(struct));
    expect(roundTrip.root.nodes[0]!.data!.diagramOptions).toEqual(diagramOptions);
  });

  it('round-trips ChemDraw TLC and gel display properties', () => {
    const serializer = new KetSerializer();
    const diagramOptions = {
      showAxes: true,
      showBorders: false,
      showSideTicks: true,
      originFraction: 0.2,
      solventFrontFraction: 0.75,
      showLaneLabels: true,
      transparent: true,
      spotStyle: 'hollow',
      bandStyle: 'dashed',
    } as const;
    const source = {
      ket_version: '2.0.0',
      root: { nodes: [{ type: 'simpleObject', data: {
        mode: 'diagram', diagramKind: 'tlc-plate', diagramOptions,
        pos: [{ x: 0, y: 0 }, { x: 4, y: 3 }],
      } }] },
    };
    const struct = serializer.deserializeMicromolecules(JSON.stringify(source));
    expect(struct.simpleObjects.get(0)?.diagramOptions).toEqual(diagramOptions);
    const roundTrip = JSON.parse(serializer.serializeMicromolecules(struct));
    expect(roundTrip.root.nodes[0]!.data!.diagramOptions).toEqual(diagramOptions);
  });

  it('round-trips editable chromatography data arrays', () => {
    const serializer = new KetSerializer();
    const diagramOptions = {
      spots: [{ x: 24, y: 38, radius: 2.5, rf: 0.42 }],
      lanes: [{ x: 20, label: 'sample' }, { x: 70, label: 'control' }],
      bands: [{ lane: 1, y: 31, width: 6, height: 2.5, label: 'band-1' }],
    };
    const source = {
      ket_version: '2.0.0',
      root: { nodes: [{ type: 'simpleObject', data: {
        mode: 'diagram', diagramKind: 'gel-plate', diagramOptions,
        pos: [{ x: 0, y: 0 }, { x: 4, y: 3 }],
      } }] },
    };
    const struct = serializer.deserializeMicromolecules(JSON.stringify(source));
    expect(struct.simpleObjects.get(0)?.diagramOptions).toEqual(diagramOptions);
    const roundTrip = JSON.parse(serializer.serializeMicromolecules(struct));
    expect(roundTrip.root.nodes[0]!.data!.diagramOptions).toEqual(diagramOptions);
  });

  it('round-trips TLC lane ownership and per-spot Rf metadata', () => {
    const serializer = new KetSerializer();
    const diagramOptions = {
      tlcLanes: [
        { x: 22, label: 'sample-A', spots: [{ y: 35, rf: 0.5 }, { x: 1.5, y: 42, rf: 0.72 }] },
        { x: 74, label: 'control', spots: [{ y: 28, rf: 0.35 }] },
      ],
      originFraction: 0.2, solventFrontFraction: 0.75,
    };
    const source = { ket_version: '2.0.0', root: { nodes: [{ type: 'simpleObject', data: {
      mode: 'diagram', diagramKind: 'tlc-plate', diagramOptions,
      pos: [{ x: 0, y: 0 }, { x: 4, y: 3 }],
    } }] } };
    const struct = serializer.deserializeMicromolecules(JSON.stringify(source));
    expect(struct.simpleObjects.get(0)?.diagramOptions).toEqual(diagramOptions);
    const roundTrip = JSON.parse(serializer.serializeMicromolecules(struct));
    expect(roundTrip.root.nodes[0]!.data!.diagramOptions).toEqual(diagramOptions);
  });

  it('round-trips chromatogram ranges, units and source metadata', () => {
    const serializer = new KetSerializer();
    const diagramOptions = {
      samples: [{ x: 0, y: 0 }, { x: 1, y: 7.5 }, { x: 2, y: 4 }],
      peaks: [{ x: 20, height: 48, width: 3, label: 'A' }],
      xRange: { min: 0.5, max: 12.25 },
      yRange: { min: 0, max: 1000 },
      xUnit: 'min', yUnit: 'mAU', xScale: 'time', yScale: 'linear', dataSource: 'run-01.csv',
    };
    const source = { ket_version: '2.0.0', root: { nodes: [{ type: 'simpleObject', data: {
      mode: 'diagram', diagramKind: 'chromatogram', diagramOptions,
      pos: [{ x: 0, y: 0 }, { x: 4, y: 3 }],
    } }] } };
    const struct = serializer.deserializeMicromolecules(JSON.stringify(source));
    expect(struct.simpleObjects.get(0)?.diagramOptions).toEqual(diagramOptions);
    const roundTrip = JSON.parse(serializer.serializeMicromolecules(struct));
    expect(roundTrip.root.nodes[0]!.data!.diagramOptions).toEqual(diagramOptions);
  });

  it('round-trips molecule and drawing object annotations', () => {
    const serializer = new KetSerializer();
    const source = {
      ket_version: '2.0.0',
      root: {
        nodes: [
          { $ref: 'mol0' },
          {
            type: 'simpleObject',
            data: {
              mode: 'line',
              pos: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
              annotations: [{ keyword: 'Source', content: 'curve' }],
            },
          },
        ],
      },
      mol0: {
        type: 'molecule',
        atoms: [
          { label: 'C', location: [0, 0], annotations: [{ keyword: 'Name', content: 'carbon' }] },
          { label: 'O', location: [1, 0] },
        ],
        bonds: [
          { atoms: [0, 1], type: 1, annotations: [{ keyword: 'Comment', content: 'single bond' }] },
        ],
      },
    };

    const struct = serializer.deserializeMicromolecules(JSON.stringify(source));
    expect(struct.atoms.get(0)?.annotations).toEqual([{ keyword: 'Name', content: 'carbon' }]);
    expect(struct.bonds.get(0)?.annotations).toEqual([{ keyword: 'Comment', content: 'single bond' }]);
    expect(struct.simpleObjects.get(0)?.annotations).toEqual([{ keyword: 'Source', content: 'curve' }]);

    const roundTrip = JSON.parse(serializer.serializeMicromolecules(struct));
    expect(roundTrip.mol0.atoms[0].annotations).toEqual(source.mol0.atoms[0].annotations);
    expect(roundTrip.mol0.bonds[0].annotations).toEqual(source.mol0.bonds[0].annotations);
    expect(roundTrip.root.nodes[1]!.data!.annotations).toEqual(source.root.nodes[1]!.data!.annotations);
  });
});
