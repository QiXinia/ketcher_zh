import i18n from './index';
import {
  getLocalizedTemplateGroupName,
  getLocalizedTemplateName,
} from './templateDisplayNames';
import { CHINESE_CORE_ERROR_KEYS } from './coreErrorKeys';
import { REACT_CORE_ERROR_KEYS } from './coreErrorKeys';
import {
  HELM_ALIAS_FORMAT_ERROR_MESSAGE,
  BILN_ALIAS_FORMAT_ERROR_MESSAGE,
  HELM_ALIAS_LENGTH_ERROR_MESSAGE,
  IDT_ALIAS_SLASH_ERROR_MESSAGE,
  IDT_ALIAS_LENGTH_ERROR_MESSAGE,
  MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH_ERROR_MESSAGE,
  DISALLOWED_MODIFICATION_TYPE_ERROR_MESSAGE,
} from 'ketcher-core';

const TEMPLATE_NAME_KEYS: Record<string, string> = {
  Benzene: 'templates.names.benzene',
  Cyclopentadiene: 'templates.names.cyclopentadiene',
  Cyclohexane: 'templates.names.cyclohexane',
  Cyclopentane: 'templates.names.cyclopentane',
  Cyclopropane: 'templates.names.cyclopropane',
  Cyclobutane: 'templates.names.cyclobutane',
  Cycloheptane: 'templates.names.cycloheptane',
  Cyclooctane: 'templates.names.cyclooctane',
};

const TEMPLATE_GROUP_KEYS: Record<string, string> = {
  'Functional Groups': 'functionalGroups.title',
  'Salts and Solvents': 'templates.saltsAndSolvents',
  'User Templates': 'templates.userTemplates',
  '3D Templates': 'templates.groups.threeD',
  'alpha-D-Sugars': 'templates.groups.alphaDSugars',
  Aromatics: 'templates.groups.aromatics',
  'beta-D-Sugars': 'templates.groups.betaDSugars',
  Bicycles: 'templates.groups.bicycles',
  'Bridged Polycyclics': 'templates.groups.bridgedPolycyclics',
  'Crown Ethers': 'templates.groups.crownEthers',
  'D-Amino Acids': 'templates.groups.dAminoAcids',
  'D-Sugars': 'templates.groups.dSugars',
  'Heterocyclic Rings': 'templates.groups.heterocyclicRings',
  'L-Amino Acids': 'templates.groups.lAminoAcids',
  Nucleobases: 'templates.groups.nucleobases',
  Rings: 'templates.groups.rings',
  Sugars: 'templates.groups.sugars',
};

const GENERIC_GROUP_KEYS: Record<string, string> = {
  'Atom Generics': 'extendedTable.atomGenerics',
  'Special Nodes': 'extendedTable.specialNodes',
  'Group Generics': 'extendedTable.groupGenerics',
  Acyclic: 'extendedTable.acyclic',
  Cyclic: 'extendedTable.cyclic',
  'Acyclic Carbo': 'extendedTable.acyclicCarbo',
  'Acyclic Hetero': 'extendedTable.acyclicHetero',
  'Cyclic Carbo': 'extendedTable.cyclicCarbo',
  'Cyclic Hetero': 'extendedTable.cyclicHetero',
  'any atom': 'extendedTable.anyAtom',
  'except C or H': 'extendedTable.exceptCOrH',
  'any metal': 'extendedTable.anyMetal',
  'any halogen': 'extendedTable.anyHalogen',
  'no carbon': 'extendedTable.noCarbon',
  alkynyl: 'extendedTable.alkynyl',
  alkyl: 'extendedTable.alkyl',
  alkenyl: 'extendedTable.alkenyl',
  aryl: 'extendedTable.aryl',
  cycloalkyl: 'extendedTable.cycloalkyl',
  cycloalkenyl: 'extendedTable.cycloalkenyl',
  'hetero aryl': 'extendedTable.heteroAryl',
};

const BOND_TITLE_KEYS: Record<string, string> = {
  single: 'bond.single',
  up: 'bond.up',
  down: 'bond.down',
  updown: 'bond.updown',
  double: 'bond.double',
  crossed: 'bond.crossed',
  triple: 'bond.triple',
  aromatic: 'bond.aromatic',
  any: 'bond.any',
  hydrogen: 'bond.hydrogen',
  singledouble: 'bond.singleDouble',
  singlearomatic: 'bond.singleAromatic',
  doublearomatic: 'bond.doubleAromatic',
  dative: 'bond.dative',
};

