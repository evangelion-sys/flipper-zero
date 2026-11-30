import React from 'react';
import { GlobalFooter } from '@/components/public/GlobalFooter';
import { PublicTopNav } from '@/components/public/PublicTopNav';

export function PublicSiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <PublicTopNav />
      <main className="flex-1 mx-auto w-full max-w-[1200px] px-4 sm:px-6 py-10 sm:py-14">
        {children}
      </main>
      <GlobalFooter />
    </div>
  );
}
