import React from 'react';

interface EnvironmentHeaderProps {
  title: string;
  description: string;
  kicker?: string;
  statusText?: string;
  actions?: React.ReactNode;
}

export function EnvironmentHeader({
  title,
  description,
  kicker,
  statusText,
  actions,
}: EnvironmentHeaderProps) {
  return (
    <div className="flex flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
      <div className="space-y-2 max-w-3xl">
        {(kicker || statusText) && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {kicker && <span>{kicker}</span>}
            {kicker && statusText && <span aria-hidden="true">·</span>}
            {statusText && <span className="font-mono text-emerald-400">{statusText}</span>}
          </div>
        )}
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>}
    </div>
  );
}