const ELEMENT_TITLES: Record<string, { en: string; zh: string }> = {
  H: { en: 'Hydrogen', zh: '氢' },
  He: { en: 'Helium', zh: '氦' },
  Li: { en: 'Lithium', zh: '锂' },
  Be: { en: 'Beryllium', zh: '铍' },
  B: { en: 'Boron', zh: '硼' },
  C: { en: 'Carbon', zh: '碳' },
  N: { en: 'Nitrogen', zh: '氮' },
  O: { en: 'Oxygen', zh: '氧' },
  F: { en: 'Fluorine', zh: '氟' },
  Ne: { en: 'Neon', zh: '氖' },
  Na: { en: 'Sodium', zh: '钠' },
  Mg: { en: 'Magnesium', zh: '镁' },
  Al: { en: 'Aluminium', zh: '铝' },
  Si: { en: 'Silicon', zh: '硅' },
  P: { en: 'Phosphorus', zh: '磷' },
  S: { en: 'Sulfur', zh: '硫' },
  Cl: { en: 'Chlorine', zh: '氯' },
  Ar: { en: 'Argon', zh: '氩' },
  K: { en: 'Potassium', zh: '钾' },
  Ca: { en: 'Calcium', zh: '钙' },
  Sc: { en: 'Scandium', zh: '钪' },
  Ti: { en: 'Titanium', zh: '钛' },
  V: { en: 'Vanadium', zh: '钒' },
  Cr: { en: 'Chromium', zh: '铬' },
  Mn: { en: 'Manganese', zh: '锰' },
  Fe: { en: 'Iron', zh: '铁' },
  Co: { en: 'Cobalt', zh: '钴' },
  Ni: { en: 'Nickel', zh: '镍' },
  Cu: { en: 'Copper', zh: '铜' },
  Zn: { en: 'Zinc', zh: '锌' },
  Ga: { en: 'Gallium', zh: '镓' },
  Ge: { en: 'Germanium', zh: '锗' },
  As: { en: 'Arsenic', zh: '砷' },
  Se: { en: 'Selenium', zh: '硒' },
  Br: { en: 'Bromine', zh: '溴' },
  Kr: { en: 'Krypton', zh: '氪' },
  Rb: { en: 'Rubidium', zh: '铷' },
  Sr: { en: 'Strontium', zh: '锶' },
  Y: { en: 'Yttrium', zh: '钇' },
  Zr: { en: 'Zirconium', zh: '锆' },
  Nb: { en: 'Niobium', zh: '铌' },
  Mo: { en: 'Molybdenum', zh: '钼' },
  Tc: { en: 'Technetium', zh: '锝' },
  Ru: { en: 'Ruthenium', zh: '钌' },
  Rh: { en: 'Rhodium', zh: '铑' },
  Pd: { en: 'Palladium', zh: '钯' },
  Ag: { en: 'Silver', zh: '银' },
  Cd: { en: 'Cadmium', zh: '镉' },
  In: { en: 'Indium', zh: '铟' },
  Sn: { en: 'Tin', zh: '锡' },
  Sb: { en: 'Antimony', zh: '锑' },
  Te: { en: 'Tellurium', zh: '碲' },
  I: { en: 'Iodine', zh: '碘' },
  Xe: { en: 'Xenon', zh: '氙' },
  Cs: { en: 'Caesium', zh: '铯' },
  Ba: { en: 'Barium', zh: '钡' },
  La: { en: 'Lanthanum', zh: '镧' },
  Ce: { en: 'Cerium', zh: '铈' },
  Pr: { en: 'Praseodymium', zh: '镨' },
  Nd: { en: 'Neodymium', zh: '钕' },
  Pm: { en: 'Promethium', zh: '钷' },
  Sm: { en: 'Samarium', zh: '钐' },
  Eu: { en: 'Europium', zh: '铕' },
  Gd: { en: 'Gadolinium', zh: '钆' },
  Tb: { en: 'Terbium', zh: '铽' },
  Dy: { en: 'Dysprosium', zh: '镝' },
  Ho: { en: 'Holmium', zh: '钬' },
  Er: { en: 'Erbium', zh: '铒' },
  Tm: { en: 'Thulium', zh: '铥' },
  Yb: { en: 'Ytterbium', zh: '镱' },
  Lu: { en: 'Lutetium', zh: '镥' },
  Hf: { en: 'Hafnium', zh: '铪' },
  Ta: { en: 'Tantalum', zh: '钽' },
  W: { en: 'Tungsten', zh: '钨' },
  Re: { en: 'Rhenium', zh: '铼' },
  Os: { en: 'Osmium', zh: '锇' },
  Ir: { en: 'Iridium', zh: '铱' },
  Pt: { en: 'Platinum', zh: '铂' },
  Au: { en: 'Gold', zh: '金' },
  Hg: { en: 'Mercury', zh: '汞' },
  Tl: { en: 'Thallium', zh: '铊' },
  Pb: { en: 'Lead', zh: '铅' },
  Bi: { en: 'Bismuth', zh: '铋' },
  Po: { en: 'Polonium', zh: '钋' },
  At: { en: 'Astatine', zh: '砹' },
  Rn: { en: 'Radon', zh: '氡' },
  Fr: { en: 'Francium', zh: '钫' },
  Ra: { en: 'Radium', zh: '镭' },
  Ac: { en: 'Actinium', zh: '锕' },
  Th: { en: 'Thorium', zh: '钍' },
  Pa: { en: 'Protactinium', zh: '镤' },
  U: { en: 'Uranium', zh: '铀' },
  Np: { en: 'Neptunium', zh: '镎' },
  Pu: { en: 'Plutonium', zh: '钚' },
  Am: { en: 'Americium', zh: '镅' },
  Cm: { en: 'Curium', zh: '锔' },
  Bk: { en: 'Berkelium', zh: '锫' },
  Cf: { en: 'Californium', zh: '锎' },
  Es: { en: 'Einsteinium', zh: '锿' },
  Fm: { en: 'Fermium', zh: '镄' },
  Md: { en: 'Mendelevium', zh: '钔' },
  No: { en: 'Nobelium', zh: '锘' },
  Lr: { en: 'Lawrencium', zh: '铹' },
  Rf: { en: 'Rutherfordium', zh: '𬬻' },
  Db: { en: 'Dubnium', zh: '𬭊' },
  Sg: { en: 'Seaborgium', zh: '𬭳' },
  Bh: { en: 'Bohrium', zh: '𬭛' },
  Hs: { en: 'Hassium', zh: '𬭶' },
  Mt: { en: 'Meitnerium', zh: '鿏' },
  Ds: { en: 'Darmstadtium', zh: '𫟼' },
  Rg: { en: 'Roentgenium', zh: '𬬭' },
  Cn: { en: 'Copernicium', zh: '鿔' },
  Nh: { en: 'Nihonium', zh: '鿭' },
  Fl: { en: 'Flerovium', zh: '𫓧' },
  Mc: { en: 'Moscovium', zh: '镆' },
  Lv: { en: 'Livermorium', zh: '鿬' },
  Ts: { en: 'Tennessine', zh: '鿫' },
  Og: { en: 'Oganesson', zh: '鿫' },
};

