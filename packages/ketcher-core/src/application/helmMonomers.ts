import monomersDataRaw from './editor/data/monomers.ket';
import { parseMonomersLibrary } from './editor/helpers';
import { monomerFactory } from './editor/operations/monomer/monomerFactory';
import { KetSerializer } from 'domain/serializers';
import type { Struct } from 'domain/entities/struct';
import type { MonomerItemType } from 'domain/types/monomers';

/**
 * Host-facing description of one built-in HELM monomer template.
 *
 * Aliases are not unique in the built-in library (for example `A` is both
 * Adenine and Alanine), so `key` is the only stable identifier. It is the
 * template id (`A___Alanine`) whenever the template provides one.
 */
export interface HelmMonomerInfo {
  key: string;
  alias: string;
  name: string;
  fullName: string;
  className: string;
  monomerType: string;
  naturalAnalog?: string;
}

interface HelmMonomerEntry {
  info: HelmMonomerInfo;
  item: MonomerItemType;
}

interface HelmMonomerIndex {
  entries: HelmMonomerEntry[];
  byKey: Map<string, HelmMonomerEntry>;
  byAlias: Map<string, HelmMonomerEntry[]>;
}

const DEFAULT_CLASS_NAME = 'CHEM';
const DEFAULT_MONOMER_TYPE = 'CHEM';

let cachedIndex: HelmMonomerIndex | null = null;

function normalize(value: string | undefined | null): string {
  return typeof value === 'string' ? value.trim() : '';
}

function compareStrings(first: string, second: string): number {
  if (first === second) return 0;
  return first < second ? -1 : 1;
}

function buildIndex(): HelmMonomerIndex {
  // Parsing thousands of templates is expensive, so it only happens on the
  // first catalog lookup and the result is cached for the whole session.
  // The macro editor normally installs this factory in its constructor; the
  // ChemDraw workbench asks for the catalog before that editor is mounted.
  KetSerializer.setMonomerFactory(monomerFactory);
  const { monomersLibrary } = parseMonomersLibrary(monomersDataRaw);
  const items = monomersLibrary as unknown as MonomerItemType[];
  const entries: HelmMonomerEntry[] = [];
  const usedKeys = new Set<string>();

  items.forEach((item, templateIndex) => {
    if (!item || item.isAmbiguous || !item.props || !item.struct) {
      return;
    }

    const { props, struct } = item;
    if (
      props.hidden ||
      props.unresolved ||
      !struct.atoms ||
      struct.atoms.size === 0
    ) {
      return;
    }

    const alias =
      normalize(props.aliasHELM) ||
      normalize(props.aliasBILN) ||
      normalize(props.Name);
    if (!alias) {
      return;
    }

    const className = normalize(props.MonomerClass) || DEFAULT_CLASS_NAME;
    const monomerType = normalize(props.MonomerType) || DEFAULT_MONOMER_TYPE;
    const name = normalize(props.MonomerName) || alias;
    const fullName =
      normalize(props.MonomerFullName) || normalize(props.Name) || name;
    const naturalAnalog =
      normalize(props.MonomerNaturalAnalogThreeLettersCode) ||
      normalize(props.MonomerNaturalAnalogCode) ||
      undefined;

    const providedKey = normalize(props.id);
    const baseKey = providedKey || `${className}::${alias}::${templateIndex}`;
    let key = baseKey;
    let duplicateIndex = 2;
    while (usedKeys.has(key.toLowerCase())) {
      key = `${baseKey}::${duplicateIndex}`;
      duplicateIndex += 1;
    }
    usedKeys.add(key.toLowerCase());

    entries.push({
      info: {
        key,
        alias,
        name,
        fullName,
        className,
        monomerType,
        naturalAnalog,
      },
      item,
    });
  });

  entries.sort(
    (first, second) =>
      compareStrings(
        first.info.className.toLowerCase(),
        second.info.className.toLowerCase(),
      ) ||
      compareStrings(
        first.info.alias.toLowerCase(),
        second.info.alias.toLowerCase(),
      ) ||
      compareStrings(first.info.key, second.info.key),
  );

  const byKey = new Map<string, HelmMonomerEntry>();
  const byAlias = new Map<string, HelmMonomerEntry[]>();
  entries.forEach((entry) => {
    byKey.set(entry.info.key.toLowerCase(), entry);

    const aliasKey = entry.info.alias.toLowerCase();
    const aliasBucket = byAlias.get(aliasKey);
    if (aliasBucket) {
      aliasBucket.push(entry);
    } else {
      byAlias.set(aliasKey, [entry]);
    }
  });

  return { entries, byKey, byAlias };
}

function getIndex(): HelmMonomerIndex {
  if (!cachedIndex) {
    cachedIndex = buildIndex();
  }
  return cachedIndex;
}

/**
 * Returns the built-in HELM monomer catalog sorted by class, alias and key.
 * Entries that only exist as ambiguous template variants are not included.
 */
export function listHelmMonomers(): HelmMonomerInfo[] {
  return getIndex().entries.map(({ info }) => ({ ...info }));
}

/**
 * Resolves a monomer by unique key first, then by alias.
 *
 * A lookup by alias only succeeds when it is unambiguous; an optional class
 * name (e.g. `AminoAcid`) narrows an alias shared across classes. The returned
 * struct is a clone so callers cannot mutate the cached library.
 */
export function resolveHelmMonomer(
  keyOrAlias: string,
  className?: string,
): { info: HelmMonomerInfo; struct: Struct } | null {
  const query = normalize(keyOrAlias).toLowerCase();
  if (!query) {
    return null;
  }

  const index = getIndex();
  const keyMatch = index.byKey.get(query);
  let matches: HelmMonomerEntry[];

  if (keyMatch) {
    matches = [keyMatch];
  } else {
    matches = index.byAlias.get(query) ?? [];
    const normalizedClassName = normalize(className).toLowerCase();
    if (normalizedClassName) {
      matches = matches.filter(
        (entry) =>
          entry.info.className.toLowerCase() === normalizedClassName,
      );
    }
  }

  if (matches.length !== 1) {
    return null;
  }

  const [entry] = matches;
  return {
    info: { ...entry.info },
    struct: entry.item.struct.clone(),
  };
}
