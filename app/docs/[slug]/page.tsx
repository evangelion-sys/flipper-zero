import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildPublicMetadata } from '@/config/site';
import { DOC_ARTICLES, getAdjacentDocs, getDocBySlug } from '@/core/docs/catalog';
import { DocsArticleView } from '@/components/docs/DocsArticleView';
import { DocsShell } from '@/components/docs/DocsShell';

export const dynamicParams = false;

export function generateStaticParams() {
  return DOC_ARTICLES.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getDocBySlug(slug);
  if (!article) {
    return buildPublicMetadata({
      title: 'Documentation Not Found',
      description: 'Requested FLIPPER LAB documentation guide was not found.',
      path: `/docs/${slug}`,
    });
  }

  return buildPublicMetadata({
    title: `${article.title} — Documentation`,
    description: article.description,
    path: article.href,
  });
}

export default async function DocTopicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getDocBySlug(slug);
  if (!article) {
    notFound();
  }

  const { prev, next } = getAdjacentDocs(article.slug);

  return (
    <DocsShell
      currentSlug={article.slug}
      currentTitle={article.shortTitle}
      sections={article.sections}
    >
      <DocsArticleView article={article} prev={prev} next={next} />
    </DocsShell>
  );
}