const CATALOG_TEMPLATE_NAMES: Record<string, Record<string, string>> = {};

/**
 * SDF template names such as `1,5-diazabicyclo[5.4.0]undec-7-ene` contain
 * dots, so they must be read as a flat object instead of an i18next key path.
 */
export const getCatalogTemplateName = (name?: string): string | undefined => {
  if (!name) return undefined;
  // SDF titles may contain a non-breaking space; catalogs normalize it so the
  // same key survives both printed and parsed template names.
  const normalizedName = name.replace(/ /g, ' ').trim();
  const language = i18n.resolvedLanguage || i18n.language || 'en-US';
  if (!CATALOG_TEMPLATE_NAMES[language]) {
    const bundle = i18n.getResourceBundle(language, 'translation') as
      | { templateNames?: Record<string, string> }
      | undefined;
    CATALOG_TEMPLATE_NAMES[language] = bundle?.templateNames || {};
  }
  return CATALOG_TEMPLATE_NAMES[language][normalizedName];
};

export const getTemplateDisplayName = (name?: string): string => {
  if (!name) return '';
  const catalogName = getCatalogTemplateName(name);
  if (catalogName) return catalogName;
  const localizedName = getLocalizedTemplateName(name);
  if (localizedName) return localizedName;

  const key = TEMPLATE_NAME_KEYS[name];
  return key ? i18n.t(key) : name;
};

