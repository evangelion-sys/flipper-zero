import Link from 'next/link';
import { WifiOff, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-lg border border-border bg-card p-8 space-y-5">
        <div className="flex items-center gap-2 text-xs font-mono text-amber-400">
          <WifiOff className="h-4 w-4" />
          <span>OFFLINE MODE · BROWSER CACHE</span>
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold text-foreground">
            Network Connection Unavailable
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            This FLIPPER LAB route has not been cached for offline use yet. Cached workspaces, your
            local Academy progress, Virtual Filesystem, and IndexedDB snapshots remain available in
            your browser.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild>
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              <span>Return to Cached Dashboard</span>
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Homepage</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
