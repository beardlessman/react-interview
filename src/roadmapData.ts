import { parseQuestionsMarkdown, type QuestionItem } from './parseQuestions';

export type RoadmapLocale = 'en' | 'ru';
export type RoadmapDifficulty = 'easy' | 'medium';

export type RoadmapGroup = {
  difficulty: RoadmapDifficulty;
  items: QuestionItem[];
  translations: QuestionItem[];
};

export type RoadmapCategory = {
  id: string;
  order: number;
  title: string;
  groups: RoadmapGroup[];
};

const DIFFICULTIES: RoadmapDifficulty[] = ['easy', 'medium'];

const roadmapModules = import.meta.glob('../data/roadmap/*/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

const filePattern = /\/(\d+)-([^/]+)\/(easy|medium)_(en|ru)\.md$/;

type Bucket = {
  id: string;
  order: number;
  titles: Partial<Record<RoadmapLocale, string>>;
  items: Record<RoadmapLocale, Record<RoadmapDifficulty, QuestionItem[]>>;
};

function emptyItems(): Bucket['items'] {
  return {
    en: { easy: [], medium: [] },
    ru: { easy: [], medium: [] },
  };
}

function stripDifficulty(title: string) {
  return title.replace(/\s+[—–-]\s+.+$/, '').trim();
}

function isLocale(value: string): value is RoadmapLocale {
  return value === 'en' || value === 'ru';
}

function isDifficulty(value: string): value is RoadmapDifficulty {
  return value === 'easy' || value === 'medium';
}

function collectBuckets() {
  const buckets = new Map<string, Bucket>();

  for (const [path, markdown] of Object.entries(roadmapModules)) {
    const match = path.match(filePattern);
    if (!match) continue;

    const [, orderText, slug, difficultyText, localeText] = match;
    if (!isDifficulty(difficultyText) || !isLocale(localeText)) continue;

    const id = `${orderText}-${slug}`;
    const bucket = buckets.get(id) ?? {
      id,
      order: Number(orderText),
      titles: {},
      items: emptyItems(),
    };

    const parsed = parseQuestionsMarkdown(markdown);
    bucket.items[localeText][difficultyText] = parsed.sections.flatMap((section) => section.items);
    bucket.titles[localeText] ??= stripDifficulty(parsed.title);
    buckets.set(id, bucket);
  }

  return [...buckets.values()].sort((a, b) => a.order - b.order);
}

const buckets = collectBuckets();

export function loadRoadmap(locale: RoadmapLocale): RoadmapCategory[] {
  const other: RoadmapLocale = locale === 'en' ? 'ru' : 'en';

  return buckets
    .map((bucket) => ({
      id: bucket.id,
      order: bucket.order,
      title: bucket.titles[locale] || bucket.titles[other] || bucket.id,
      groups: DIFFICULTIES.map((difficulty) => ({
        difficulty,
        items: bucket.items[locale][difficulty],
        translations: bucket.items[other][difficulty],
      })).filter((group) => group.items.length > 0),
    }))
    .filter((category) => category.groups.length > 0);
}