export const getTemplateGroupDisplayName = (group?: string): string => {
  if (!group) return '';
  const localizedGroupName = getLocalizedTemplateGroupName(group);
  if (localizedGroupName) return localizedGroupName;

  const key = TEMPLATE_GROUP_KEYS[group];
  return key ? i18n.t(key) : group;
};

export const getTemplateDisplayNameByGroup = (
  name?: string,
  group?: string,
): string => {
  if (!name) return '';
  const localizedName = getLocalizedTemplateName(name, { group });
  return localizedName || getTemplateDisplayName(name);
};

export const getGenericGroupDisplayName = (group?: string): string => {
  if (!group) return '';
  const key = GENERIC_GROUP_KEYS[group];
  return key ? i18n.t(key) : group;
};

export const getBondDisplayTitle = (type?: string): string => {
  if (!type) return '';
  const key = BOND_TITLE_KEYS[type];
  return key ? i18n.t(key) : type;
};

export const getElementDisplayTitle = (
  label?: string,
  fallbackTitle?: string,
): string => {
  if (!label) return fallbackTitle || '';
  const localized = i18n.t(`elements.${label}`, { defaultValue: '' });
  if (localized) return String(localized);
  const entry = ELEMENT_TITLES[label];
  if (!entry) {
    return fallbackTitle || label;
  }

  return i18n.resolvedLanguage?.startsWith('zh') ? entry.zh : entry.en;
};

export const getFormatDisplayName = (
  format?: string,
  fallback?: string,
): string => {
  if (!format) return fallback || '';
  const localized = i18n.t(`formatProperties.${format}`, { defaultValue: '' });
  return localized ? String(localized) : fallback || format;
};

// 已知的 ketcher-core 用户可见报错（英文常量）到 i18n key 的精确映射。
// core 不反向依赖 react，因此在表现层按完整英文消息匹配；未命中则原样返回。
const CORE_ERROR_KEYS: Record<string, string> = {
  [HELM_ALIAS_FORMAT_ERROR_MESSAGE]: 'coreErrors.helmAliasFormat',
  [BILN_ALIAS_FORMAT_ERROR_MESSAGE]: 'coreErrors.bilnAliasFormat',
  [HELM_ALIAS_LENGTH_ERROR_MESSAGE]: 'coreErrors.helmAliasLength',
  [IDT_ALIAS_SLASH_ERROR_MESSAGE]: 'coreErrors.idtAliasSlash',
  [IDT_ALIAS_LENGTH_ERROR_MESSAGE]: 'coreErrors.idtAliasLength',
  [MONOMER_GROUP_TEMPLATE_NAME_MAX_LENGTH_ERROR_MESSAGE]:
    'coreErrors.monomerGroupTemplateNameLength',
  [DISALLOWED_MODIFICATION_TYPE_ERROR_MESSAGE]:
    'coreErrors.disallowedModificationType',
};

