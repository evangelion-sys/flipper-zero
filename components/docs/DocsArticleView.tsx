import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Info,
  ShieldCheck,
} from 'lucide-react';
import type { DocArticle, DocBlock } from '@/core/docs/types';

function renderBlock(block: DocBlock, idx: number) {
  if (block.type === 'prose') {
    return (
      <div key={idx} className="space-y-3 text-sm text-muted-foreground leading-relaxed">
        {block.paragraphs.map((p, pIdx) => (
          <p key={pIdx}>{p}</p>
        ))}
      </div>
    );
  }

  if (block.type === 'list') {
    const ListTag = block.ordered ? 'ol' : 'ul';
    return (
      <ListTag
        key={idx}
        className={`space-y-2 text-sm text-muted-foreground pl-5 leading-relaxed ${
          block.ordered ? 'list-decimal' : 'list-disc'
        }`}
      >
        {block.items.map((item, itemIdx) => (
          <li key={itemIdx}>
            {item.label && <strong className="text-foreground">{item.label}: </strong>}
            <span>{item.text}</span>
          </li>
        ))}
      </ListTag>
    );
  }

  if (block.type === 'code') {
    return (
      <div key={idx} className="rounded-lg border border-border bg-[#070A0E] overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-4 py-2 text-[11px] font-mono text-slate-400">
          <span>{block.caption ?? 'Reference snippet'}</span>
          <span className="uppercase">{block.language}</span>
        </div>
        <pre className="p-4 overflow-x-auto text-xs font-mono text-slate-200 leading-relaxed">
          <code>{block.code}</code>
        </pre>
      </div>
    );
  }

  if (block.type === 'table') {
    return (
      <div key={idx} className="rounded-lg border border-border overflow-hidden">
        {block.caption && (
          <div className="border-b border-border bg-card/80 px-4 py-2 text-xs font-mono text-muted-foreground">
            {block.caption}
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-card">
                {block.headers.map((header) => (
                  <th
                    key={header}
                    className="px-4 py-2.5 font-mono font-medium text-foreground whitespace-nowrap"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-background/60">
              {block.rows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-card/40">
                  {row.map((cell, cellIdx) => (
                    <td
                      key={cellIdx}
                      className={`px-4 py-2.5 leading-relaxed ${
                        cellIdx === 0
                          ? 'font-mono text-emerald-300 whitespace-nowrap'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const toneStyles =
    block.tone === 'safety'
      ? {
          wrap: 'border-emerald-500/30 bg-emerald-500/5',
          icon: <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />,
          labelColor: 'text-emerald-300',
        }
      : block.tone === 'provisional'
        ? {
            wrap: 'border-amber-500/30 bg-amber-500/5',
            icon: <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />,
            labelColor: 'text-amber-300',
          }
        : {
            wrap: 'border-border bg-card',
            icon: <Info className="h-4 w-4 text-slate-300 shrink-0" />,
            labelColor: 'text-foreground',
          };

  return (
    <div key={idx} className={`rounded-lg border p-4 space-y-1.5 ${toneStyles.wrap}`}>
      <div className={`flex items-center gap-2 text-xs font-medium ${toneStyles.labelColor}`}>
        {toneStyles.icon}
        <span>{block.title}</span>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">{block.text}</p>
    </div>
  );
}

export function DocsArticleView({
  article,
  prev,
  next,
}: {
  article: DocArticle;
  prev: DocArticle | null;
  next: DocArticle | null;
}) {
  return (
    <article className="space-y-10">
      <header className="space-y-3 border-b border-border pb-6">
        <div className="font-mono text-xs text-emerald-400 uppercase tracking-wider">
          {article.category}
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
          {article.title}
        </h1>
        <p className="text-base text-muted-foreground leading-relaxed">{article.description}</p>
      </header>

      <div className="space-y-10">
        {article.sections.map((section) => (
          <section key={section.id} id={section.id} className="space-y-4 scroll-mt-24">
            <h2 className="font-display text-xl font-semibold text-foreground">
              {section.heading}
            </h2>
            <div className="space-y-4">
              {section.blocks.map((block, idx) => renderBlock(block, idx))}
            </div>
          </section>
        ))}
      </div>

      {/* Related Simulator Routes */}
      {article.relatedRoutes.length > 0 && (
        <section className="rounded-lg border border-border bg-card p-5 space-y-3">
          <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Related Workspace Views
          </div>
          <div className="flex flex-wrap gap-2.5">
            {article.relatedRoutes.map((route) => (
              <Link
                key={route.href}
                href={route.href}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-emerald-500/40 hover:text-emerald-300 transition-colors"
              >
                <span>{route.label}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Prev / Next Navigation */}
      <nav
        aria-label="Documentation pagination"
        className="grid gap-4 sm:grid-cols-2 border-t border-border pt-6"
      >
        {prev ? (
          <Link
            href={prev.href}
            className="rounded-lg border border-border bg-card p-4 hover:border-slate-700 transition-colors"
          >
            <div className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
              <ArrowLeft className="h-3 w-3" />
              <span>Previous</span>
            </div>
            <div className="mt-1 text-sm font-medium text-foreground">{prev.title}</div>
          </Link>
        ) : (
          <div />
        )}

        {next && (
          <Link
            href={next.href}
            className="rounded-lg border border-border bg-card p-4 text-right hover:border-slate-700 transition-colors"
          >
            <div className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
              <span>Next</span>
              <ArrowRight className="h-3 w-3" />
            </div>
            <div className="mt-1 text-sm font-medium text-foreground">{next.title}</div>
          </Link>
        )}
      </nav>
    </article>
  );
}
