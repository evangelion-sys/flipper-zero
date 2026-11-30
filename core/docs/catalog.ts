import { HARDWARE_AND_LABS_DOCS } from '@/core/docs/sections/hardwareAndLabs';
import { ORIENTATION_AND_ARCH_DOCS } from '@/core/docs/sections/orientationAndArch';
import { OS_NETWORK_ACADEMY_DOCS } from '@/core/docs/sections/osNetworkAcademy';
import type { DocArticle, DocCategory, DocSlug } from '@/core/docs/types';

export const DOC_ARTICLES: readonly DocArticle[] = [
  ...ORIENTATION_AND_ARCH_DOCS,
  ...HARDWARE_AND_LABS_DOCS,
  ...OS_NETWORK_ACADEMY_DOCS,
];

export const DOC_CATEGORIES: readonly DocCategory[] = [
  'Orientation',
  'Platform Architecture',
  'Hardware & Labs',
  'OS & Networking',
  'Learning & Extensibility',
];

export function getDocBySlug(slug: string): DocArticle | null {
  return DOC_ARTICLES.find((doc) => doc.slug === slug) ?? null;
}

export function getAdjacentDocs(slug: DocSlug): {
  prev: DocArticle | null;
  next: DocArticle | null;
} {
  const index = DOC_ARTICLES.findIndex((doc) => doc.slug === slug);
  if (index === -1) return { prev: null, next: null };
  return {
    prev: index > 0 ? DOC_ARTICLES[index - 1] : null,
    next: index < DOC_ARTICLES.length - 1 ? DOC_ARTICLES[index + 1] : null,
  };
}

export function searchDocArticles(query: string): DocArticle[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [...DOC_ARTICLES];

  return DOC_ARTICLES.filter((doc) => {
    const haystack = [
      doc.title,
      doc.shortTitle,
      doc.category,
      doc.description,
      ...doc.keywords,
      ...doc.sections.map((section) => section.heading),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(trimmed);
  });
}
