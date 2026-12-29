import { getCollection, type CollectionEntry } from 'astro:content';
import { division, divisionIds, type DivisionId } from './divisions';
export type Work = CollectionEntry<'work'>;
/** Catalogue number, for example 02.01. */
export const number = (w: Work) => `${division(w.data.division).number}.${String(w.data.entry).padStart(2, '0')}`;
/** Every project in catalogue order. The build stops if two projects claim the same number. */
export const allWork = async () => {
  const all = (await getCollection('work')).sort((a, b) => divisionIds.indexOf(a.data.division) - divisionIds.indexOf(b.data.division) || a.data.entry - b.data.entry);
  all.forEach((w, i) => {
    if (i && number(w) === number(all[i - 1])) throw new Error(`Catalogue number ${number(w)} is used by both ${all[i - 1].id} and ${w.id}. Change "entry" in one of them.`);
  });
  return all;
};
export const inDivision = (all: Work[], id: DivisionId) => all.filter((w) => w.data.division === id);
/** Projects filed elsewhere that also belong to this division. */
export const crossListed = (all: Work[], id: DivisionId) => all.filter((w) => w.data.alsoIn.includes(id));
export const workPath = (w: Work) => `${w.data.division}/${w.id}/`;
export const statusLabel = { complete: 'Complete', preliminary: 'Preliminary study', active: 'Live, in development', planned: 'In preparation' } as const;
