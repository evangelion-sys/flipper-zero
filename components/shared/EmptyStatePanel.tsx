import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyStatePanelProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}

export function EmptyStatePanel({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
}: EmptyStatePanelProps) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-background/50 p-6 flex flex-col items-start justify-between gap-4">
      <div className="space-y-2">
        <div className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-muted-foreground">
          {icon}
        </div>
        <h3 className="font-display text-sm font-semibold text-foreground">{title}</h3>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-md">
          {description}
        </p>
      </div>

      {actionLabel && actionHref && (
        <Button asChild variant="outline" size="sm">
          <Link href={actionHref}>
            <span>{actionLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      )}
    </div>
  );
}