// ketcher-core 中以内联字符串抛出、未抽成导出常量的用户可见报错，
// 按完整英文原句精确匹配；core 文案若变更则未命中、安全回退原文。
const LITERAL_ERROR_KEYS: Record<string, string> = {
  'SMILES format is not available in macro mode': 'coreErrors.macroSmiles',
  'RXN format is not available in macro mode': 'coreErrors.macroRxn',
  'SMARTS format is not available in macro mode': 'coreErrors.macroSmarts',
  'CML format is not available in macro mode': 'coreErrors.macroCml',
  'SDF format is not available in macro mode': 'coreErrors.macroSdf',
  'RDF format is not available in macro mode': 'coreErrors.macroRdf',
  'CDXML format is not available in macro mode': 'coreErrors.macroCdxml',
  'CDX format is not available in macro mode': 'coreErrors.macroCdx',
  'Layout is not available in macro mode': 'coreErrors.macroLayout',
  'Aromatize is not available in macro mode': 'coreErrors.macroAromatize',
  'Dearomatize is not available in macro mode': 'coreErrors.macroDearomatize',
  'Calculate is not available in macro mode': 'coreErrors.macroCalculate',
  'Recognize is not available in macro mode': 'coreErrors.macroRecognize',
  'Cannot export image': 'coreErrors.cannotExportImage',
  'Error during parsing file': 'coreErrors.errorParsingFile',
  'File format invalid': 'coreErrors.fileFormatInvalid',
  'RGFile format invalid': 'coreErrors.rgFileFormatInvalid',
  'Unexpected end of file': 'coreErrors.unexpectedEndOfFile',
  'localStorage is not available': 'coreErrors.localStorageUnavailable',
  'localStorage not available': 'coreErrors.localStorageUnavailable',
  'Cannot assign more than 8 attachment points':
    'coreErrors.tooManyAttachmentPoints',
  'S-Group not empty!': 'coreErrors.sgroupNotEmpty',
  'S-group declaration incomplete.': 'coreErrors.sgroupDeclarationIncomplete',
  'Brace balance broken. S-group properies invalid!':
    'coreErrors.sgroupBraceInvalid',
  'Ring bond count invalid': 'coreErrors.ringBondCountInvalid',
  'Substitution count invalid': 'coreErrors.substitutionCountInvalid',
  'Unsaturated atom invalid value': 'coreErrors.unsaturatedAtomInvalid',
  'It is impossible to merge fragments. Attachment point to establish bonds are not available.':
    'coreErrors.mergeFragmentsUnavailable',
  'Failed to load monomers library': 'coreErrors.monomerLibraryLoadFailed',
  'Scale factor must be a positive finite number': 'coreErrors.scaleFactorPositive',
  'Fixed bond length must be a positive finite number': 'coreErrors.fixedBondLengthPositive',
  'Fixed bond angle must be between 0 and 180 degrees': 'coreErrors.fixedBondAngleRange',
  'Finish RNA Builder sequence editing before replacing the document':
    'coreErrors.finishRnaBuilderBeforeReplace',
  'FASTA sequence type must be PEPTIDE, RNA or DNA': 'coreErrors.fastaSequenceType',
  'Updating monomer library in small molecules mode is not allowed, please switch to macromolecules mode':
    'coreErrors.monomerLibraryMacroOnly',
  'Atom index out of range for atom list': 'coreErrors.atomIndexOutOfRange',
  'Reactions with r-groups are not supported at the moment':
    'coreErrors.reactionWithRGroupsUnsupported',
};


// English literals dispatched as tooltips / server-formatter messages.
const EXTRA_LITERAL_ERROR_KEYS: Record<string, string> = {
  "Circular molecule layout is not available in macro mode": "coreErrors.macroCircularLayout",
  "No sugar in RNA preset found": "coreErrors.noSugarInRnaPreset",
  "No available attachment points to establish bonds for merge.": "coreErrors.noAttachmentPointsForMerge",
  "Paste of several fragments is prohibited in text-editing mode.": "coreErrors.pasteMultipleFragmentsInTextMode",
  "No copied fragments.": "coreErrors.noCopiedFragments",
  "Selected monomer doesn't have any free attachment points": "coreErrors.noFreeAttachmentPoints",
  "Unable to establish a hydrogen bond between two monomers connected with a single bond": "coreErrors.hydrogenBondSingleBondConflict",
  "Unable to establish multiple hydrogen bonds between two monomers": "coreErrors.multipleHydrogenBondsUnavailable",
  "You have connected monomers with attachment points of the same group": "coreErrors.sameGroupAttachmentPoints",
  "Monomer to Atom supports only attachment points for bond creation": "coreErrors.monomerToAtomAttachmentPointsOnly",
  "Only one connection between monomer and atom is allowed": "coreErrors.singleMonomerAtomConnection",
  "There is no free attachment point for bond creation.": "coreErrors.noFreeAttachmentPointForBond",
  "Cannot convert to a query component": "coreErrors.cannotConvertToQueryComponent",
  "Cannot create a query component: one fragment can only be part of one query component": "coreErrors.cannotCreateQueryComponent",
  "Error during sequence type recognition(RNA, DNA or Peptide)": "coreErrors.sequenceTypeRecognition",
  "${formatName} is not supported.": "coreErrors.formatNotSupported",
};

