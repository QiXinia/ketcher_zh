import { DIAGRAM_CATALOG, SimpleObjectDiagramKind, validateSimpleObjectSettings } from '../simpleObject';
import { buildDiagramPath, getTlcSpotY } from '../diagramShapes';

describe('professional diagram catalog', () => {
  it('renders a new empty TLC plate without preset sample spots', () => {
    const path = buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70, { tlcLanes: [] });
    expect(path).toBe(buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70, {}));
  });

  it('maps TLC Rf to travel between origin and solvent front as measured in ChemDraw', () => {
    const options = { originFraction: 0.2, solventFrontFraction: 0.3 };
    expect(getTlcSpotY(options, { y: 99, rf: 0.25 })).toBe(46.5);
    expect(getTlcSpotY(options, { y: 99, rf: 0.75 })).toBe(31.5);
    expect(getTlcSpotY(options, { y: 99, rf: 0 })).toBe(54);
    expect(getTlcSpotY(options, { y: 99, rf: 1 })).toBe(24);
    expect(getTlcSpotY(options, { y: 39 })).toBe(39);
    const path = buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70, { ...options, spots: [{ x: 50, y: 99, radius: 2, rf: 0.25 }] });
    expect(path).toContain('M48,46.5');
    for (const rf of [-0.1, 1.1, NaN, Infinity]) {
      expect(() => validateSimpleObjectSettings({ diagramOptions: { spots: [{ x: 50, y: 30, rf }] } })).toThrow();
    }
  });
  it('accepts imported chromatogram settings and rejects invalid data before editing', () => {
    const diagramOptions = {
      samples: [{ x: 0.5, y: 12 }, { x: 1, y: 1000 }, { x: 1.5, y: 8 }],
      peaks: [{ x: 20.5, height: 48.2, width: 3.5, label: 'A' }],
      xRange: { min: 0.5, max: 12.25 }, yRange: { min: 0, max: 1000 },
      xScale: 'time' as const, yScale: 'linear' as const,
      xUnit: 'min', yUnit: 'mAU', dataSource: 'run-01.jdx',
    };
    expect(validateSimpleObjectSettings({ diagramOptions }).diagramOptions).toEqual(diagramOptions);
    for (const invalid of [
      { peaks: [{ x: NaN, height: 2 }] },
      { peaks: [{ x: 10, height: Infinity }] },
      { peaks: [{ x: 10, height: 2, width: 0 }] },
      { peaks: [{ x: 10, height: 2, label: 'x'.repeat(81) }] },
      { samples: [{ x: 1, y: Number.NaN }] },
      { samples: [{ x: 1, y: 2, z: 3 }] },
      { samples: [{ x: 1, y: 0 }], yScale: 'log', yRange: { min: 1, max: 10 } },
      { samples: [{ x: 0, y: 1 }], xScale: 'log', xRange: { min: 1, max: 10 } },
      { samples: Array.from({ length: 16385 }, (_, index) => ({ x: index, y: index })) },
      { xRange: { min: 2, max: 1 } },
      { yRange: { min: 0, max: Infinity } },
      { xScale: 'log', xRange: { min: 0, max: 10 } },
      { xUnit: 'x'.repeat(25) }, { dataSource: 'x'.repeat(161) },
      { xScale: 'unknown' },
      { spots: [{ x: 95, y: 30 }] },
      { spots: [{ x: 50, y: 30, radius: 11 }] },
      { lanes: [{ x: 4 }] },
      { bands: [{ lane: 6, y: 30 }] },
      { bands: [{ lane: 0, y: 65 }] },
      { bands: [{ lane: 0, y: 30, width: 0 }] },
    ]) {
      expect(() => validateSimpleObjectSettings({ diagramOptions: invalid as any })).toThrow();
    }
  });
  it('accepts TLC fractional positions and independent guides in native settings', () => {
    const diagramOptions = { originFraction: 0.2, solventFrontFraction: 0.3, showOrigin: false, showSolventFront: true };
    expect(validateSimpleObjectSettings({ diagramOptions }).diagramOptions).toEqual(diagramOptions);
    for (const invalid of [-0.1, 1.1, NaN, Infinity]) {
      expect(() => validateSimpleObjectSettings({ diagramOptions: { originFraction: invalid } })).toThrow();
      expect(() => validateSimpleObjectSettings({ diagramOptions: { solventFrontFraction: invalid } })).toThrow();
    }
  });
  it('has drawable native objects for chromatography, orbitals and fragmentation', () => {
    for (const kind of [
      SimpleObjectDiagramKind.chromatogram,
      SimpleObjectDiagramKind.orbital,
      SimpleObjectDiagramKind.fragmentation,
    ]) {
      expect(buildDiagramPath(kind, 0, 0, 100, 70)).toMatch(/^M/);
    }
  });

  it('exposes all catalog entries with stable ids', () => {
    expect(DIAGRAM_CATALOG.map(({ id }) => id)).toEqual([
      'table', 'tlc-plate', 'gel-plate', 'chromatogram', 'orbital', 'fragmentation',
    ]);
  });

  it('changes professional chromatography geometry from persisted diagram options', () => {
    const defaults = buildDiagramPath(SimpleObjectDiagramKind.chromatogram, 0, 0, 100, 70);
    const fewerPeaks = buildDiagramPath(SimpleObjectDiagramKind.chromatogram, 0, 0, 100, 70, {
      peakCount: 1,
      baseline: 55,
      showAxes: false,
    });
    expect(fewerPeaks).not.toBe(defaults);
    expect(fewerPeaks).not.toContain('M8,60L94,60');
    expect(fewerPeaks).toContain('M12,55');
  });

  it('renders explicit chromatogram peak geometry', () => {
    const custom = buildDiagramPath(SimpleObjectDiagramKind.chromatogram, 0, 0, 100, 70, {
      baseline: 62,
      peaks: [{ x: 30, height: 20, width: 5 }, { x: 80, height: 40, width: 2 }],
      peakCount: 2,
    });
    expect(custom).toContain('30,20Q34.5,62');
    expect(custom).toContain('80,40Q82,62');
  });

  it('renders instrument samples as a continuous trace in the data ranges', () => {
    const trace = buildDiagramPath(SimpleObjectDiagramKind.chromatogram, 0, 0, 100, 70, {
      xRange: { min: 0, max: 10 },
      yRange: { min: 0, max: 100 },
      samples: [{ x: 0, y: 0 }, { x: 5, y: 100 }, { x: 10, y: 50 }],
    });
    expect(trace).toContain('M12,60L52,8L92,34');
    expect(trace).not.toContain('Q');
  });

  it('changes TLC and gel geometry from their editable lane and band parameters', () => {
    const tlc = buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70);
    const shiftedTlc = buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70, {
      baseline: 50,
      solventFront: 20,
      peakCount: 2,
    });
    const gel = buildDiagramPath(SimpleObjectDiagramKind.gelPlate, 0, 0, 100, 70);
    const customGel = buildDiagramPath(SimpleObjectDiagramKind.gelPlate, 0, 0, 100, 70, {
      laneCount: 3,
      bandCount: 4,
      showAxes: false,
    });
    expect(shiftedTlc).not.toBe(tlc);
    expect(customGel).not.toBe(gel);
  });

  it('generates the requested gel band count across its lanes', () => {
    const path = buildDiagramPath(SimpleObjectDiagramKind.gelPlate, 0, 0, 100, 70, {
      laneCount: 4,
      bandCount: 24,
    });
    expect(path.match(/Z/g)).toHaveLength(1 + 4 + 24);
    const empty = buildDiagramPath(SimpleObjectDiagramKind.gelPlate, 0, 0, 100, 70, {
      lanes: [{ x: 25 }, { x: 75 }], bands: [], bandCount: 24,
    });
    expect(empty.match(/Z/g)).toHaveLength(1 + 2);
  });

  it('never relocates a band with an invalid lane index to another lane', () => {
    const path = buildDiagramPath(SimpleObjectDiagramKind.gelPlate, 0, 0, 100, 70, {
      lanes: [{ x: 25 }, { x: 75 }],
      bands: [{ lane: 7, y: 30 }],
    });
    expect(path.match(/Z/g)).toHaveLength(1 + 2);
  });

  it('honors ChemDraw plate display properties', () => {
    const plain = buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70, {
      showBorders: false,
      showSideTicks: true,
    });
    expect(plain).not.toContain('Q');
    const gel = buildDiagramPath(SimpleObjectDiagramKind.gelPlate, 0, 0, 100, 70, {
      showBorders: false,
      showLaneLabels: true,
    });
    expect(gel).toContain('M');
  });

  it('toggles TLC origin and solvent-front guides independently', () => {
    const both = buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70, {
      showOrigin: true,
      showSolventFront: true,
    });
    const noOrigin = buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70, {
      showOrigin: false,
      showSolventFront: true,
    });
    const noSolvent = buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70, {
      showOrigin: true,
      showSolventFront: false,
    });
    expect(noOrigin).not.toBe(both);
    expect(noSolvent).not.toBe(both);
    expect(noOrigin).not.toBe(noSolvent);
  });

  it('maps ChemDraw TLC edge fractions into plate coordinates', () => {
    const fromFractions = buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70, {
      originFraction: 0.2,
      solventFrontFraction: 0.75,
      peakCount: 1,
    });
    expect(fromFractions).toContain('M10,54L90,54');
    expect(fromFractions).toContain('M10,51');
  });

  it('keeps TLC fraction endpoints on the plate and preserves legacy coordinates', () => {
    const endpoints = buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70, {
      originFraction: 0, solventFrontFraction: 1, spots: [],
    });
    expect(endpoints).toContain('M10,66L90,66');
    expect(endpoints).toContain('M10,66L16,66');
    const opposite = buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70, {
      originFraction: 1, solventFrontFraction: 0, spots: [],
    });
    expect(opposite).toContain('M10,6L90,6');
    const legacy = buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70, {
      baseline: 50, solventFront: 20, spots: [],
    });
    expect(legacy).toContain('M10,50L90,50');
    expect(legacy).toContain('M10,20L16,20');
  });

  it('renders explicitly persisted TLC spots and gel lanes/bands', () => {
    const tlc = buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70, {
      spots: [{ x: 25, y: 22, radius: 4 }, { x: 72, y: 44, radius: 1.5 }],
      peakCount: 2,
    });
    const gel = buildDiagramPath(SimpleObjectDiagramKind.gelPlate, 0, 0, 100, 70, {
      lanes: [{ x: 20, label: 'A' }, { x: 70, label: 'B' }],
      bands: [{ lane: 1, y: 30, width: 7, height: 3 }],
      bandCount: 1,
    });
    expect(tlc).toContain('M21,22');
    expect(gel).toContain('M63,30');
  });

  it('renders ChemDraw-style TLC lanes with lane-owned spots and Rf', () => {
    const options = { originFraction: 0.2, solventFrontFraction: 0.75, tlcLanes: [
      { x: 25, label: 'A', spots: [{ y: 30, rf: 0.5 }, { x: 2, y: 35, rf: 0.25 }] },
      { x: 72, label: 'B', spots: [{ y: 40, rf: 0.75 }] },
    ] };
    expect(validateSimpleObjectSettings({ diagramOptions: options }).diagramOptions).toEqual(options);
    const path = buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70, options);
    expect(path).not.toContain('A1.5,1.5');
    expect(path).not.toContain('A');
    expect(options.tlcLanes[0].spots).toHaveLength(2);
    expect(options.tlcLanes[1].spots).toHaveLength(1);
    expect(buildDiagramPath(SimpleObjectDiagramKind.tlcPlate, 0, 0, 100, 70, { tlcLanes: [] })).not.toContain('A');
    for (const invalid of [
      { tlcLanes: [{ x: 25, spots: [{ y: 30, rf: 1.1 }] }] },
      { tlcLanes: [{ x: 25, spots: [{ y: 30, unexpected: true }] }] },
      { tlcLanes: Array.from({ length: 17 }, (_, index) => ({ x: 10 + index * 4 })) },
    ]) expect(() => validateSimpleObjectSettings({ diagramOptions: invalid as any })).toThrow();
  });

  it('draws orbital and fragmentation variants from persisted options', () => {
    const orbital = buildDiagramPath(SimpleObjectDiagramKind.orbital, 0, 0, 100, 70);
    const sOpen = buildDiagramPath(SimpleObjectDiagramKind.orbital, 0, 0, 100, 70, { variant: 's-open' });
    const dxySolid = buildDiagramPath(SimpleObjectDiagramKind.orbital, 0, 0, 100, 70, { variant: 'dxy-solid' });
    const fragmentation = buildDiagramPath(SimpleObjectDiagramKind.fragmentation, 0, 0, 100, 70);
    const synthesis = buildDiagramPath(SimpleObjectDiagramKind.fragmentation, 0, 0, 100, 70, { variant: 'synthesis' });
    const retrosynthesis = buildDiagramPath(SimpleObjectDiagramKind.fragmentation, 0, 0, 100, 70, { variant: 'retrosynthesis' });
    expect(sOpen).not.toBe(orbital);
    expect(dxySolid).not.toBe(orbital);
    expect(synthesis).not.toBe(fragmentation);
    expect(retrosynthesis).not.toBe(fragmentation);
  });

  it('renders tables with merged cells and custom row/column metrics', () => {
    const standard = buildDiagramPath(SimpleObjectDiagramKind.table, 0, 0, 100, 70, { tableRows: 3, tableColumns: 3 });
    const merged = buildDiagramPath(SimpleObjectDiagramKind.table, 0, 0, 100, 70, {
      tableRows: 3,
      tableColumns: 3,
      tableMerges: [{ row: 0, column: 0, colSpan: 3 }],
      tableColumnWidths: [2, 1, 1],
      tableRowHeights: [2, 1, 1],
    });
    expect(merged).toMatch(/^M/);
    expect(merged.length).toBeLessThan(standard.length);
    expect(merged).toContain('M4,5');
  });
});
