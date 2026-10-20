import { listHelmMonomers, resolveHelmMonomer } from 'application/helmMonomers';

describe('helmMonomers', () => {
  it('lists the built-in library and keeps entries with duplicate aliases', () => {
    const monomers = listHelmMonomers();

    expect(monomers.length).toBeGreaterThanOrEqual(500);

    const keys = monomers.map((monomer) => monomer.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toEqual(
      expect.arrayContaining(['A___Alanine', 'A___Adenine']),
    );

    const adenine = monomers.find((monomer) => monomer.key === 'A___Adenine');
    const alanine = monomers.find((monomer) => monomer.key === 'A___Alanine');
    expect(adenine).toMatchObject({ alias: 'A', className: 'Base' });
    expect(alanine).toMatchObject({ alias: 'A', className: 'AminoAcid' });
    expect(monomers.filter((monomer) => monomer.alias === 'A')).toHaveLength(2);
  });

  it('resolves by unique key and returns a cloned struct', () => {
    const first = resolveHelmMonomer('A___Alanine');
    expect(first).not.toBeNull();
    expect(first?.info).toMatchObject({
      key: 'A___Alanine',
      alias: 'A',
      name: 'A',
      fullName: 'Alanine',
      className: 'AminoAcid',
    });

    const atomCount = first?.struct.atoms.size ?? 0;
    expect(atomCount).toBeGreaterThan(0);

    first?.struct.atoms.clear();
    expect(first?.struct.atoms.size).toBe(0);

    const second = resolveHelmMonomer('a___alanine');
    expect(second).not.toBeNull();
    expect(second?.struct).not.toBe(first?.struct);
    expect(second?.struct.atoms.size).toBe(atomCount);
  });

  it('returns null for ambiguous aliases unless a class disambiguates them', () => {
    expect(resolveHelmMonomer('A')).toBeNull();

    expect(resolveHelmMonomer('A', 'Base')?.info.key).toBe('A___Adenine');
    expect(resolveHelmMonomer('A', 'AminoAcid')?.info.key).toBe(
      'A___Alanine',
    );

    // `ar` maps to aR (3-Amino-Ribose) and ar (Arabinose), both sugars, so
    // even a matching class cannot disambiguate it.
    expect(resolveHelmMonomer('ar')).toBeNull();
    expect(resolveHelmMonomer('ar', 'Sugar')).toBeNull();
  });

  it('resolves a unique alias case-insensitively', () => {
    const resolved = resolveHelmMonomer('12ddR');

    expect(resolved?.info.key).toBe("12ddR___1',2'-dideoxyribose");
    expect(resolved?.struct.atoms.size).toBeGreaterThan(0);
    expect(resolveHelmMonomer('12ddr')?.info.key).toBe(
      "12ddR___1',2'-dideoxyribose",
    );
  });

  it('returns null for unknown keys and aliases', () => {
    expect(resolveHelmMonomer('not-a-real-monomer')).toBeNull();
    expect(resolveHelmMonomer('')).toBeNull();
  });
});
