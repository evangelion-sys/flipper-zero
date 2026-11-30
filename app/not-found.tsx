import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-lg border border-border bg-card p-8 space-y-5">
        <div className="space-y-2">
          <div className="text-xs font-mono text-muted-foreground">404 · Route Not Found</div>
          <h1 className="font-display text-2xl font-semibold text-foreground">
            Laboratory Route Unavailable
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            The requested route does not exist in this FLIPPER LAB workspace. Return to the
            dashboard or open Virtual Devices to continue.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild>
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              <span>Return to Dashboard</span>
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/devices">Open Virtual Devices</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
