/****************************************************************************
 * Copyright 2021 EPAM Systems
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

import { mapOf } from './schema-helper';
import { range } from 'lodash/fp';
import { sdataCustomSchema } from './sdata-schema';
import {
  localizedEnumNames,
  localizedInvalidMessage,
  localizedProperty,
} from './i18n';
import i18n from '../../../../i18n';

interface CommonStructSchema {
  key?: string;
  title: string;
  type?: string;
  required?: string[];
}

export interface SchemaProperty extends CommonStructSchema {
  enum?: unknown[];
  enumNames?: string[];
  default?: unknown;
  format?: string;
  pattern?: string;
  maxLength?: number;
  minLength?: number;
  invalidMessage?: string | ((data: unknown) => string);
}

export interface StructSchema<
  T = Record<string, SchemaProperty | Record<string, unknown>>,
> extends CommonStructSchema {
  properties: T;
}

type ExtendedSchemaProperty = Record<string, unknown>;

interface AtomProperties extends Record<string, SchemaProperty> {
  alias: SchemaProperty;
  abnormalValence: SchemaProperty;
  aromaticity: SchemaProperty;
  atomList: SchemaProperty;
  atomType: SchemaProperty;
  charge: SchemaProperty;
  chirality: SchemaProperty;
  cip: SchemaProperty;
  connectivity: SchemaProperty;
  customQuery: SchemaProperty;
  exactChangeFlag: SchemaProperty;
  explicitValence: SchemaProperty;
  hCount: SchemaProperty;
  implicitHCount: SchemaProperty;
  invRet: SchemaProperty;
  isotope: SchemaProperty;
  isotopicAbundance: SchemaProperty;
  label: SchemaProperty;
  notList: SchemaProperty;
  pseudo: SchemaProperty;
  radical: SchemaProperty;
  ringBondCount: SchemaProperty;
  ringMembership: SchemaProperty;
  ringSize: SchemaProperty;
  substitutionCount: SchemaProperty;
  substitutionQueryMode: SchemaProperty;
  substitutionQueryCount: SchemaProperty;
  unsaturation: SchemaProperty;
  translation: SchemaProperty;
  unsaturatedAtom: SchemaProperty;
}

export const atom: StructSchema<AtomProperties> = {
  get title() {
    return i18n.t('atomProperties.atom');
  },
  type: 'object',
  required: ['label'],
  properties: {
    atomType: localizedEnumNames(
      localizedProperty(
        {
          enum: ['single', 'list', 'pseudo'],
          default: 'single',
        } as ExtendedSchemaProperty,
        'atomProperties.atomType',
        'Atom Type',
      ),
      [
        { key: 'atomProperties.single', defaultValue: 'Single' },
        { key: 'atomProperties.list', defaultValue: 'List' },
        { key: 'atomProperties.special', defaultValue: 'Special' },
      ],
    ) as unknown as SchemaProperty,
    label: localizedInvalidMessage(
      localizedProperty(
        {
          type: 'string', // TODO:should really be enum of elements
          maxLength: 3,
        } as ExtendedSchemaProperty,
        'atomProperties.label',
        'Label',
      ),
      'atomProperties.wrongLabel',
      'Wrong label',
    ) as unknown as SchemaProperty,
    atomList: localizedInvalidMessage(
      localizedProperty(
        {
          type: 'string',
        } as ExtendedSchemaProperty,
        'atomProperties.list',
        'List',
      ),
      'atomProperties.invalidAtomList',
      'Invalid atom list',
    ) as unknown as SchemaProperty,
    notList: localizedProperty(
      {
        type: 'boolean',
        default: false,
      } as ExtendedSchemaProperty,
      'atomProperties.notList',
      'Not list',
    ) as unknown as SchemaProperty,
    pseudo: localizedInvalidMessage(
      localizedProperty(
        {
          type: 'string',
        } as ExtendedSchemaProperty,
        'atomProperties.special',
        'Special',
      ),
      'atomProperties.invalidSpecialAtom',
      'Invalid special atom',
    ) as unknown as SchemaProperty,
    alias: localizedInvalidMessage(
      localizedProperty(
        {
          type: 'string',
        } as ExtendedSchemaProperty,
        'atomProperties.alias',
        'Alias',
      ),
      'atomProperties.leadingTrailingSpacesNotAllowed',
      'Leading and trailing spaces are not allowed',
    ) as unknown as SchemaProperty,
    abnormalValence: localizedEnumNames(
      localizedProperty(
        {
          enum: [false, true],
          default: false,
        } as ExtendedSchemaProperty,
        'atomProperties.abnormalValence',
        'Abnormal valence',
      ),
      [
        {
          key: 'atomProperties.abnormalValenceNotAllowed',
          defaultValue: 'Not allowed',
        },
        {
          key: 'atomProperties.abnormalValenceAllowed',
          defaultValue: 'Allowed',
        },
      ],
    ) as unknown as SchemaProperty,
    charge: localizedInvalidMessage(
      localizedProperty(
        {
          type: 'string',
          pattern: '^([+-]?)(1[0-5]|0|[0-9])([+-]?)$',
          maxLength: 4,
          default: '',
        } as ExtendedSchemaProperty,
        'atomProperties.charge',
        'Charge',
      ),
      'atomProperties.invalidChargeValue',
      'Invalid charge value',
    ) as unknown as SchemaProperty,
    explicitValence: localizedEnumNames(
      localizedProperty(
        {
          enum: [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8],
          default: -1,
        } as ExtendedSchemaProperty,
        'atomProperties.valence',
        'Valence',
      ),
      [
        { key: '', defaultValue: '' },
        { key: '', defaultValue: '0' },
        { key: '', defaultValue: 'I' },
        { key: '', defaultValue: 'II' },
        { key: '', defaultValue: 'III' },
        { key: '', defaultValue: 'IV' },
        { key: '', defaultValue: 'V' },
        { key: '', defaultValue: 'VI' },
        { key: '', defaultValue: 'VII' },
        { key: '', defaultValue: 'VIII' },
      ],
    ) as unknown as SchemaProperty,
    isotope: localizedInvalidMessage(
      localizedProperty(
        {
          type: 'string',
          pattern: '^[0-9]{1,3}$|(^$)',
          default: '',
          maxLength: 3,
        } as ExtendedSchemaProperty,
        'atomProperties.isotope',
        'Isotope (atomic mass)',
      ),
      'atomProperties.invalidIsotopeValue',
      'Invalid isotope value',
    ) as unknown as SchemaProperty,
    isotopicAbundance: localizedEnumNames(
      localizedProperty(
        {
          enum: [0, 1, 2, 3, 4, 5],
          default: 0,
        } as ExtendedSchemaProperty,
        'atomProperties.isotopicAbundance',
        'Isotopic abundance',
      ),
      [
        {
          key: 'atomProperties.isotopicAbundanceUnspecified',
          defaultValue: 'Unspecified',
        },
        { key: 'atomProperties.isotopicAbundanceAny', defaultValue: 'Any' },
        {
          key: 'atomProperties.isotopicAbundanceNatural',
          defaultValue: 'Natural',
        },
        {
          key: 'atomProperties.isotopicAbundanceEnriched',
          defaultValue: 'Enriched',
        },
        {
          key: 'atomProperties.isotopicAbundanceDeficient',
          defaultValue: 'Deficient',
        },
        {
          key: 'atomProperties.isotopicAbundanceNonnatural',
          defaultValue: 'Nonnatural',
        },
      ],
    ) as unknown as SchemaProperty,
    radical: localizedEnumNames(
      localizedProperty(
        {
          enum: [0, 2, 1, 3],
          default: 0,
        } as ExtendedSchemaProperty,
        'atomProperties.radical',
        'Radical',
      ),
      [
        { key: '', defaultValue: '' },
        { key: 'atomProperties.monoradical', defaultValue: 'Monoradical' },
        {
          key: 'atomProperties.diradicalSinglet',
          defaultValue: 'Diradical (singlet)',
        },
        {
          key: 'atomProperties.diradicalTriplet',
          defaultValue: 'Diradical (triplet)',
        },
      ],
    ) as unknown as SchemaProperty,
    cip: localizedProperty(
      {
        type: 'string',
        enum: ['R', 'S', 'r', 's'],
      } as ExtendedSchemaProperty,
      'atomProperties.cip',
      'CIP',
    ) as unknown as SchemaProperty,
    ringBondCount: localizedEnumNames(
      localizedProperty(
        {
          enum: [0, -2, -1, 2, 3, 4, 5, 6, 7, 8, 9],
          default: 0,
        } as ExtendedSchemaProperty,
        'atomProperties.ringBondCount',
        'Ring bond count',
      ),
      [
        { key: '', defaultValue: '' },
        { key: 'atomProperties.asDrawn', defaultValue: 'As drawn' },
        { key: '', defaultValue: '0' },
        { key: '', defaultValue: '2' },
        { key: '', defaultValue: '3' },
        { key: '', defaultValue: '4' },
        { key: '', defaultValue: '5' },
        { key: '', defaultValue: '6' },
        { key: '', defaultValue: '7' },
        { key: '', defaultValue: '8' },
        { key: '', defaultValue: '9' },
      ],
    ) as unknown as SchemaProperty,
    hCount: localizedEnumNames(
      localizedProperty(
        {
          enum: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          default: 0,
        } as ExtendedSchemaProperty,
        'atomProperties.hCount',
        'H count',
      ),
      [
        { key: '', defaultValue: '' },
        { key: '', defaultValue: '0' },
        { key: '', defaultValue: '1' },
        { key: '', defaultValue: '2' },
        { key: '', defaultValue: '3' },
        { key: '', defaultValue: '4' },
        { key: '', defaultValue: '5' },
        { key: '', defaultValue: '6' },
        { key: '', defaultValue: '7' },
        { key: '', defaultValue: '8' },
        { key: '', defaultValue: '9' },
      ],
    ) as unknown as SchemaProperty,
    substitutionCount: localizedEnumNames(
      localizedProperty(
        {
          enum: [0, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9],
          default: 0,
        } as ExtendedSchemaProperty,
        'atomProperties.substitutionCount',
        'Substitution count',
      ),
      [
        { key: '', defaultValue: '' },
        { key: 'atomProperties.asDrawn', defaultValue: 'As drawn' },
        { key: '', defaultValue: '0' },
        { key: '', defaultValue: '1' },
        { key: '', defaultValue: '2' },
        { key: '', defaultValue: '3' },
        { key: '', defaultValue: '4' },
        { key: '', defaultValue: '5' },
        { key: '', defaultValue: '6' },
        { key: '', defaultValue: '7' },
        { key: '', defaultValue: '8' },
        { key: '', defaultValue: '9' },
      ],
    ) as unknown as SchemaProperty,
    substitutionQueryMode: localizedEnumNames(
      localizedProperty(
        {
          enum: [null, 'free-sites', 'up-to', 'exactly'],
          default: null,
        } as ExtendedSchemaProperty,
        'atomProperties.substitutionQueryMode',
        'Substituents',
      ),
      [
        { key: 'atomProperties.substitutionUnspecified', defaultValue: 'Unspecified' },
        { key: 'atomProperties.substitutionFreeSites', defaultValue: 'Free Sites' },
        { key: 'atomProperties.substitutionUpTo', defaultValue: 'Up To' },
        { key: 'atomProperties.substitutionExactly', defaultValue: 'Exactly' },
      ],
    ) as unknown as SchemaProperty,
    substitutionQueryCount: localizedEnumNames(
      localizedProperty(
        {
          enum: [0, 1, 2, 3, 4],
          default: 0,
        } as ExtendedSchemaProperty,
        'atomProperties.substitutionQueryCount',
        'Substituents count',
      ),
      [0, 1, 2, 3, 4].map((value) => ({ key: '', defaultValue: String(value) })),
    ) as unknown as SchemaProperty,
    unsaturatedAtom: localizedProperty(
      {
        type: 'boolean',
        default: false,
      } as ExtendedSchemaProperty,
      'atomProperties.unsaturated',
      'Unsaturated',
    ) as unknown as SchemaProperty,
    unsaturation: localizedEnumNames(
      localizedProperty(
        {
          enum: [null, 'must-be-absent', 'must-be-present'],
          default: null,
        } as ExtendedSchemaProperty,
        'atomProperties.unsaturation',
        'Unsaturation',
      ),
      [
        { key: 'atomProperties.unsaturationUnspecified', defaultValue: 'Unspecified' },
        { key: 'atomProperties.unsaturationAbsent', defaultValue: 'Must be absent' },
        { key: 'atomProperties.unsaturationPresent', defaultValue: 'Must be present' },
      ],
    ) as unknown as SchemaProperty,
    translation: localizedEnumNames(
      localizedProperty(
        {
          enum: [null, 'equal', 'broad', 'narrow', 'any'],
          default: null,
        } as ExtendedSchemaProperty,
        'atomProperties.translation',
        'Translation',
      ),
      [
        { key: 'atomProperties.translationUnspecified', defaultValue: 'Unspecified' },
        { key: 'atomProperties.translationEqual', defaultValue: 'Equal' },
        { key: 'atomProperties.translationBroad', defaultValue: 'Broad' },
        { key: 'atomProperties.translationNarrow', defaultValue: 'Narrow' },
        { key: 'atomProperties.translationAny', defaultValue: 'Any' },
      ],
    ) as unknown as SchemaProperty,
    aromaticity: localizedEnumNames(
      localizedProperty(
        {
          enum: [null, 'aromatic', 'aliphatic'],
          default: 0,
        } as ExtendedSchemaProperty,
        'atomProperties.aromaticity',
        'Aromaticity',
      ),
      [
        { key: '', defaultValue: '' },
        { key: 'atomProperties.aromatic', defaultValue: 'aromatic' },
        { key: 'atomProperties.aliphatic', defaultValue: 'aliphatic' },
      ],
    ) as unknown as SchemaProperty,
    implicitHCount: localizedEnumNames(
      localizedProperty(
        {
          enum: [null, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
          default: 0,
        } as ExtendedSchemaProperty,
        'atomProperties.implicitHCount',
        'Implicit H count',
      ),
      [
        { key: '', defaultValue: '' },
        { key: '', defaultValue: '0' },
        { key: '', defaultValue: '1' },
        { key: '', defaultValue: '2' },
        { key: '', defaultValue: '3' },
        { key: '', defaultValue: '4' },
        { key: '', defaultValue: '5' },
        { key: '', defaultValue: '6' },
        { key: '', defaultValue: '7' },
        { key: '', defaultValue: '8' },
        { key: '', defaultValue: '9' },
      ],
    ) as unknown as SchemaProperty,
    ringMembership: localizedEnumNames(
      localizedProperty(
        {
          enum: [null, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
          default: 0,
        } as ExtendedSchemaProperty,
        'atomProperties.ringMembership',
        'Ring membership',
      ),
      [
        { key: '', defaultValue: '' },
        { key: '', defaultValue: '0' },
        { key: '', defaultValue: '1' },
        { key: '', defaultValue: '2' },
        { key: '', defaultValue: '3' },
        { key: '', defaultValue: '4' },
        { key: '', defaultValue: '5' },
        { key: '', defaultValue: '6' },
        { key: '', defaultValue: '7' },
        { key: '', defaultValue: '8' },
        { key: '', defaultValue: '9' },
      ],
    ) as unknown as SchemaProperty,
    ringSize: localizedEnumNames(
      localizedProperty(
        {
          enum: [null, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
          default: 0,
        } as ExtendedSchemaProperty,
        'atomProperties.ringSize',
        'Ring size',
      ),
      [
        { key: '', defaultValue: '' },
        { key: '', defaultValue: '0' },
        { key: '', defaultValue: '1' },
        { key: '', defaultValue: '2' },
        { key: '', defaultValue: '3' },
        { key: '', defaultValue: '4' },
        { key: '', defaultValue: '5' },
        { key: '', defaultValue: '6' },
        { key: '', defaultValue: '7' },
        { key: '', defaultValue: '8' },
        { key: '', defaultValue: '9' },
      ],
    ) as unknown as SchemaProperty,
    connectivity: localizedEnumNames(
      localizedProperty(
        {
          enum: [null, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
          default: 0,
        } as ExtendedSchemaProperty,
        'atomProperties.connectivity',
        'Connectivity',
      ),
      [
        { key: '', defaultValue: '' },
        { key: '', defaultValue: '0' },
        { key: '', defaultValue: '1' },
        { key: '', defaultValue: '2' },
        { key: '', defaultValue: '3' },
        { key: '', defaultValue: '4' },
        { key: '', defaultValue: '5' },
        { key: '', defaultValue: '6' },
        { key: '', defaultValue: '7' },
        { key: '', defaultValue: '8' },
        { key: '', defaultValue: '9' },
      ],
    ) as unknown as SchemaProperty,
    chirality: localizedEnumNames(
      localizedProperty(
        {
          enum: [null, 'anticlockwise', 'clockwise'],
          default: 0,
        } as ExtendedSchemaProperty,
        'atomProperties.chirality',
        'Chirality',
      ),
      [
        { key: '', defaultValue: '' },
        {
          key: 'atomProperties.anticlockwise',
          defaultValue: 'anticlockwise',
        },
        { key: 'atomProperties.clockwise', defaultValue: 'clockwise' },
      ],
    ) as unknown as SchemaProperty,
    customQuery: localizedInvalidMessage(
      localizedProperty(
        {
          pattern: '[^ ]',
          type: 'string',
        } as ExtendedSchemaProperty,
        'atomProperties.customQuery',
        'Custom Query',
      ),
      'atomProperties.invalidCustomQuery',
      'Invalid custom query',
    ) as unknown as SchemaProperty,
    invRet: localizedEnumNames(
      localizedProperty(
        {
          enum: [0, 1, 2],
          default: 0,
        } as ExtendedSchemaProperty,
        'atomProperties.inversion',
        'Inversion',
      ),
      [
        { key: '', defaultValue: '' },
        { key: 'atomProperties.inverts', defaultValue: 'Inverts' },
        { key: 'atomProperties.retains', defaultValue: 'Retains' },
      ],
    ) as unknown as SchemaProperty,
    exactChangeFlag: localizedProperty(
      {
        type: 'boolean',
        default: false,
      } as ExtendedSchemaProperty,
      'atomProperties.exactChange',
      'Exact change',
    ) as unknown as SchemaProperty,
  },
};

export const rgroupSchema: StructSchema = localizedProperty(
  {
    get title() {
      return i18n.t('rgroup.title');
    },
    type: 'object',
    properties: {
      values: {
        type: 'array',
        items: {
          type: 'string',
          enum: range(1, 33),
          enumNames: range(1, 33).map((item: number) => 'R' + item),
        },
      },
    },
  } as unknown as Record<string, unknown>,
  'rgroup.title',
  'R-Group',
) as unknown as StructSchema;

export const labelEdit: StructSchema = localizedProperty(
  {
    get title() {
      return i18n.t('rgroup.labelEdit');
    },
    type: 'object',
    required: ['label'],
    properties: {
      label: localizedInvalidMessage(
        localizedProperty(
          {
            default: '',
            type: 'string',
          } as ExtendedSchemaProperty,
          'atomProperties.atom',
          'Atom',
        ),
        'atomProperties.wrongLabel',
        'Wrong atom symbol',
      ) as unknown as SchemaProperty,
    },
  } as unknown as Record<string, unknown>,
  'rgroup.labelEdit',
  'Label Edit',
) as unknown as StructSchema;

export const attachmentPoints: StructSchema = {
  get title() {
    return i18n.t('rgroup.attachmentPoints');
  },
  type: 'object',
  properties: {
    primary: localizedProperty(
      {
        type: 'boolean',
      } as ExtendedSchemaProperty,
      'rgroup.primaryAttachmentPoint',
      'Primary attachment point',
    ) as unknown as SchemaProperty,
    secondary: localizedProperty(
      {
        type: 'boolean',
      } as ExtendedSchemaProperty,
      'rgroup.secondaryAttachmentPoint',
      'Secondary attachment point',
    ) as unknown as SchemaProperty,
  },
};

export const bond: StructSchema = {
  get title() {
    return i18n.t('bondProperties.bond');
  },
  type: 'object',
  required: ['type'],
  properties: {
    type: localizedEnumNames(
      localizedProperty(
        {
          enum: [
            '',
            'single',
            'up',
            'down',
            'updown',
            'double',
            'crossed',
            'triple',
            'quadruple',
            'aromatic',
            'any',
            'hydrogen',
            'singledouble',
            'singlearomatic',
            'doublearomatic',
            'dative',
          ],
          default: 'single',
        } as ExtendedSchemaProperty,
        'bondProperties.type',
        'Type',
      ),
      [
        { key: '', defaultValue: '' },
        { key: 'bondProperties.single', defaultValue: 'Single' },
        { key: 'bondProperties.singleUp', defaultValue: 'Single Up' },
        { key: 'bondProperties.singleDown', defaultValue: 'Single Down' },
        {
          key: 'bondProperties.singleUpDown',
          defaultValue: 'Single Up/Down',
        },
        { key: 'bondProperties.double', defaultValue: 'Double' },
        {
          key: 'bondProperties.doubleCisTrans',
          defaultValue: 'Double Cis/Trans',
        },
        { key: 'bondProperties.triple', defaultValue: 'Triple' },
        { key: 'bondProperties.quadruple', defaultValue: 'Quadruple' },
        { key: 'bondProperties.aromatic', defaultValue: 'Aromatic' },
        { key: 'bondProperties.any', defaultValue: 'Any' },
        { key: 'bondProperties.hydrogen', defaultValue: 'Hydrogen' },
        {
          key: 'bondProperties.singleDouble',
          defaultValue: 'Single/Double',
        },
        {
          key: 'bondProperties.singleAromatic',
          defaultValue: 'Single/Aromatic',
        },
        {
          key: 'bondProperties.doubleAromatic',
          defaultValue: 'Double/Aromatic',
        },
        { key: 'bondProperties.dative', defaultValue: 'Dative' },
      ],
    ) as unknown as SchemaProperty,
    display: localizedEnumNames(
      localizedProperty(
        {
          enum: ['plain', 'dotted', 'dashed', 'hashed', 'hashed-wedged', 'hollow-wedged', 'bold'],
          default: 'plain',
        } as ExtendedSchemaProperty,
        'bondProperties.display',
        'Display',
      ),
      [
        { key: 'bondProperties.plain', defaultValue: 'Plain' },
        { key: 'bondProperties.dotted', defaultValue: 'Dotted' },
        { key: 'bondProperties.dashed', defaultValue: 'Dashed' },
        { key: 'bondProperties.hashed', defaultValue: 'Hashed' },
        { key: 'bondProperties.hashedWedge', defaultValue: 'Hashed wedge' },
        { key: 'bondProperties.hollowWedge', defaultValue: 'Hollow wedge' },
        { key: 'bondProperties.bold', defaultValue: 'Bold' },
      ],
    ) as unknown as SchemaProperty,
    doubleBondPosition: localizedEnumNames(
      localizedProperty(
        {
          enum: ['auto', 'left', 'center', 'right'],
          default: 'auto',
        } as ExtendedSchemaProperty,
        'bondProperties.doubleBondPosition',
        'Double bond position',
      ),
      [
        { key: 'bondProperties.automatic', defaultValue: 'Automatic' },
        { key: 'bondProperties.left', defaultValue: 'Left' },
        { key: 'bondProperties.center', defaultValue: 'Center' },
        { key: 'bondProperties.right', defaultValue: 'Right' },
      ],
    ) as unknown as SchemaProperty,
    showQueryIndicator: localizedProperty(
      { type: 'boolean', default: true } as ExtendedSchemaProperty,
      'bondProperties.showQueryIndicator', 'Show query indicator',
    ) as unknown as SchemaProperty,
    showReactionIndicator: localizedProperty(
      { type: 'boolean', default: true } as ExtendedSchemaProperty,
      'bondProperties.showReactionIndicator', 'Show reaction indicator',
    ) as unknown as SchemaProperty,
    topology: localizedEnumNames(
      localizedProperty(
        {
          enum: [null, 0, 1, 2],
          default: 0,
        } as ExtendedSchemaProperty,
        'bondProperties.topology',
        'Topology',
      ),
      [
        { key: '', defaultValue: '' },
        { key: 'bondProperties.either', defaultValue: 'Either' },
        { key: 'bondProperties.ring', defaultValue: 'Ring' },
        { key: 'bondProperties.chain', defaultValue: 'Chain' },
      ],
    ) as unknown as SchemaProperty,
    customQuery: localizedInvalidMessage(
      localizedProperty(
        {
          pattern: '[^ ]',
          type: 'string',
        } as ExtendedSchemaProperty,
        'atomProperties.customQuery',
        'Custom Query',
      ),
      'atomProperties.invalidCustomQuery',
      'Invalid custom query',
    ) as unknown as SchemaProperty,
    center: localizedEnumNames(
      localizedProperty(
        {
          enum: [null, 0, -1, 1, 2, 4, 8, 12], // 5, 9, 13
          default: 0,
        } as ExtendedSchemaProperty,
        'bondProperties.reactingCenter',
        'Reacting Center',
      ),
      [
        { key: '', defaultValue: '' },
        { key: 'bondProperties.unmarked', defaultValue: 'Unmarked' },
        { key: 'bondProperties.notCenter', defaultValue: 'Not center' },
        { key: 'bondProperties.center', defaultValue: 'Center' },
        { key: 'bondProperties.noChange', defaultValue: 'No change' },
        { key: 'bondProperties.madeBroken', defaultValue: 'Made/broken' },
        {
          key: 'bondProperties.orderChanges',
          defaultValue: 'Order changes',
        },
        {
          key: 'bondProperties.madeBrokenAndChanges',
          defaultValue: 'Made/broken and changes',
        },
      ],
    ) as unknown as SchemaProperty,
    cip: localizedProperty(
      {
        type: 'string',
        enum: ['E', 'Z', 'M', 'P'],
      } as ExtendedSchemaProperty,
      'atomProperties.cip',
      'CIP',
    ) as unknown as SchemaProperty,
  },
};

const sgroup: Omit<StructSchema, 'properties'> & {
  oneOf?: Partial<StructSchema>[];
} = {
  get title() {
    return i18n.t('sgroup.sgroup');
  },
  type: 'object',
  required: ['type'],
  oneOf: [
    {
      ...sdataCustomSchema,
    },
    {
      key: 'MUL',
      get title() {
        return i18n.t('sgroup.multipleGroup');
      },
      type: 'object',
      properties: {
        type: { enum: ['MUL'] },
        mul: {
          get title() {
            return i18n.t('sgroup.repeatCount');
          },
          type: 'integer',
          default: 1,
          minimum: 1,
          maximum: 200,
        },
        bracketStyle: {
          get title() { return i18n.t('sgroup.bracketStyle'); },
          enum: ['brackets', 'parentheses', 'braces'],
          get enumNames() { return [i18n.t('sgroup.bracketStyles.brackets'), i18n.t('sgroup.bracketStyles.parentheses'), i18n.t('sgroup.bracketStyles.braces')]; },
          default: 'brackets',
        },
        bracketUsage: {
          get title() { return i18n.t('sgroup.bracketUsage'); },
          enum: ['unspecified', 'parameterizable', 'anypolymer', 'component', 'copolymer', 'alternating', 'block', 'random', 'crosslink', 'generic', 'graft', 'mer', 'mixture-ordered', 'mixture-unordered', 'modification', 'monomer', 'multiple-group', 'sru'],
          get enumNames() { return [i18n.t('sgroup.bracketUsages.unspecified'), i18n.t('sgroup.bracketUsages.parameterizable'), i18n.t('sgroup.bracketUsages.anypolymer'), i18n.t('sgroup.bracketUsages.component'), i18n.t('sgroup.bracketUsages.copolymer'), i18n.t('sgroup.bracketUsages.alternating'), i18n.t('sgroup.bracketUsages.block'), i18n.t('sgroup.bracketUsages.random'), i18n.t('sgroup.bracketUsages.crosslink'), i18n.t('sgroup.bracketUsages.generic'), i18n.t('sgroup.bracketUsages.graft'), i18n.t('sgroup.bracketUsages.mer'), i18n.t('sgroup.bracketUsages.mixtureOrdered'), i18n.t('sgroup.bracketUsages.mixtureUnordered'), i18n.t('sgroup.bracketUsages.modification'), i18n.t('sgroup.bracketUsages.monomer'), i18n.t('sgroup.bracketUsages.multipleGroup'), i18n.t('sgroup.bracketUsages.sru')]; },
          default: 'unspecified',
        },
        flipType: {
          get title() { return i18n.t('sgroup.flipType'); },
          enum: ['unspecified', 'no-flip', 'flip'],
          get enumNames() { return [i18n.t('sgroup.flipTypes.unspecified'), i18n.t('sgroup.flipTypes.noFlip'), i18n.t('sgroup.flipTypes.flip')]; },
          default: 'unspecified',
        },
      },
      required: ['mul'],
    },
    {
      key: 'SRU',
      get title() {
        return i18n.t('sgroup.sruPolymer');
      },
      type: 'object',
      properties: {
        type: { enum: ['SRU'] },
        subscript: {
          get title() {
            return i18n.t('sgroup.polymerLabel');
          },
          type: 'string',
          default: 'n',
          // any string, except empty and including double quotes
          pattern: '^(?!\\s*$)[^"]+$',
          invalidMessage: i18n.t('sgroup.sruSubscriptInvalid'),
        },
        connectivity: {
          get title() {
            return i18n.t('sgroup.repeatPattern');
          },
          enum: ['ht', 'hh', 'eu'],
          get enumNames() { return [i18n.t('sgroup.connectivity.ht'), i18n.t('sgroup.connectivity.hh'), i18n.t('sgroup.connectivity.eu')]; },
          default: 'ht',
        },
        bracketStyle: {
          get title() { return i18n.t('sgroup.bracketStyle'); },
          enum: ['brackets', 'parentheses', 'braces'],
          get enumNames() { return [i18n.t('sgroup.bracketStyles.brackets'), i18n.t('sgroup.bracketStyles.parentheses'), i18n.t('sgroup.bracketStyles.braces')]; },
          default: 'brackets',
        },
        bracketUsage: {
          get title() { return i18n.t('sgroup.bracketUsage'); },
          enum: ['unspecified', 'parameterizable', 'anypolymer', 'component', 'copolymer', 'alternating', 'block', 'random', 'crosslink', 'generic', 'graft', 'mer', 'mixture-ordered', 'mixture-unordered', 'modification', 'monomer', 'multiple-group', 'sru'],
          get enumNames() { return [i18n.t('sgroup.bracketUsages.unspecified'), i18n.t('sgroup.bracketUsages.parameterizable'), i18n.t('sgroup.bracketUsages.anypolymer'), i18n.t('sgroup.bracketUsages.component'), i18n.t('sgroup.bracketUsages.copolymer'), i18n.t('sgroup.bracketUsages.alternating'), i18n.t('sgroup.bracketUsages.block'), i18n.t('sgroup.bracketUsages.random'), i18n.t('sgroup.bracketUsages.crosslink'), i18n.t('sgroup.bracketUsages.generic'), i18n.t('sgroup.bracketUsages.graft'), i18n.t('sgroup.bracketUsages.mer'), i18n.t('sgroup.bracketUsages.mixtureOrdered'), i18n.t('sgroup.bracketUsages.mixtureUnordered'), i18n.t('sgroup.bracketUsages.modification'), i18n.t('sgroup.bracketUsages.monomer'), i18n.t('sgroup.bracketUsages.multipleGroup'), i18n.t('sgroup.bracketUsages.sru')]; },
          default: 'unspecified',
        },
        flipType: {
          get title() { return i18n.t('sgroup.flipType'); },
          enum: ['unspecified', 'no-flip', 'flip'],
          get enumNames() { return [i18n.t('sgroup.flipTypes.unspecified'), i18n.t('sgroup.flipTypes.noFlip'), i18n.t('sgroup.flipTypes.flip')]; },
          default: 'unspecified',
        },
      },
      required: ['subscript', 'connectivity'],
    },
    {
      key: 'COP',
      get title() {
        return i18n.t('sgroup.copolymer');
      },
      type: 'object',
      properties: {
        type: { enum: ['COP'] },
        subtype: {
          get title() {
            return i18n.t('sgroup.subtype');
          },
          enum: ['ran', 'blo', 'alt'],
          get enumNames() { return [i18n.t('sgroup.copolymerSubtypes.ran'), i18n.t('sgroup.copolymerSubtypes.blo'), i18n.t('sgroup.copolymerSubtypes.alt')]; },
        },
        connectivity: {
          get title() {
            return i18n.t('sgroup.repeatPattern');
          },
          enum: ['ht', 'hh', 'eu'],
          get enumNames() { return [i18n.t('sgroup.connectivity.ht'), i18n.t('sgroup.connectivity.hh'), i18n.t('sgroup.connectivity.eu')]; },
          default: 'ht',
        },
        bracketStyle: {
          get title() { return i18n.t('sgroup.bracketStyle'); },
          enum: ['brackets', 'parentheses', 'braces'],
          get enumNames() { return [i18n.t('sgroup.bracketStyles.brackets'), i18n.t('sgroup.bracketStyles.parentheses'), i18n.t('sgroup.bracketStyles.braces')]; },
          default: 'brackets',
        },
        bracketUsage: {
          get title() { return i18n.t('sgroup.bracketUsage'); },
          enum: ['unspecified', 'parameterizable', 'anypolymer', 'component', 'copolymer', 'alternating', 'block', 'random', 'crosslink', 'generic', 'graft', 'mer', 'mixture-ordered', 'mixture-unordered', 'modification', 'monomer', 'multiple-group', 'sru'],
          get enumNames() { return [i18n.t('sgroup.bracketUsages.unspecified'), i18n.t('sgroup.bracketUsages.parameterizable'), i18n.t('sgroup.bracketUsages.anypolymer'), i18n.t('sgroup.bracketUsages.component'), i18n.t('sgroup.bracketUsages.copolymer'), i18n.t('sgroup.bracketUsages.alternating'), i18n.t('sgroup.bracketUsages.block'), i18n.t('sgroup.bracketUsages.random'), i18n.t('sgroup.bracketUsages.crosslink'), i18n.t('sgroup.bracketUsages.generic'), i18n.t('sgroup.bracketUsages.graft'), i18n.t('sgroup.bracketUsages.mer'), i18n.t('sgroup.bracketUsages.mixtureOrdered'), i18n.t('sgroup.bracketUsages.mixtureUnordered'), i18n.t('sgroup.bracketUsages.modification'), i18n.t('sgroup.bracketUsages.monomer'), i18n.t('sgroup.bracketUsages.multipleGroup'), i18n.t('sgroup.bracketUsages.sru')]; },
          default: 'unspecified',
        },
        flipType: {
          get title() { return i18n.t('sgroup.flipType'); },
          enum: ['unspecified', 'no-flip', 'flip'],
          get enumNames() { return [i18n.t('sgroup.flipTypes.unspecified'), i18n.t('sgroup.flipTypes.noFlip'), i18n.t('sgroup.flipTypes.flip')]; },
          default: 'unspecified',
        },
      },
      required: ['connectivity'],
    },
    {
      key: 'SUP',
      get title() {
        return i18n.t('sgroup.superatom');
      },
      type: 'object',
      properties: {
        type: { enum: ['SUP'] },
        name: {
          get title() {
            return i18n.t('sgroup.name');
          },
          type: 'string',
          default: '',
          minLength: 1,
          invalidMessage: i18n.t('sgroup.superatomNameRequired'),
        },
        bracketStyle: {
          get title() { return i18n.t('sgroup.bracketStyle'); },
          enum: ['brackets', 'parentheses', 'braces'],
          get enumNames() { return [i18n.t('sgroup.bracketStyles.brackets'), i18n.t('sgroup.bracketStyles.parentheses'), i18n.t('sgroup.bracketStyles.braces')]; },
          default: 'brackets',
        },
        bracketUsage: {
          get title() { return i18n.t('sgroup.bracketUsage'); },
          enum: ['unspecified', 'parameterizable', 'anypolymer', 'component', 'copolymer', 'alternating', 'block', 'random', 'crosslink', 'generic', 'graft', 'mer', 'mixture-ordered', 'mixture-unordered', 'modification', 'monomer', 'multiple-group', 'sru'],
          get enumNames() { return [i18n.t('sgroup.bracketUsages.unspecified'), i18n.t('sgroup.bracketUsages.parameterizable'), i18n.t('sgroup.bracketUsages.anypolymer'), i18n.t('sgroup.bracketUsages.component'), i18n.t('sgroup.bracketUsages.copolymer'), i18n.t('sgroup.bracketUsages.alternating'), i18n.t('sgroup.bracketUsages.block'), i18n.t('sgroup.bracketUsages.random'), i18n.t('sgroup.bracketUsages.crosslink'), i18n.t('sgroup.bracketUsages.generic'), i18n.t('sgroup.bracketUsages.graft'), i18n.t('sgroup.bracketUsages.mer'), i18n.t('sgroup.bracketUsages.mixtureOrdered'), i18n.t('sgroup.bracketUsages.mixtureUnordered'), i18n.t('sgroup.bracketUsages.modification'), i18n.t('sgroup.bracketUsages.monomer'), i18n.t('sgroup.bracketUsages.multipleGroup'), i18n.t('sgroup.bracketUsages.sru')]; },
          default: 'unspecified',
        },
        flipType: {
          get title() { return i18n.t('sgroup.flipType'); },
          enum: ['unspecified', 'no-flip', 'flip'],
          get enumNames() { return [i18n.t('sgroup.flipTypes.unspecified'), i18n.t('sgroup.flipTypes.noFlip'), i18n.t('sgroup.flipTypes.flip')]; },
          default: 'unspecified',
        },
      },
      required: ['name'],
    },
    {
      key: 'queryComponent',
      get title() {
        return i18n.t('sgroup.queryComponent');
      },
      type: 'object',
      properties: {
        type: { enum: ['queryComponent'] },
      },
    },
    {
      key: 'nucleotideComponent',
      get title() {
        return i18n.t('sgroup.nucleotideComponent');
      },
      type: 'object',
      properties: {
        type: { enum: ['nucleotideComponent'] },
        class: {
          get title() {
            return i18n.t('sgroup.component');
          },
          enum: ['SUGAR', 'BASE', 'PHOSPHATE'],
          enumNames: ['Sugar', 'Base', 'Phosphate'],
          default: 'Sugar',
        },
      },
      required: ['class'],
    },
  ],
};

export const sgroupMap: Record<string, StructSchema> = mapOf(sgroup, 'type');

export const rgroupLogic: StructSchema = localizedProperty(
  {
    get title() {
      return i18n.t('rgroup.title');
    },
    type: 'object',
    properties: {
      range: localizedInvalidMessage(
        localizedProperty(
          {
            type: 'string',
            maxLength: 50,
          } as ExtendedSchemaProperty,
          'rgroup.occurrence',
          'Occurrence',
        ),
        'rgroup.wrongValue',
        'Wrong value',
      ) as unknown as SchemaProperty,
      resth: localizedProperty(
        {
          type: 'boolean',
        } as ExtendedSchemaProperty,
        'rgroup.resth',
        'RestH',
      ) as unknown as SchemaProperty,
      ifthen: localizedProperty(
        {
          type: 'integer',
          minimum: 0,
        } as ExtendedSchemaProperty,
        'rgroup.condition',
        'Condition',
      ) as unknown as SchemaProperty,
    },
  } as unknown as Record<string, unknown>,
  'rgroup.logicCondition',
  'R-Group',
) as unknown as StructSchema;

export const textSchema: StructSchema = {
  get title() {
    return i18n.t('dialog.textEdit');
  },
  type: 'object',
  required: ['label'],
  properties: {
    label: {
      default: '',
      type: 'string',
    },
  },
};

export const attachSchema: StructSchema = {
  get title() {
    return i18n.t('templates.templateEdit');
  },
  type: 'object',
  required: ['name'],
  properties: {
    name: localizedInvalidMessage(
      localizedProperty(
        {
          type: 'string',
          minLength: 1,
          maxLength: 128,
        } as ExtendedSchemaProperty,
        'templates.moleculeName',
        'Molecule name',
      ),
      'templates.invalidTemplateName',
      'Template must have a unique non-empty name and no more than 128 symbols in length',
    ) as unknown as SchemaProperty,
  },
};
