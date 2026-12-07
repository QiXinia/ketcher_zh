import { AmbiguousMonomer, BaseMonomer, KetMonomerClass } from 'ketcher-core';
import { i18n } from 'ketcher-react';

const DNA_TEMPLATE_NAME_PART = 'thymine';
const RNA_TEMPLATE_NAME_PART = 'uracil';

const getAmbiguousMonomerName = (monomer: AmbiguousMonomer): string => {
  const { monomerClass, variantMonomerItem } = monomer;
  const label = variantMonomerItem.label;
  const options = variantMonomerItem.options ?? [];

  if (monomerClass === KetMonomerClass.Base) {
    const isDNA = options.some((option) =>
      option.templateId.toLowerCase().includes(DNA_TEMPLATE_NAME_PART),
    );
    const isRNA = options.some((option) =>
      option.templateId.toLowerCase().includes(RNA_TEMPLATE_NAME_PART),
    );

    if (isDNA) {
      return String(i18n.t(label === 'N' ? 'monomerPreview.anyDnaBase' : 'monomerPreview.ambiguousDnaBase'));
    }
    if (isRNA) {
      return String(i18n.t(label === 'N' ? 'monomerPreview.anyRnaBase' : 'monomerPreview.ambiguousRnaBase'));
    }
    // Generic ambiguous base (M, R, S, V)
    return String(i18n.t('monomerPreview.ambiguousBase'));
  }

  if (monomerClass === KetMonomerClass.AminoAcid) {
    return String(i18n.t(label === 'X' ? 'monomerPreview.anyAminoAcid' : 'monomerPreview.ambiguousAminoAcid'));
  }

  return String(i18n.t('monomerPreview.ambiguousMonomer', { monomerClass }));
};

const getMonomerName = (monomer: BaseMonomer) => {
  if (monomer instanceof AmbiguousMonomer) {
    return getAmbiguousMonomerName(monomer);
  }

  return monomer.monomerItem.props.Name;
};

export default getMonomerName;
