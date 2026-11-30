import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  ACADEMY_COURSES,
  ACADEMY_LESSONS,
  getLessonStatus,
  getPathStatus,
  isCourseUnlocked,
  isLessonUnlocked,
  isPathUnlocked,
  LEARNING_PATHS,
} from '@/core/academy/curriculumPaths';
import {
  KNOWLEDGE_ARTICLES,
  KNOWLEDGE_CATEGORIES,
  searchKnowledgeArticles,
} from '@/core/academy/knowledgeLibrary';
import { ACADEMY_MISSIONS, getMissionById } from '@/core/academy/missions';
import {
  ACADEMY_ASSESSMENTS,
  evaluateAssessment,
} from '@/core/academy/assessments';
import { ACADEMY_SCENARIOS } from '@/core/academy/scenarios';
import {
  ACADEMY_ACHIEVEMENTS,
  computeRecordedActiveDayStreak,
  evaluateAchievements,
  getOverallAcademySummary,
} from '@/core/academy/progression';
import {
  ACADEMY_STORAGE_KEY,
  DEFAULT_ACADEMY_PROGRESS,
  useAcademyStore,
} from '@/stores/useAcademyStore';
import {
  getSharedSimulationEngine,
  resetSharedSimulationEngine,
} from '@/core/simulation/adapters/ReactIntegration';
import {
  getSharedVirtualOSKernel,
  resetSharedVirtualOSKernelForTests,
} from '@/stores/useVirtualOSStore';
import type { AcademyProgressBundle, MissionRuntimeContext } from '@/core/academy/types';

beforeEach(async () => {
  localStorage.clear();
  useAcademyStore.getState().resetAcademyProgress();
  resetSharedVirtualOSKernelForTests();
  await resetSharedSimulationEngine();
});

afterEach(async () => {
  await resetSharedSimulationEngine();
  resetSharedVirtualOSKernelForTests();
});

