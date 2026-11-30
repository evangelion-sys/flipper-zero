export default function RootLoading() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 space-y-4">
        <div className="text-xs font-mono text-emerald-400">FLIPPER LAB</div>
        <div className="space-y-2">
          <div className="h-5 w-48 rounded bg-secondary" />
          <div className="h-4 w-full rounded bg-secondary/70" />
          <div className="h-4 w-3/4 rounded bg-secondary/70" />
        </div>
      </div>
    </div>
  );
}
