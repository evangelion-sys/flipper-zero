'use client';

import React from 'react';
import { RotateCcw } from 'lucide-react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#080A0E] text-[#F1F5F9] flex items-center justify-center p-6 font-sans">
        <div className="w-full max-w-lg rounded-lg border border-[#1E2631] bg-[#0E1218] p-8 space-y-5">
          <div className="space-y-2">
            <div className="text-xs font-mono text-red-400">Global Error Boundary</div>
            <h1 className="text-2xl font-semibold">FLIPPER LAB Workspace Reset</h1>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              The application encountered an unrecoverable layout error. Reload the workspace to
              restore clean state.
            </p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-md bg-[#10B981] px-4 py-2 text-sm font-medium text-[#03150E] hover:bg-[#34D399] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reload Workspace</span>
          </button>
        </div>
      </body>
    </html>
  );
}