// Error modal titles are dispatched by ketcher-core as stable English strings.
// Translate only known titles and preserve unknown titles for diagnostics.
const ERROR_TITLE_KEYS: Record<string, string> = {
  'Error Message': 'infoModal.errorMessage',
  Error: 'common.error',
  'Unsupported symbols': 'open.unsupportedSymbols',
  'Monomer library conversion failed':
    'infoModal.monomerLibraryConversionFailed',
  'Monomer library update failed': 'infoModal.monomerLibraryUpdateFailed',
};

export const translateErrorTitle = (title?: string): string => {
  if (!title) return String(i18n.t('infoModal.errorMessage'));
  const key = ERROR_TITLE_KEYS[title];
  return key ? String(i18n.t(key)) : title;
};

const CHINESE_ERROR_MAPS = [CHINESE_CORE_ERROR_KEYS, REACT_CORE_ERROR_KEYS];

const CHINESE_CORE_ERROR_PATTERNS = CHINESE_ERROR_MAPS.flatMap((map) =>
  Object.entries(map)
    .filter(([source]) => source.includes('${'))
    .map(([source, key]) => {
      const names = [...source.matchAll(/\$\{([^}]+)\}/g)].map((match) => match[1]);
      const pattern = source
        .split(/\$\{[^}]+\}/)
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('(.+?)');
      return { regex: new RegExp(`^${pattern}$`), names, key };
    }),
);

const ENGLISH_ERROR_PATTERNS = [
  {
    regex: /^Unknown preset: (.+)$/,
    names: ['name'],
    key: 'coreErrors.unknownPreset',
  },
  {
    regex: /^Failed to import settings: (.+)$/,
    names: ['error'],
    key: 'coreErrors.settingsImportFailed',
  },
  {
    regex: /^Failed to convert structure to (.+) format: (.+)$/,
    names: ['format', 'error'],
    key: 'coreErrors.structureConversionFailed',
  },
  {
    regex: /^Warning: (.+) invalid S-groups were detected\. They will be omitted\.$/,
    names: ['count'],
    key: 'coreErrors.invalidSgroupsOmitted',
  },
];

const translatePatternMessage = (message: string): string | null => {
  for (const pattern of CHINESE_CORE_ERROR_PATTERNS) {
    const match = message.match(pattern.regex);
    if (!match) continue;
    const translated = String(i18n.t(pattern.key));
    if (translated === pattern.key) continue;
    const values = new Map<string, string>();
    pattern.names.forEach((name, index) => values.set(name, match[index + 1] ?? ''));
    return translated.replace(/\$\{([^}]+)\}/g, (_token, name: string) => values.get(name) ?? '');
  }
  for (const pattern of ENGLISH_ERROR_PATTERNS) {
    const match = message.match(pattern.regex);
    if (!match) continue;
    const translated = String(i18n.t(pattern.key));
    if (translated === pattern.key) continue;
    const values = new Map<string, string>();
    pattern.names.forEach((name, index) => values.set(name, match[index + 1] ?? ''));
    return translated.replace(/\$\{([^}]+)\}/g, (_token, name: string) => values.get(name) ?? '');
  }
  return null;
};

export const translateErrorMessage = (message?: string): string => {
  if (!message) return message ?? '';
  // Core wraps conversion failures; translate the known prefix while keeping
  // unrecognized details intact for troubleshooting.
  const conversionPrefix = /^Convert error!\s+/;
  if (conversionPrefix.test(message)) {
    return i18n.t('save.convertError', {
      error: translateErrorMessage(message.replace(conversionPrefix, '')),
    });
  }
  const key =
    CORE_ERROR_KEYS[message] ??
    LITERAL_ERROR_KEYS[message] ??
    EXTRA_LITERAL_ERROR_KEYS[message] ??
    CHINESE_CORE_ERROR_KEYS[message] ??
    REACT_CORE_ERROR_KEYS[message];
  if (key) {
    const translated = String(i18n.t(key));
    return translated === key ? message : translated;
  }
  const unsupported = message.match(/^(.+) is not supported\.$/);
  if (unsupported) {
    return String(
      i18n.t('coreErrors.formatNotSupported', {
        formatName: getFormatDisplayName(unsupported[1], unsupported[1]),
      }),
    );
  }
  return translatePatternMessage(message) ?? message;
};
