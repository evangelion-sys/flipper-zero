import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CONTROLLED_FAULT_LIBRARY } from '@/core/faults/FaultLibrary';
import { sharedFaultInjector } from '@/core/faults/FaultInjector';
import { SandboxManager } from '@/core/sandbox/SandboxManager';
import { APP_VERSION, sharedDiagnosticsService } from '@/core/diagnostics/DiagnosticsService';
import { sharedReportGenerator } from '@/core/diagnostics/InvestigationReportGenerator';
import { resetSharedSimulationEngine, getSharedSimulationEngine } from '@/core/simulation/adapters/ReactIntegration';

beforeEach(async () => {
  await resetSharedSimulationEngine();
  sharedDiagnosticsService.clearTimeline({ confirmed: true });
});

afterEach(async () => {
  await resetSharedSimulationEngine();
});

describe('Phase 9 Fault Injection, Diagnostics Sanitization & Investigation Reports', () => {
  it('injects, detects, and clears all 12 controlled deterministic faults including packet loss & latency', async () => {
    expect(CONTROLLED_FAULT_LIBRARY).toHaveLength(12);

    const engine = getSharedSimulationEngine();
    const manager = new SandboxManager({ engine });
    const sbx = await manager.createSandbox({
      title: 'Full Fault Matrix Bench',
      deviceId: 'flipper-zero',
      moduleIds: [
        'electronics-gpio',
        'electronics-workbench',
        'electronics-uart',
        'electronics-spi',
        'electronics-i2c',
      ],
      usesVirtualOS: true,
      persistMetadata: false,
    });

    for (const fault of CONTROLLED_FAULT_LIBRARY) {
      const inj = await sbx.injectFault(fault.id);
      expect(inj.ok).toBe(true);
      expect(sbx.getActiveFaultIds()).toContain(fault.id);

      // Special assertion for deterministic packet loss & latency fault
      if (fault.id === 'fault-net-packet-loss-latency') {
        const pingRes = sbx.runKernelPing('node-flipper-one', 'fileserver.lab.local', 4);
        expect(pingRes.lossPercent).toBeGreaterThan(0);
        expect(pingRes.avgLatencyMs ?? 0).toBeGreaterThan(100);
      }

      const clr = await sbx.clearFault(fault.id);
      expect(clr.ok).toBe(true);
      expect(sbx.getActiveFaultIds()).not.toContain(fault.id);
    }

    await manager.disposeSandbox(sbx.id);
    expect(sharedFaultInjector.listAvailableFaults()).toHaveLength(12);
  });

  it('redacts sensitive secrets from diagnostics payloads, requires confirmation to clear, and generates evidence reports', async () => {
    const engine = getSharedSimulationEngine();

    sharedDiagnosticsService.recordEvent({
      scopeId: 'sec-test',
      category: 'state-change',
      severity: 'error',
      moduleId: 'virtual-os',
      description: 'Simulated config warning',
      payloadSummary: {
        apiKey: 'sk-should-be-redacted',
        authToken: 'tok-secret-value',
        password: 'hunter2',
        safeField: 'eth0-up',
      },
    });

    const events = sharedDiagnosticsService.listTimelineEvents({ scopeId: 'sec-test' });
    expect(events).toHaveLength(1);
    expect(events[0].payloadSummary?.apiKey).toBe('[REDACTED]');
    expect(events[0].payloadSummary?.authToken).toBe('[REDACTED]');
    expect(events[0].payloadSummary?.password).toBe('[REDACTED]');
    expect(events[0].payloadSummary?.safeField).toBe('eth0-up');

    const report = sharedDiagnosticsService.buildDiagnosticsReport(engine.getSnapshot());
    expect(report.appVersion).toBe(APP_VERSION);
    expect(report.engineInitialized).toBe(true);

    // Unconfirmed clear must do nothing
    expect(sharedDiagnosticsService.clearTimeline({ confirmed: false })).toBe(false);
    expect(sharedDiagnosticsService.listTimelineEvents({ scopeId: 'sec-test' })).toHaveLength(1);

    // Confirmed clear wipes timeline
    expect(sharedDiagnosticsService.clearTimeline({ confirmed: true })).toBe(true);
    expect(sharedDiagnosticsService.listTimelineEvents()).toHaveLength(0);

    // Markdown generation uses real report structure
    const invReport = sharedReportGenerator.generate({
      scopeType: 'sandbox',
      scopeId: 'sbx-test',
      title: 'Test Investigation',
      deviceId: 'flipper-one',
      overview: 'Synthetic network verification',
      initialConditions: ['Target eth0 10.99.0.10/24'],
      tasksAttempted: [{ id: 't1', title: 'Fix eth0', status: 'completed', feedback: 'Fixed' }],
      discoveredIssues: ['Subnet mismatch'],
      correctiveActions: ['Configured 10.10.0.10/24'],
      finalOutcome: 'Passed',
      timelineEvents: [],
      diffs: [
        {
          area: 'network',
          target: 'node-flipper-one:eth0',
          field: 'ipv4/state',
          before: '10.99.0.10/24',
          after: '10.10.0.10/24',
        },
      ],
    });
    const md = sharedReportGenerator.toMarkdown(invReport);
    expect(md).toContain('# FLIPPER LAB Investigation Report — Test Investigation');
    expect(md).toContain('10.99.0.10/24');
    expect(md).toContain('10.10.0.10/24');
  });
});
