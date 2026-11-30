import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MULTI_SYSTEM_SCENARIOS, getAdvancedScenarioById } from '@/core/scenarios/MultiSystemScenarios';
import {
  ScenarioOrchestrator,
  ScenarioTransitionError,
} from '@/core/scenarios/ScenarioOrchestrator';
import { resetSharedSimulationEngine, getSharedSimulationEngine } from '@/core/simulation/adapters/ReactIntegration';
import { sharedDiagnosticsService } from '@/core/diagnostics/DiagnosticsService';
import { RECOVERY_CONF_PATH } from '@/core/faults/FaultLibrary';

beforeEach(async () => {
  await resetSharedSimulationEngine();
  sharedDiagnosticsService.clearTimeline({ confirmed: true });
});

afterEach(async () => {
  await resetSharedSimulationEngine();
});

describe('Phase 9 Advanced Scenario Engine & Multi-System Scenarios (A–F)', () => {
  it('defines all 6 multi-system scenarios A through F with typed metadata and recovery strategies', () => {
    expect(MULTI_SYSTEM_SCENARIOS).toHaveLength(6);
    expect(MULTI_SYSTEM_SCENARIOS.map((s) => s.code)).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
    for (const sc of MULTI_SYSTEM_SCENARIOS) {
      expect(sc.objectives.length).toBeGreaterThanOrEqual(3);
      expect(sc.tasks.length).toBe(4);
      expect(sc.recoveryStrategy.length).toBeGreaterThan(10);
      expect(sc.safetyBoundary.length).toBeGreaterThan(10);
    }
  });

  it('enforces valid state transitions, blocks invalid transitions, prevents duplicate init, and disposes sessions cleanly', async () => {
    const def = getAdvancedScenarioById('adv-scenario-a-embedded')!;
    const engine = getSharedSimulationEngine();
    const orch = new ScenarioOrchestrator(def, { engine });

    // Invalid pause before starting
    await expect(orch.pause()).rejects.toThrow(ScenarioTransitionError);

    await orch.initializeAndStart();
    expect(orch.getStatus()).toBe('running');
    expect(engine.listSessions().length).toBe(def.requiredModules.length);

    // Duplicate initialization blocked
    await expect(orch.initializeAndStart()).rejects.toThrow(ScenarioTransitionError);

    await orch.pause();
    expect(orch.getStatus()).toBe('paused');
    await orch.resume();
    expect(orch.getStatus()).toBe('running');

    // Clean disposal removes all scenario-owned sessions
    await orch.dispose();
    expect(engine.listSessions().length).toBe(0);
  });

  it('completes Scenario A (Embedded Device Investigation) end-to-end with dependency locking and failure condition checks', async () => {
    const def = getAdvancedScenarioById('adv-scenario-a-embedded')!;
    const orch = new ScenarioOrchestrator(def);
    await orch.initializeAndStart();

    // Task 2 depends on Task 1 -> locked initially
    const lockedRes = await orch.validateTask('scn-a-2-workbench-check');
    expect(lockedRes.passed).toBe(false);
    expect(lockedRes.locked).toBe(true);

    // Task 1 fails explicitly while PA7 is still INPUT (fault-gpio-wrong-mode active)
    const failTask1 = await orch.validateTask('scn-a-1-gpio-fix');
    expect(failTask1.passed).toBe(false);
    expect(failTask1.feedback).toContain('INPUT');

    // Repair Task 1: PA7 OUTPUT HIGH
    await orch.triggerModuleAction('electronics-gpio', 'set-mode', {
      pinId: 'PA7',
      mode: 'output',
    });
    await orch.triggerModuleAction('electronics-gpio', 'write-level', {
      pinId: 'PA7',
      level: 'HIGH',
    });
    const passTask1 = await orch.validateTask('scn-a-1-gpio-fix');
    expect(passTask1.passed).toBe(true);

    // Task 2: Load switch-circuit and close switch
    await orch.triggerModuleAction('electronics-workbench', 'load-starter', {
      presetId: 'switch-circuit',
    });
    const wbSnap = orch.getSessionSnapshots()['electronics-workbench'];
    const sw = (wbSnap.moduleState.components as Array<{ id: string; type: string }>).find(
      (c) => c.type === 'switch',
    )!;
    await orch.triggerModuleAction('electronics-workbench', 'toggle-component', {
      id: sw.id,
      closed: true,
    });
    expect((await orch.validateTask('scn-a-2-workbench-check')).passed).toBe(true);

    // Task 3: Repair UART baud rate 115200 bps and transmit
    await orch.triggerModuleAction('electronics-uart', 'configure', { rxBaudRate: 115200 });
    await orch.triggerModuleAction('electronics-uart', 'transmit');
    expect((await orch.validateTask('scn-a-3-uart-recovery')).passed).toBe(true);

    // Task 4: Capture UART trace in Logic Analyzer
    await orch.triggerModuleAction('electronics-logic-analyzer', 'capture-source', {
      source: 'uart',
    });
    expect((await orch.validateTask('scn-a-4-logic-decode')).passed).toBe(true);

    expect(orch.getStatus()).toBe('completed');
    expect(orch.getActiveFaultIds()).toEqual([]);

    await orch.dispose();
  });

  it('completes Scenario D (Linux System Recovery) using isolated VirtualOSKernel shell, chmod, and service recovery', async () => {
    const def = getAdvancedScenarioById('adv-scenario-d-linux')!;
    const orch = new ScenarioOrchestrator(def);
    await orch.initializeAndStart();

    expect(orch.getActiveFaultIds()).toEqual(
      expect.arrayContaining(['fault-vfs-permission-denied', 'fault-os-service-stopped']),
    );

    // Task 1: Execute shell triage
    orch.executeShellCommand('uname');
    orch.executeShellCommand('ps');
    expect((await orch.validateTask('scn-d-1-shell-triage')).passed).toBe(true);

    // Task 2: Verify initial permission lockout then repair via sudo chmod 644
    const catFail = orch.executeShellCommand(`cat ${RECOVERY_CONF_PATH}`);
    expect(catFail.exitCode).not.toBe(0);
    orch.executeShellCommand(`sudo chmod 644 ${RECOVERY_CONF_PATH}`);
    expect((await orch.validateTask('scn-d-2-vfs-chmod')).passed).toBe(true);

    // Task 3: Restart stopped services
    orch.controlKernelService('syslog', 'start');
    orch.controlKernelService('dns-resolver', 'start');
    expect((await orch.validateTask('scn-d-3-services-recover')).passed).toBe(true);

    // Task 4: Verify telemetry
    expect((await orch.validateTask('scn-d-4-telemetry-verify')).passed).toBe(true);
    expect(orch.getStatus()).toBe('completed');

    await orch.dispose();
  });

  it('completes Scenario E (Network Infrastructure Investigation) and Scenario F Capstone Report generation', async () => {
    const defE = getAdvancedScenarioById('adv-scenario-e-network')!;
    const orchE = new ScenarioOrchestrator(defE);
    await orchE.initializeAndStart();

    orchE.configureKernelNetwork('node-flipper-one', 'eth0', {
      ipCidr: '10.10.0.10/24',
      gateway: '10.10.0.1',
      up: true,
    });
    expect((await orchE.validateTask('scn-e-1-ipv4')).passed).toBe(true);

    orchE.addKernelDnsRecord('node-dns', {
      hostname: 'fileserver.lab.local',
      type: 'A',
      value: '10.10.0.20',
      ttlSec: 300,
    });
    expect((await orchE.validateTask('scn-e-2-dns')).passed).toBe(true);

    const srv = orchE.getKernel().network.getNode('node-server-files')!;
    for (const rule of srv.firewallRules) {
      if (rule.action === 'deny' && rule.protocol === 'ICMP') {
        orchE.removeKernelFirewallRule('node-server-files', rule.id);
      }
    }
    expect((await orchE.validateTask('scn-e-3-firewall')).passed).toBe(true);
    expect((await orchE.validateTask('scn-e-4-verify-ping')).passed).toBe(true);
    expect(orchE.getStatus()).toBe('completed');
    await orchE.dispose();

    // Scenario F Capstone + Evidence Report check
    const defF = getAdvancedScenarioById('adv-scenario-f-capstone')!;
    const orchF = new ScenarioOrchestrator(defF);
    await orchF.initializeAndStart();

    await orchF.triggerModuleAction('electronics-gpio', 'set-mode', { pinId: 'PA7', mode: 'output' });
    await orchF.triggerModuleAction('electronics-gpio', 'write-level', { pinId: 'PA7', level: 'HIGH' });
    expect((await orchF.validateTask('scn-f-1-gpio')).passed).toBe(true);

    await orchF.triggerModuleAction('electronics-spi', 'configure', { mode: 0 });
    await orchF.triggerModuleAction('electronics-spi', 'transfer');
    expect((await orchF.validateTask('scn-f-2-spi-uart')).passed).toBe(true);

    orchF.controlKernelService('syslog', 'start');
    orchF.controlKernelService('dns-resolver', 'start');
    orchF.configureKernelNetwork('node-flipper-one', 'eth0', {
      ipCidr: '10.10.0.10/24',
      gateway: '10.10.0.1',
      up: true,
    });
    expect((await orchF.validateTask('scn-f-3-os-net')).passed).toBe(true);

    orchF.submitKnowledgeAnswer('scn-f-4-final-report', 'opt-layered');
    // Fails until real report generated
    expect((await orchF.validateTask('scn-f-4-final-report')).passed).toBe(false);

    const report = await orchF.generateReport(false);
    expect(report.evidenceDiffs.length).toBeGreaterThan(0);
    expect((await orchF.validateTask('scn-f-4-final-report')).passed).toBe(true);
    expect(orchF.getStatus()).toBe('completed');

    await orchF.dispose();
  });
});
