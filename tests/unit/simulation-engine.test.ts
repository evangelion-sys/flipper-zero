import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  SimulationEngine,
  SimulationError,
  createSeededPrng,
  generateSyntheticGpioWave,
  generateSyntheticTelemetryFrame,
  BaseSimulationModule,
  type SimulationContext,
  type SimulationModuleDescriptor,
} from '@/core/simulation';
import { getDeviceProfile } from '@/core/devices/profiles';

describe('Phase 4 Core Simulation Engine', () => {
  let engine: SimulationEngine;

  beforeEach(() => {
    engine = new SimulationEngine({ maxEventListeners: 25, maxLogEntries: 200 });
    engine.initialize();
  });

  afterEach(async () => {
    vi.useRealTimers();
    if (!engine.isDisposed()) {
      await engine.dispose();
    }
  });

  it('initializes engine, registers both devices and 4 modules, and prevents duplicate initialization or registration', () => {
    expect(engine.isInitialized()).toBe(true);
    expect(engine.isDisposed()).toBe(false);

    const devices = engine.listDevices();
    expect(devices.map((d) => d.id)).toEqual(['flipper-zero', 'flipper-one']);
    expect(engine.getDevice('flipper-zero').hardwareCertainty).toBe('verified-reference');
    expect(engine.getDevice('flipper-one').hardwareCertainty).toBe('provisional');

    const modules = engine.listModules();
    expect(modules.map((m) => m.id)).toEqual([
      'button-interaction',
      'battery-simulation',
      'gpio-logic',
      'storage-operations',
      'protocol-subghz',
      'protocol-nfc',
      'protocol-rfid',
      'protocol-infrared',
      'protocol-ibutton',
      'protocol-ble',
      'electronics-workbench',
      'electronics-gpio',
      'electronics-uart',
      'electronics-spi',
      'electronics-i2c',
      'electronics-usb',
      'electronics-logic-analyzer',
      'virtual-os-network',
    ]);

    expect(() => engine.initialize()).toThrow(SimulationError);
    expect(() => engine.registerDevice(getDeviceProfile('flipper-zero'))).toThrow(SimulationError);
    expect(() =>
      engine.registerModule(() => ({
        descriptor: {
          id: 'button-interaction',
          name: 'Dup',
          version: '1.0.0',
          description: 'dup',
          supportedDevices: ['flipper-zero'],
          requiredCapabilities: [],
          requiredPeripherals: ['display'],
          defaultMode: 'interactive',
          syntheticOnly: true,
        },
        initialize: () => {},
        start: () => {},
        pause: () => {},
        resume: () => {},
        stop: () => {},
        reset: () => {},
        dispose: () => {},
        getState: () => ({}),
      })),
    ).toThrow(SimulationError);
  });

  it('validates device capabilities strictly and rejects incompatible modules cleanly', async () => {
    const gpioOnZero = engine.checkCompatibility('flipper-zero', 'gpio-logic');
    expect(gpioOnZero.compatible).toBe(true);

    const gpioOnOne = engine.checkCompatibility('flipper-one', 'gpio-logic');
    expect(gpioOnOne.compatible).toBe(false);
    expect(gpioOnOne.unsupportedDevice).toBe(true);
    expect(gpioOnOne.missingCapabilities).toEqual(['gpio']);

    await expect(
      engine.createSession({ deviceId: 'flipper-one', moduleId: 'gpio-logic' }),
    ).rejects.toMatchObject({
      code: 'INCOMPATIBLE_CAPABILITY',
    });

    // Bidirectional custom capability check: NFC only on Zero, Wi-Fi Edu only on One
    engine.registerModule(() => ({
      descriptor: {
        id: 'test-nfc-probe',
        name: 'Test NFC Probe',
        version: '1.0.0',
        description: 'Requires nfc',
        supportedDevices: ['flipper-zero', 'flipper-one'],
        requiredCapabilities: ['nfc'],
        requiredPeripherals: ['display'],
        defaultMode: 'interactive',
        syntheticOnly: true,
      },
      initialize: () => {},
      start: () => {},
      pause: () => {},
      resume: () => {},
      stop: () => {},
      reset: () => {},
      dispose: () => {},
      getState: () => ({}),
    }));

    expect(engine.checkCompatibility('flipper-zero', 'test-nfc-probe').compatible).toBe(true);
    expect(engine.checkCompatibility('flipper-one', 'test-nfc-probe').compatible).toBe(false);
    await expect(
      engine.createSession({ deviceId: 'flipper-one', moduleId: 'test-nfc-probe' }),
    ).rejects.toMatchObject({ code: 'INCOMPATIBLE_CAPABILITY' });
  });

  it('enforces valid lifecycle transitions and rejects invalid transitions cleanly', async () => {
    const created = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'button-interaction',
      seed: 42,
    });
    expect(created.lifecycleState).toBe('initialized');

    // Cannot resume before pausing
    await expect(engine.resumeSession(created.sessionId)).rejects.toMatchObject({
      code: 'INVALID_TRANSITION',
    });

    const started = await engine.startSession(created.sessionId);
    expect(started.lifecycleState).toBe('running');

    const paused = await engine.pauseSession(created.sessionId);
    expect(paused.lifecycleState).toBe('paused');

    const resumed = await engine.resumeSession(created.sessionId);
    expect(resumed.lifecycleState).toBe('running');

    const stopped = await engine.stopSession(created.sessionId);
    expect(stopped.lifecycleState).toBe('stopped');

    const reset = await engine.resetSession(created.sessionId);
    expect(reset.lifecycleState).toBe('initialized');
    expect(reset.virtualTimeMs).toBe(0);

    await engine.disposeSession(created.sessionId);
    expect(() => engine.getSession(created.sessionId)).toThrow(SimulationError);
  });

  it('isolates multiple concurrent sessions without peripheral or state cross-contamination', async () => {
    const sZero = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'button-interaction',
      seed: 101,
    });
    const sOne = await engine.createSession({
      deviceId: 'flipper-one',
      moduleId: 'battery-simulation',
      seed: 202,
    });

    await engine.triggerSessionAction(sZero.sessionId, 'tap-button', { button: 'ok' });
    await engine.triggerSessionAction(sOne.sessionId, 'step-tick');

    const zeroSnap = engine.getSession(sZero.sessionId).getSnapshot();
    const oneSnap = engine.getSession(sOne.sessionId).getSnapshot();

    expect(zeroSnap.peripherals.buttons.totalPresses).toBe(1);
    expect(zeroSnap.peripherals.battery.ticksApplied).toBe(0);

    expect(oneSnap.peripherals.buttons.totalPresses).toBe(0);
    expect(oneSnap.peripherals.battery.ticksApplied).toBe(1);
    expect(oneSnap.peripherals.battery.chargePercent).toBe(89);
  });

  it('supports typed event subscription, unsubscription, and tracks listener leaks cleanly', async () => {
    const received: string[] = [];
    const unsubTyped = engine.subscribe('module:initialized', (evt) => {
      received.push(`${evt.type}:${evt.payload.moduleId}`);
    });
    const unsubWildcard = engine.subscribe('*', (evt) => {
      if (evt.type === 'module:started' && evt.sessionId) {
        received.push(`*:${evt.sessionId}`);
      }
    });

    expect(engine.getEventListenerCount()).toBe(2);

    const session = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'storage-operations',
    });
    await engine.startSession(session.sessionId);

    expect(received).toContain('module:initialized:storage-operations');
    expect(received).toContain(`*:${session.sessionId}`);

    unsubTyped();
    unsubWildcard();
    // Idempotent second call
    unsubTyped();
    expect(engine.getEventListenerCount()).toBe(0);
  });

  it('enforces VirtualGPIO, VirtualButtons, VirtualBattery, and VirtualStorage validation and quotas', async () => {
    const gpioSession = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'gpio-logic',
    });
    const peripherals = engine.getSession(gpioSession.sessionId).getPeripherals();

    // Valid GPIO write on configured output PA7
    const highPin = peripherals.gpio.writePin('PA7', 'HIGH');
    expect(highPin.level).toBe('HIGH');

    // Invalid GPIO operations: writing to input pin PB3, configuring power pin 3V3, unknown pin
    expect(() => peripherals.gpio.writePin('PB3', 'HIGH')).toThrowError(
      expect.objectContaining({ code: 'INVALID_GPIO_OPERATION' }),
    );
    expect(() => peripherals.gpio.setPinMode('3V3', 'output')).toThrowError(
      expect.objectContaining({ code: 'INVALID_GPIO_OPERATION' }),
    );
    expect(() => peripherals.gpio.readPin('INVALID_PIN')).toThrowError(
      expect.objectContaining({ code: 'INVALID_GPIO_OPERATION' }),
    );

    // VirtualButtons rejects Flipper One-only 'launcher' button on Flipper Zero
    expect(() => peripherals.buttons.tap('launcher')).toThrowError(
      expect.objectContaining({ code: 'INVALID_PERIPHERAL_INPUT' }),
    );

    // VirtualBattery low-battery state
    peripherals.battery.setChargePercent(19);
    expect(peripherals.battery.getState().isLowBattery).toBe(true);

    // VirtualStorage quota protection & cleanup
    const storageModule = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'storage-operations',
      seed: 777,
    });
    await engine.triggerSessionAction(storageModule.sessionId, 'write-sample');
    const afterWrite = engine.getSession(storageModule.sessionId).getSnapshot();
    expect(afterWrite.moduleState.lastCreatedFileName).toBe('sim_trace_777_1.log');

    await engine.triggerSessionAction(storageModule.sessionId, 'delete-last');
    const afterDelete = engine.getSession(storageModule.sessionId).getSnapshot();
    expect(afterDelete.moduleState.lastCreatedFileId).toBeNull();
  });

  it('runs scheduler with fake timers, speed multipliers, pause/resume, deterministic stepping, and complete timer cleanup', async () => {
    vi.useFakeTimers();

    const session = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'battery-simulation',
      speed: 2,
    });
    await engine.startSession(session.sessionId);

    // At 2x speed, 500ms base interval fires every 250ms
    await vi.advanceTimersByTimeAsync(520);
    const afterStart = engine.getSession(session.sessionId).getSnapshot();
    expect(afterStart.tickCount).toBe(2);
    expect(afterStart.peripherals.battery.chargePercent).toBe(80);

    // Pausing halts scheduled execution
    await engine.pauseSession(session.sessionId);
    await vi.advanceTimersByTimeAsync(1000);
    expect(engine.getSession(session.sessionId).getSnapshot().tickCount).toBe(2);

    // Deterministic step works cleanly while paused
    engine.stepSession(session.sessionId, 500);
    expect(engine.getSession(session.sessionId).getSnapshot().tickCount).toBe(3);

    // Stopping/disposing clears all pending timers cleanly
    await engine.stopSession(session.sessionId);
    expect(engine.getSession(session.sessionId).getScheduler().getActiveTaskIds()).toEqual([]);
    await engine.disposeSession(session.sessionId);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('isolates crashing modules without crashing sibling sessions or the SimulationEngine', async () => {
    class FaultyModule extends BaseSimulationModule<Record<string, unknown>> {
      public readonly descriptor: SimulationModuleDescriptor = {
        id: 'faulty-test-module',
        name: 'Faulty Module',
        version: '1.0.0',
        description: 'Throws during start for error isolation testing',
        supportedDevices: ['flipper-zero'],
        requiredCapabilities: [],
        requiredPeripherals: ['display'],
        defaultMode: 'interactive',
        syntheticOnly: true,
      };
      protected onStart(_context: SimulationContext): void {
        throw new Error('Simulated module fault');
      }
      public getState(): Record<string, unknown> {
        return { faulty: true };
      }
    }

    engine.registerModule(() => new FaultyModule());

    const healthy = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'button-interaction',
    });
    const faulty = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'faulty-test-module',
    });

    await expect(engine.startSession(faulty.sessionId)).rejects.toMatchObject({
      code: 'MODULE_EXECUTION_ERROR',
    });

    expect(engine.getSession(faulty.sessionId).getLifecycleState()).toBe('error');
    expect(engine.getMetrics().errorsRecorded).toBeGreaterThanOrEqual(1);

    // Healthy sibling continues running unaffected
    await engine.startSession(healthy.sessionId);
    expect(engine.getSession(healthy.sessionId).getLifecycleState()).toBe('running');
  });

  it('produces deterministic repeatable sequences with seeded PRNG and generators', () => {
    const prngA = createSeededPrng(9001);
    const prngB = createSeededPrng(9001);
    expect(prngA.nextBytes(8)).toEqual(prngB.nextBytes(8));

    expect(generateSyntheticTelemetryFrame(555, 3, 'flipper-zero')).toEqual(
      generateSyntheticTelemetryFrame(555, 3, 'flipper-zero'),
    );
    expect(generateSyntheticGpioWave(1234, 12)).toEqual(generateSyntheticGpioWave(1234, 12));
  });
});
