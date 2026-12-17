import { getCollection, type CollectionEntry } from 'astro:content';
import { TIERS, TOPICS_PER_WEEK, type Tier } from '../data/curriculum';

export type Topic = CollectionEntry<'topics'>;

export async function getTopics(): Promise<Topic[]> {
  const all = await getCollection('topics');
  return all.sort((a, b) => a.data.order - b.data.order);
}

export function groupByTier(topics: Topic[]) {
  return (Object.keys(TIERS) as Tier[]).map((tier) => {
    const inTier = topics.filter((t) => t.data.tier === tier);
    const areas: { area: string; topics: Topic[] }[] = [];
    for (const t of inTier) {
      let g = areas.find((a) => a.area === t.data.area);
      if (!g) areas.push((g = { area: t.data.area, topics: [] }));
      g.topics.push(t);
    }
    return { tier, meta: TIERS[tier], topics: inTier, areas };
  });
}

export function weeks(topics: Topic[]) {
  const out: Topic[][] = [];
  for (let i = 0; i < topics.length; i += TOPICS_PER_WEEK) out.push(topics.slice(i, i + TOPICS_PER_WEEK));
  return out;
}

/** Count the <Problem> blocks in a topic body so progress can show "x / n solved". */
export function countProblems(t: Topic): number {
  return (t.body?.match(/<Problem\b/g) || []).length;
}
