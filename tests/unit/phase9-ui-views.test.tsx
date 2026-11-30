import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ScenarioPlatformView } from '@/components/phase9/ScenarioPlatformView';
import { SandboxWorkspaceView } from '@/components/phase9/SandboxWorkspaceView';
import { DiagnosticsCenterView } from '@/components/phase9/DiagnosticsCenterView';
import { FaultInjectionPanel } from '@/components/phase9/FaultInjectionPanel';
import { resetSharedSimulationEngine } from '@/core/simulation/adapters/ReactIntegration';
import { sharedDiagnosticsService } from '@/core/diagnostics/DiagnosticsService';
import { sharedSandboxManager } from '@/core/sandbox/SandboxManager';

beforeEach(async () => {
  await resetSharedSimulationEngine();
  await sharedSandboxManager.disposeAll();
  sharedDiagnosticsService.clearTimeline({ confirmed: true });
});

afterEach(async () => {
  cleanup();
  await sharedSandboxManager.disposeAll();
  await resetSharedSimulationEngine();
});

describe('Phase 9 React Views & UI Hardening', () => {
  it('renders Scenario Explorer + Briefing and launches Scenario A Workspace', async () => {
    render(<ScenarioPlatformView />);

    expect(screen.getByText('Multi-System Investigation Scenarios (A–F)')).toBeTruthy();
    expect(
      screen.getAllByText('Scenario A — Embedded Device Investigation').length,
    ).toBeGreaterThan(0);
    expect(screen.getByText('Scenario F — Complete System Investigation (Capstone)')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Launch Scenario/i }));

    await waitFor(() => {
      expect(screen.getByText(/STATE: running/i)).toBeTruthy();
    });
    expect(screen.getAllByText('1. Repair GPIO PA7 Output Drive').length).toBeGreaterThan(0);
  });

  it('renders Sandbox Launcher, launches isolated sandbox, and supports individual module reset', async () => {
    render(<SandboxWorkspaceView />);

    expect(screen.getByText('Sandbox Launcher & Fixture Selector')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Launch Isolated Sandbox/i }));

    await waitFor(() => {
      expect(screen.getByText(/ACTIVE SANDBOX/i)).toBeTruthy();
    });

    expect(screen.getByRole('button', { name: /Full Reset/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Reset Only/i })).toBeTruthy();
  });

  it('renders Fault Injection Panel with all 12 faults in Full Catalog mode', () => {
    const onInject = vi.fn(async () => ({ ok: true, summary: 'Injected' }));
    const onClear = vi.fn(async () => ({ ok: true, summary: 'Cleared' }));

    render(
      <FaultInjectionPanel
        activeFaultIds={['fault-gpio-wrong-mode']}
        availableModuleIds={['electronics-gpio']}
        usesVirtualOS={true}
        onInjectFault={onInject}
        onClearFault={onClear}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Full Catalog \(12\)/i }));
    expect(screen.getByText(/GPIO Incorrect Pin Mode/i)).toBeTruthy();
    expect(screen.getByText(/Synthetic Packet Loss \(50%\)/i)).toBeTruthy();
  });

  it('renders Diagnostics Center and requires confirmation before clearing timeline', () => {
    sharedDiagnosticsService.recordEvent({
      scopeId: 'ui-diag',
      category: 'state-change',
      severity: 'info',
      description: 'Diagnostics UI test entry',
    });

    render(<DiagnosticsCenterView />);
    expect(screen.getByText(/System Health, Active Sessions & Sanitized Logs/i)).toBeTruthy();
    expect(screen.getByText('Diagnostics UI test entry')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Clear Timeline & Logs/i }));
    expect(screen.getByText('Confirm clear?')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Yes, Clear' }));
    expect(screen.queryByText('Diagnostics UI test entry')).toBeNull();
  });
});
