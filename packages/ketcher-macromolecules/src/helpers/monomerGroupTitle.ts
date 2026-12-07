import { i18n } from 'ketcher-react';

const MONOMER_GROUP_KEYS: Record<string, string> = {
  Sugars: 'monomerLibrary.groupSugars',
  Bases: 'monomerLibrary.groupBases',
  Phosphates: 'monomerLibrary.groupPhosphates',
  'Amino Acids': 'monomerLibrary.groupAminoAcids',
  Nucleotides: 'monomerLibrary.groupNucleotides',
  Presets: 'rnaBuilder.presets',
  'No natural analogue': 'monomerLibrary.noNaturalAnalogue',
  Sugar: 'monomerWizard.typeLabels.sugar',
  Base: 'monomerWizard.typeLabels.base',
  Phosphate: 'monomerWizard.typeLabels.phosphate',
};

/** Translate a monomer-library group heading while preserving unknown values. */
export const getMonomerGroupTitle = (title?: string): string => {
  if (!title) return '';
  const key = MONOMER_GROUP_KEYS[title];
  return key ? String(i18n.t(key)) : title;
};
