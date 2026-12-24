import { getCollection, type CollectionEntry } from 'astro:content';
import type { DivisionId } from './divisions';
export type Work = CollectionEntry<'work'>;
export const allWork = async () => (await getCollection('work')).sort((a, b) => a.data.order - b.data.order);
export const inDivision = (all: Work[], id: DivisionId) => all.filter((w) => w.data.division === id || w.data.alsoIn.includes(id));
/** The caption for a project, chosen for the division it is shown in. */
export const goalIn = (w: Work, id: string) => (id !== w.data.division && w.data.alsoGoal) || w.data.goal;
export const workPath = (w: Work) => `${w.data.division}/${w.id}/`;
export const statusLabel = { complete: 'Complete', preliminary: 'Preliminary study', planned: 'In preparation' } as const;
