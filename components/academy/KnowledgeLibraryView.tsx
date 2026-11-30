'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bookmark, BookmarkCheck, ExternalLink, Search } from 'lucide-react';
import {
  KNOWLEDGE_ARTICLES,
  KNOWLEDGE_CATEGORIES,
  searchKnowledgeArticles,
} from '@/core/academy/knowledgeLibrary';
import type { KnowledgeCategory } from '@/core/academy/types';
import { useAcademyStore } from '@/stores/useAcademyStore';
import { Button } from '@/components/ui/button';

export function KnowledgeLibraryView({
  initialCategory,
}: {
  initialCategory?: KnowledgeCategory | 'all';
}) {
  const progress = useAcademyStore((s) => s.progress);
  const toggleBookmarkArticle = useAcademyStore((s) => s.toggleBookmarkArticle);
  const recordViewedArticle = useAcademyStore((s) => s.recordViewedArticle);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<KnowledgeCategory | 'all'>(
    initialCategory ?? 'all',
  );
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [activeArticleId, setActiveArticleId] = useState<string | null>(null);

  const openArticle = (id: string) => {
    setActiveArticleId(id);
    recordViewedArticle(id);
  };

  const activeArticle = activeArticleId
    ? KNOWLEDGE_ARTICLES.find((a) => a.id === activeArticleId)
    : undefined;

  if (activeArticle) {
    const isBookmarked = progress.bookmarkedArticleIds.includes(activeArticle.id);
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveArticleId(null)}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Knowledge Library</span>
          </button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => toggleBookmarkArticle(activeArticle.id)}
          >
            {isBookmarked ? (
              <BookmarkCheck className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
            <span>{isBookmarked ? 'Bookmarked' : 'Bookmark Article'}</span>
          </Button>
        </div>

        <article className="rounded-lg border border-border bg-card p-6 space-y-5">
          <header className="space-y-1.5 border-b border-border pb-4">
            <div className="text-xs font-mono text-emerald-400">
              {activeArticle.category} · {activeArticle.difficulty} · ~
              {activeArticle.estimatedMinutes} min est.
            </div>
            <h2 className="font-display text-2xl font-semibold text-foreground">
              {activeArticle.title}
            </h2>
            <p className="text-sm text-muted-foreground">{activeArticle.summary}</p>
          </header>

          {activeArticle.sections.map((sec) => (
            <section key={sec.heading} className="space-y-1.5">
              <h3 className="font-display text-base font-semibold text-foreground">
                {sec.heading}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">{sec.body}</p>
            </section>
          ))}

          <section className="space-y-2 border-t border-border pt-4">
            <h3 className="text-xs font-mono uppercase text-muted-foreground">Glossary</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {activeArticle.glossary.map((g) => (
                <div key={g.term} className="rounded border border-border bg-background/60 p-3 text-xs">
                  <div className="font-mono font-semibold text-foreground">{g.term}</div>
                  <div className="text-muted-foreground mt-1">{g.definition}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 border-t border-border pt-4 text-xs">
            <div className="space-y-1.5">
              <div className="font-mono uppercase text-muted-foreground">Related Simulator Labs</div>
              <div className="flex flex-wrap gap-2">
                {activeArticle.relatedLabRoutes.map((route) => (
                  <Link
                    key={route.href}
                    href={route.href}
                    className="inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1 text-emerald-400 hover:border-emerald-500/50"
                  >
                    <span>{route.label}</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="font-mono uppercase text-muted-foreground">
                Verified External Specifications
              </div>
              <ul className="space-y-1">
                {activeArticle.references.map((ref) => (
                  <li key={ref.url}>
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sky-300 hover:underline"
                    >
                      <span>{ref.title}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </article>
      </div>
    );
  }

  const results = searchKnowledgeArticles({ query, category }).filter((a) =>
    onlyBookmarked ? progress.bookmarkedArticleIds.includes(a.id) : true,
  );

  const recentArticles = progress.recentlyViewedArticleIds
    .map((id) => KNOWLEDGE_ARTICLES.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-foreground">
            Technical Knowledge Library
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Searchable engineering reference spanning all 12 hardware, protocol, Linux, and security disciplines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-2" />
            <input
              aria-label="Search Knowledge Library"
              type="search"
              placeholder="Search topics or glossary..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="rounded border border-border bg-card pl-8 pr-2.5 py-1.5 text-foreground"
            />
          </div>
          <select
            aria-label="Filter Library Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as KnowledgeCategory | 'all')}
            className="rounded border border-border bg-card px-2.5 py-1.5 text-foreground"
          >
            <option value="all">All 12 Categories</option>
            {KNOWLEDGE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setOnlyBookmarked((b) => !b)}
            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 cursor-pointer ${
              onlyBookmarked
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                : 'border-border bg-card text-muted-foreground'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span>Bookmarked ({progress.bookmarkedArticleIds.length})</span>
          </button>
        </div>
      </div>

      {recentArticles.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-4 space-y-2">
          <div className="text-xs font-mono text-muted-foreground">Recently Viewed Articles</div>
          <div className="flex flex-wrap gap-2">
            {recentArticles.slice(0, 5).map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => openArticle(art.id)}
                className="rounded border border-border bg-background px-2.5 py-1 text-xs text-slate-200 hover:border-emerald-500/50 cursor-pointer"
              >
                {art.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {results.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-6 text-xs text-muted-foreground">
          No articles match your current search or filter criteria.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {results.map((article) => {
            const bookmarked = progress.bookmarkedArticleIds.includes(article.id);
            return (
              <div
                key={article.id}
                className="rounded-lg border border-border bg-card p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-emerald-400">{article.category}</span>
                    <button
                      type="button"
                      aria-label={bookmarked ? `Remove bookmark ${article.title}` : `Bookmark ${article.title}`}
                      onClick={() => toggleBookmarkArticle(article.id)}
                      className="text-muted-foreground hover:text-emerald-400 cursor-pointer"
                    >
                      {bookmarked ? (
                        <BookmarkCheck className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <h3 className="font-display text-base font-semibold text-foreground">
                    {article.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {article.summary}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                  <span className="font-mono text-muted-foreground">
                    {article.difficulty} · ~{article.estimatedMinutes} min est.
                  </span>
                  <Button size="sm" variant="secondary" onClick={() => openArticle(article.id)}>
                    <span>Read Article</span>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
