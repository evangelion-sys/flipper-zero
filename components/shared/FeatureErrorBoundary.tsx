'use client';

import React from 'react';
import Link from 'next/link';
import { AlertTriangle, Copy, RefreshCw, Activity } from 'lucide-react';
import { sharedDiagnosticsService } from '@/core/diagnostics/DiagnosticsService';
import { Button } from '@/components/ui/button';

interface FeatureErrorBoundaryProps {
  featureName: string;
  scopeId?: string;
  onReset?: () => void;
  children: React.ReactNode;
}

interface FeatureErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  copied: boolean;
}

export class FeatureErrorBoundary extends React.Component<
  FeatureErrorBoundaryProps,
  FeatureErrorBoundaryState
> {
  constructor(props: FeatureErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      copied: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<FeatureErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected workspace failure.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    sharedDiagnosticsService.recordEvent({
      scopeId: this.props.scopeId ?? 'platform',
      category: 'simulation-error',
      severity: 'error',
      moduleId: this.props.featureName,
      description: `${this.props.featureName} boundary caught error: ${error.message}`,
      payloadSummary: {
        componentStack: info.componentStack?.slice(0, 400),
      },
    });
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '', copied: false });
    this.props.onReset?.();
  };

  private handleCopy = async () => {
    const payload = sharedDiagnosticsService.formatErrorForCopy({
      severity: 'error',
      category: 'ui-boundary',
      moduleId: this.props.featureName,
      description: this.state.errorMessage,
    });
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(payload).catch(() => undefined);
    }
    this.setState({ copied: true });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="rounded-lg border border-amber-500/40 bg-card p-6 space-y-4 text-xs"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-mono text-amber-300 uppercase tracking-wider">
              Workspace Recovery · {this.props.featureName}
            </div>
            <h3 className="font-display text-base font-semibold text-foreground">
              The {this.props.featureName} module encountered a runtime fault
            </h3>
            <p className="text-muted-foreground font-mono break-all">
              {this.state.errorMessage}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <Button size="sm" onClick={this.handleReset}>
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Recover Workspace</span>
          </Button>
          <Button size="sm" variant="outline" onClick={this.handleCopy}>
            <Copy className="h-3.5 w-3.5" />
            <span>{this.state.copied ? 'Copied Details' : 'Copy Error JSON'}</span>
          </Button>
          <Button asChild size="sm" variant="secondary">
            <Link href="/diagnostics">
              <Activity className="h-3.5 w-3.5" />
              <span>Open Diagnostics Center</span>
            </Link>
          </Button>
        </div>
      </div>
    );
  }
}