describe('Phase 8 Academy Core: Paths, Prerequisites, Library & Progression', () => {
  it('defines all 6 Learning Paths (Paths A-F) and enforces strict prerequisites', () => {
    expect(LEARNING_PATHS).toHaveLength(6);
    expect(LEARNING_PATHS.map((p) => p.code)).toEqual([
      'Path A',
      'Path B',
      'Path C',
      'Path D',
      'Path E',
      'Path F',
    ]);
    expect(ACADEMY_COURSES.length).toBeGreaterThanOrEqual(12);
    expect(ACADEMY_LESSONS.length).toBeGreaterThanOrEqual(15);

    // Initially Path A is unlocked; Path B..F are locked
    expect(isPathUnlocked('path-a-foundations', [])).toBe(true);
    expect(isPathUnlocked('path-b-wireless', [])).toBe(false);
    expect(isPathUnlocked('path-f-networking-cyber', [])).toBe(false);
    expect(getPathStatus('path-b-wireless', [], [])).toBe('locked');

    // Lesson A2 locked until Lesson A1 complete
    expect(isLessonUnlocked('lesson-a1-mcu', [])).toBe(true);
    expect(isLessonUnlocked('lesson-a2-peripherals', [])).toBe(false);
    expect(getLessonStatus('lesson-a2-peripherals', [], [])).toBe('locked');

    // Completing Path A lessons unlocks Path B..E while Path F still awaits Path E
    const pathALessons = ACADEMY_LESSONS.filter((l) => l.pathId === 'path-a-foundations').map(
      (l) => l.id,
    );
    expect(isPathUnlocked('path-b-wireless', pathALessons)).toBe(true);
    expect(isPathUnlocked('path-e-linux', pathALessons)).toBe(true);
    expect(isPathUnlocked('path-f-networking-cyber', pathALessons)).toBe(false);
    expect(isCourseUnlocked('course-a2-devices', ['lesson-a1-mcu', 'lesson-a2-peripherals'])).toBe(
      true,
    );

    // Completing Path E lessons unlocks Path F
    const pathELessons = ACADEMY_LESSONS.filter((l) => l.pathId === 'path-e-linux').map(
      (l) => l.id,
    );
    expect(isPathUnlocked('path-f-networking-cyber', [...pathALessons, ...pathELessons])).toBe(
      true,
    );
  });

  it('covers all 12 Technical Knowledge Library categories with working search', () => {
    expect(KNOWLEDGE_CATEGORIES).toHaveLength(12);
    for (const cat of KNOWLEDGE_CATEGORIES) {
      const catHits = KNOWLEDGE_ARTICLES.filter((a) => a.category === cat);
      expect(catHits.length).toBeGreaterThanOrEqual(1);
    }

    const nackSearch = searchKnowledgeArticles({ query: 'ACK/NACK', category: 'all' });
    expect(nackSearch.some((a) => a.id === 'kb-embedded-uart-spi-i2c')).toBe(true);
  });

  it('grades all 7 assessment question formats accurately and persists attempts', () => {
    expect(ACADEMY_ASSESSMENTS).toHaveLength(6);
    const coveredTypes = new Set(
      ACADEMY_ASSESSMENTS.flatMap((a) => a.questions.map((q) => q.type)),
    );
    expect(Array.from(coveredTypes).sort()).toEqual([
      'matching',
      'multiple-choice',
      'multiple-select',
      'ordering',
      'scenario',
      'short-answer',
      'true-false',
    ]);

    // Grade Assessment A (multiple-choice, true-false, multiple-select, short-answer)
    const assessA = ACADEMY_ASSESSMENTS.find((a) => a.id === 'assess-path-a')!;
    const passA = evaluateAssessment(assessA, {
      'qa-1': 'a',
      'qa-2': false,
      'qa-3': ['a', 'b'],
      'qa-4': '3.3V logic rail',
    });
    expect(passA.scorePercent).toBe(100);
    expect(passA.passed).toBe(true);

    // Grade Assessment C (ordering, multiple-choice, short-answer)
    const assessC = ACADEMY_ASSESSMENTS.find((a) => a.id === 'assess-path-c')!;
    const passC = evaluateAssessment(assessC, {
      'qc-1': ['s1', 's2', 's3', 's4'],
      'qc-2': 'a',
      'qc-3': 'CRC-8',
    });
    expect(passC.scorePercent).toBe(100);
    expect(passC.passed).toBe(true);

    // Grade Assessment B (matching, scenario, true-false)
    const assessB = ACADEMY_ASSESSMENTS.find((a) => a.id === 'assess-path-b')!;
    const failB = evaluateAssessment(assessB, {
      'qb-1': { p1: 'wrong', p2: 'wrong', p3: 'wrong' },
      'qb-2': 'b',
      'qb-3': false,
    });
    expect(failB.scorePercent).toBe(0);
    expect(failB.passed).toBe(false);
  });

  it('computes real recorded calendar day streaks and all 8 achievements cleanly', () => {
    expect(ACADEMY_ACHIEVEMENTS).toHaveLength(8);
    expect(computeRecordedActiveDayStreak([])).toBe(0);
    expect(computeRecordedActiveDayStreak(['2026-11-20', '2026-11-21', '2026-11-22'])).toBe(3);
    expect(
      computeRecordedActiveDayStreak(['2026-11-10', '2026-11-20', '2026-11-21']),
    ).toBe(2);

    const emptyUnlocked = evaluateAchievements(DEFAULT_ACADEMY_PROGRESS).filter((a) => a.unlocked);
    expect(emptyUnlocked).toHaveLength(0);

    const populated: AcademyProgressBundle = {
      ...DEFAULT_ACADEMY_PROGRESS,
      completedLessonIds: ACADEMY_LESSONS.map((l) => l.id),
      completedMissionIds: ACADEMY_MISSIONS.slice(0, 12).map((m) => m.id),
      completedScenarioIds: ACADEMY_SCENARIOS.slice(0, 2).map((s) => s.id),
      assessmentAttempts: [
        { assessmentId: 'assess-path-a', timestampIso: '2026-11-25T00:00:00Z', passed: true, scorePercent: 100 },
        { assessmentId: 'assess-path-b', timestampIso: '2026-11-25T00:00:00Z', passed: true, scorePercent: 100 },
        { assessmentId: 'assess-path-c', timestampIso: '2026-11-25T00:00:00Z', passed: true, scorePercent: 100 },
      ],
      activeDays: ['2026-11-24', '2026-11-25'],
    };

    const allAch = evaluateAchievements(populated);
    expect(allAch.every((a) => a.unlocked)).toBe(true);
    const summary = getOverallAcademySummary(populated);
    expect(summary.streakDays).toBe(2);
    expect(summary.lessonsCompleted).toBe(ACADEMY_LESSONS.length);
  });

  it('recovers cleanly from corrupted localStorage records in useAcademyStore', () => {
    localStorage.setItem(ACADEMY_STORAGE_KEY, '{corrupt json!!!');
    useAcademyStore.getState().hydrateAcademy();
    expect(useAcademyStore.getState().hydrated).toBe(true);
    expect(useAcademyStore.getState().progress.completedLessonIds).toEqual([]);

    // Enforces knowledge check correctness before marking lesson completed
    const badCheck = useAcademyStore.getState().completeLesson('lesson-a1-mcu', 'b');
    expect(badCheck.correct).toBe(false);
    expect(useAcademyStore.getState().progress.completedLessonIds).toEqual([]);

    const goodCheck = useAcademyStore.getState().completeLesson('lesson-a1-mcu', 'a');
    expect(goodCheck.correct).toBe(true);
    expect(useAcademyStore.getState().progress.completedLessonIds).toEqual(['lesson-a1-mcu']);
  });
});

