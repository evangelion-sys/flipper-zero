'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('FLIPPER LAB route error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-lg border border-border bg-card p-8 space-y-5">
        <div className="space-y-2">
          <div className="text-xs font-mono text-red-400">Runtime Boundary</div>
          <h1 className="font-display text-2xl font-semibold text-foreground">
            Interface Recovery Required
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            An unexpected rendering error occurred inside this laboratory view. You can retry the
            current route or return safely to the dashboard.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            <span>Retry View</span>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard">Return to Dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