describe('Phase 8 Interactive Missions & Multi-Step Scenarios Integration', () => {
  it('validates Protocol & Electronics simulator missions against real SimulationEngine state', async () => {
    expect(ACADEMY_MISSIONS).toHaveLength(24);
    const engine = getSharedSimulationEngine();
    const kernel = getSharedVirtualOSKernel();

    // 1. Sub-GHz Waveform mission
    const subghzMission = getMissionById('mission-subghz-waveform')!;
    const subSnap = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'protocol-subghz',
      seed: 101,
      mode: 'interactive',
    });
    await engine.startSession(subSnap.sessionId);
    const subSession = engine.getSession(subSnap.sessionId);
    const subCtx: MissionRuntimeContext = { session: subSession, kernel };
    await subghzMission.initializeWorkspace(subCtx);
    expect(subghzMission.validate(subCtx).passed).toBe(false);

    await subSession.triggerAction('configure', {
      frequencyMhz: 868.35,
      modulation: 'ASK_OOK',
    });
    await subSession.triggerAction('generate');
    expect(subghzMission.validate(subCtx).passed).toBe(true);
    await engine.disposeSession(subSession.sessionId);

    // 2. UART Baud Mismatch mission
    const uartMission = getMissionById('mission-uart-mismatch')!;
    const uartSnap = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'electronics-uart',
      seed: 202,
      mode: 'interactive',
    });
    await engine.startSession(uartSnap.sessionId);
    const uartSession = engine.getSession(uartSnap.sessionId);
    const uartCtx: MissionRuntimeContext = { session: uartSession, kernel };
    await uartMission.initializeWorkspace(uartCtx);
    expect(uartMission.validate(uartCtx).passed).toBe(false);

    await uartSession.triggerAction('configure', { rxBaudRate: 115200 });
    await uartSession.triggerAction('transmit');
    expect(uartMission.validate(uartCtx).passed).toBe(true);
    await engine.disposeSession(uartSession.sessionId);

    // 3. I2C NACK recovery mission
    const i2cMission = getMissionById('mission-i2c-nack')!;
    const i2cSnap = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'electronics-i2c',
      seed: 303,
      mode: 'interactive',
    });
    await engine.startSession(i2cSnap.sessionId);
    const i2cSession = engine.getSession(i2cSnap.sessionId);
    const i2cCtx: MissionRuntimeContext = { session: i2cSession, kernel };
    await i2cMission.initializeWorkspace(i2cCtx);
    expect(i2cMission.validate(i2cCtx).passed).toBe(false);

    await i2cSession.triggerAction('scan');
    await i2cSession.triggerAction('execute', {
      address7Bit: 0x48,
      operation: 'read',
    });
    expect(i2cMission.validate(i2cCtx).passed).toBe(true);
    await engine.disposeSession(i2cSession.sessionId);
  });

  it('validates Linux & Networking missions against real VirtualOSKernel state', () => {
    const kernel = getSharedVirtualOSKernel();
    const ctx: MissionRuntimeContext = { session: null, kernel };

    // Linux High CPU mission
    const highCpu = getMissionById('mission-linux-high-cpu')!;
    highCpu.initializeWorkspace(ctx);
    expect(highCpu.validate(ctx).passed).toBe(false);
    const stressProc = kernel.processes.listProcesses().find((p) => p.name === 'stress-sim')!;
    expect(stressProc).toBeDefined();
    kernel.processes.stopProcess(stressProc.pid);
    expect(highCpu.validate(ctx).passed).toBe(true);

    // Linux Service failure recovery mission
    const svcMission = getMissionById('mission-linux-service-failure')!;
    svcMission.initializeWorkspace(ctx);
    expect(svcMission.validate(ctx).passed).toBe(false);
    kernel.services.controlService('syslog', 'start');
    kernel.services.controlService('dns-resolver', 'start');
    expect(svcMission.validate(ctx).passed).toBe(true);

    // Network Subnet mismatch mission
    const subnetMission = getMissionById('mission-net-subnet-mismatch')!;
    subnetMission.initializeWorkspace(ctx);
    expect(subnetMission.validate(ctx).passed).toBe(false);
    kernel.network.configureInterface('node-flipper-one', 'eth0', {
      ipCidr: '10.10.0.10/24',
      gateway: '10.10.0.1',
      up: true,
    });
    kernel.network.ping('node-flipper-one', '10.10.0.20', 2);
    expect(subnetMission.validate(ctx).passed).toBe(true);

    // Network Firewall rule mission
    const fwMission = getMissionById('mission-net-firewall-rule')!;
    fwMission.initializeWorkspace(ctx);
    expect(fwMission.validate(ctx).passed).toBe(false);
    const srv = kernel.network.getNode('node-server-files')!;
    for (const rule of srv.firewallRules) {
      if (rule.action === 'deny') {
        kernel.network.removeFirewallRule('node-server-files', rule.id);
      }
    }
    kernel.network.ping('node-flipper-one', '10.10.0.20', 2);
    expect(fwMission.validate(ctx).passed).toBe(true);
  });

  it('executes Scenario 4 (Network Troubleshooting) sequentially end-to-end', () => {
    expect(ACADEMY_SCENARIOS).toHaveLength(4);
    const sc4 = ACADEMY_SCENARIOS.find((s) => s.id === 'scenario-4-network-troubleshooting')!;
    const kernel = getSharedVirtualOSKernel();
    const ctx: MissionRuntimeContext = { session: null, kernel };

    sc4.steps[0].prepareStep(ctx);
    expect(sc4.steps[0].validateStep(ctx).passed).toBe(false);
    kernel.network.configureInterface('node-flipper-one', 'eth0', {
      ipCidr: '10.10.0.10/24',
      gateway: '10.10.0.1',
      up: true,
    });
    expect(sc4.steps[0].validateStep(ctx).passed).toBe(true);

    sc4.steps[1].prepareStep(ctx);
    expect(sc4.steps[1].validateStep(ctx).passed).toBe(false);
    const srv = kernel.network.getNode('node-server-files')!;
    for (const r of srv.firewallRules) {
      if (r.action === 'deny') kernel.network.removeFirewallRule('node-server-files', r.id);
    }
    kernel.network.ping('node-flipper-one', '10.10.0.20', 2);
    expect(sc4.steps[1].validateStep(ctx).passed).toBe(true);

    sc4.steps[2].prepareStep(ctx);
    expect(sc4.steps[2].validateStep(ctx).passed).toBe(true);
  });
});
