import { createPeripheralSetForDevice, ManagedPeripheralSet } from '@/core/simulation/peripherals';
import { SimulationLifecycle } from '@/core/simulation/core/SimulationLifecycle';
import { SimulationScheduler } from '@/core/simulation/core/SimulationScheduler';
import { createSimulationContext } from '@/core/simulation/core/SimulationContext';
import type { SimulationEventBus } from '@/core/simulation/core/SimulationEventBus';
import type { SimulationLogger } from '@/core/simulation/diagnostics/SimulationLogger';
import type { SimulationMetrics } from '@/core/simulation/diagnostics/SimulationMetrics';
import {
  DeviceId,
  RegisteredDeviceDescriptor,
  SimulationContext,
  SimulationError,
  SimulationLifecycleState,
  SimulationMode,
  SimulationModule,
  SimulationSessionSnapshot,
  SimulationSpeed,
  StorageBridgeAdapter,
} from '@/core/simulation/types';

export interface SessionDependencies {
  sessionId: string;
  device: RegisteredDeviceDescriptor;
  moduleInstance: SimulationModule;
  seed: number;
  mode: SimulationMode;
  speed: SimulationSpeed;
  eventBus: SimulationEventBus;
  logger: SimulationLogger;
  metrics: SimulationMetrics;
  storageAdapter?: StorageBridgeAdapter;
  onStateChange?: () => void;
}

export class SimulationSession {
  public readonly sessionId: string;
  public readonly deviceId: DeviceId;
  public readonly moduleId: string;
  public readonly moduleName: string;
  public readonly mode: SimulationMode;
  public readonly seed: number;

  private readonly lifecycle = new SimulationLifecycle();
  private readonly peripherals: ManagedPeripheralSet;
  private readonly scheduler: SimulationScheduler;
  private readonly context: SimulationContext;
  private readonly moduleInstance: SimulationModule;
  private readonly eventBus: SimulationEventBus;
  private readonly logger: SimulationLogger;
  private readonly metrics: SimulationMetrics;
  private readonly onStateChange?: () => void;

  private readonly createdAtMs = Date.now();
  private updatedAtMs = Date.now();
  private lastError: { code: string; message: string } | null = null;
  private disposingPromise: Promise<void> | null = null;

  constructor(deps: SessionDependencies) {
    this.sessionId = deps.sessionId;
    this.deviceId = deps.device.id;
    this.moduleId = deps.moduleInstance.descriptor.id;
    this.moduleName = deps.moduleInstance.descriptor.name;
    this.mode = deps.mode;
    this.seed = deps.seed;
    this.moduleInstance = deps.moduleInstance;
    this.eventBus = deps.eventBus;
    this.logger = deps.logger;
    this.metrics = deps.metrics;
    this.onStateChange = deps.onStateChange;

    this.peripherals = createPeripheralSetForDevice(this.deviceId, {
      storageAdapter: deps.storageAdapter,
      onChange: (peripheralId, peripheralKind, summary) => {
        this.updatedAtMs = Date.now();
        this.eventBus.publish(
          'peripheral:changed',
          {
            sessionId: this.sessionId,
            deviceId: this.deviceId,
            peripheralId,
            peripheralKind,
            summary,
          },
          { source: `peripheral:${peripheralId}`, sessionId: this.sessionId },
        );
        this.onStateChange?.();
      },
    });

    this.scheduler = new SimulationScheduler(deps.speed, {
      onTaskExecuted: (_taskId, durationMs) => {
        this.metrics.recordTaskExecution(durationMs);
        this.updatedAtMs = Date.now();
        this.onStateChange?.();
      },
      onTaskError: (taskId, error) => {
        this.handleModuleFailure(`Scheduled task "${taskId}" failed`, error);
      },
    });

    this.context = createSimulationContext({
      sessionId: this.sessionId,
      deviceId: this.deviceId,
      moduleId: this.moduleId,
      deviceProfile: deps.device.profile,
      peripherals: this.peripherals,
      eventBus: this.eventBus,
      scheduler: this.scheduler,
      logger: this.logger,
      seed: this.seed,
      onWarning: () => this.metrics.incrementWarnings(),
      onError: () => this.metrics.incrementErrors(),
    });
  }

  public getLifecycleState(): SimulationLifecycleState {
    return this.lifecycle.getState();
  }

  public getPeripherals(): ManagedPeripheralSet {
    return this.peripherals;
  }

  public getScheduler(): SimulationScheduler {
    return this.scheduler;
  }

  public async initialize(): Promise<SimulationSessionSnapshot> {
    this.assertNotDisposed();
    this.lifecycle.transitionTo('initialized');
    this.lastError = null;

    try {
      await this.moduleInstance.initialize(this.context);
      this.metrics.incrementModuleInit();
      this.updatedAtMs = Date.now();
      this.eventBus.publish(
        'module:initialized',
        {
          sessionId: this.sessionId,
          deviceId: this.deviceId,
          moduleId: this.moduleId,
          seed: this.seed,
        },
        { source: `session:${this.sessionId}`, sessionId: this.sessionId },
      );
      this.onStateChange?.();
      return this.getSnapshot();
    } catch (error) {
      throw this.handleModuleFailure('Module initialization failed', error);
    }
  }

  public async start(): Promise<SimulationSessionSnapshot> {
    this.assertNotDisposed();
    if (this.lifecycle.getState() === 'created') {
      await this.initialize();
    }
    this.lifecycle.transitionTo('running');
    this.scheduler.resume();

    try {
      await this.moduleInstance.start();
      this.metrics.incrementModuleStart();
      this.updatedAtMs = Date.now();
      this.eventBus.publish(
        'module:started',
        {
          sessionId: this.sessionId,
          deviceId: this.deviceId,
          moduleId: this.moduleId,
          mode: this.mode,
        },
        { source: `session:${this.sessionId}`, sessionId: this.sessionId },
      );
      this.onStateChange?.();
      return this.getSnapshot();
    } catch (error) {
      throw this.handleModuleFailure('Module start failed', error);
    }
  }

  public async pause(): Promise<SimulationSessionSnapshot> {
    this.assertNotDisposed();
    this.lifecycle.transitionTo('paused');
    this.scheduler.pause();

    try {
      await this.moduleInstance.pause();
      this.updatedAtMs = Date.now();
      this.eventBus.publish(
        'module:paused',
        {
          sessionId: this.sessionId,
          deviceId: this.deviceId,
          moduleId: this.moduleId,
        },
        { source: `session:${this.sessionId}`, sessionId: this.sessionId },
      );
      this.onStateChange?.();
      return this.getSnapshot();
    } catch (error) {
      throw this.handleModuleFailure('Module pause failed', error);
    }
  }

  public async resume(): Promise<SimulationSessionSnapshot> {
    this.assertNotDisposed();
    if (this.lifecycle.getState() !== 'paused') {
      throw new SimulationError(
        'INVALID_TRANSITION',
        `Cannot resume session "${this.sessionId}" from state "${this.lifecycle.getState()}". Session must be paused.`,
        { sessionId: this.sessionId, state: this.lifecycle.getState() },
      );
    }
    this.lifecycle.transitionTo('running');
    this.scheduler.resume();

    try {
      await this.moduleInstance.resume();
      this.updatedAtMs = Date.now();
      this.eventBus.publish(
        'module:resumed',
        {
          sessionId: this.sessionId,
          deviceId: this.deviceId,
          moduleId: this.moduleId,
        },
        { source: `session:${this.sessionId}`, sessionId: this.sessionId },
      );
      this.onStateChange?.();
      return this.getSnapshot();
    } catch (error) {
      throw this.handleModuleFailure('Module resume failed', error);
    }
  }

  public async stop(reason = 'User requested stop'): Promise<SimulationSessionSnapshot> {
    this.assertNotDisposed();
    this.lifecycle.transitionTo('stopped');
    this.scheduler.cancelAll();

    try {
      await this.moduleInstance.stop();
      this.updatedAtMs = Date.now();
      this.eventBus.publish(
        'module:stopped',
        {
          sessionId: this.sessionId,
          deviceId: this.deviceId,
          moduleId: this.moduleId,
          reason,
        },
        { source: `session:${this.sessionId}`, sessionId: this.sessionId },
      );
      this.onStateChange?.();
      return this.getSnapshot();
    } catch (error) {
      throw this.handleModuleFailure('Module stop failed', error);
    }
  }

  public async reset(): Promise<SimulationSessionSnapshot> {
    this.assertNotDisposed();
    this.scheduler.reset();
    this.context.prng.reset(this.seed);
    this.peripherals.resetAll();
    this.lastError = null;
    this.lifecycle.transitionTo('initialized');

    try {
      await this.moduleInstance.reset();
      this.updatedAtMs = Date.now();
      this.eventBus.publish(
        'simulation:reset',
        {
          sessionId: this.sessionId,
          deviceId: this.deviceId,
          moduleId: this.moduleId,
          seed: this.seed,
        },
        { source: `session:${this.sessionId}`, sessionId: this.sessionId },
      );
      this.onStateChange?.();
      return this.getSnapshot();
    } catch (error) {
      throw this.handleModuleFailure('Module reset failed', error);
    }
  }

  public step(deltaMs = 500): SimulationSessionSnapshot {
    this.assertNotDisposed();
    const state = this.lifecycle.getState();
    if (state !== 'running' && state !== 'paused' && state !== 'initialized') {
      throw new SimulationError(
        'INVALID_TRANSITION',
        `Cannot step simulation in "${state}" state.`,
        { sessionId: this.sessionId, state },
      );
    }
    this.scheduler.step(deltaMs);
    this.updatedAtMs = Date.now();
    this.onStateChange?.();
    return this.getSnapshot();
  }

  public setSpeed(speed: SimulationSpeed): SimulationSessionSnapshot {
    this.assertNotDisposed();
    this.scheduler.setSpeed(speed);
    this.updatedAtMs = Date.now();
    this.onStateChange?.();
    return this.getSnapshot();
  }

  public async triggerAction(
    action: string,
    payload?: Record<string, unknown>,
  ): Promise<SimulationSessionSnapshot> {
    this.assertNotDisposed();
    const state = this.lifecycle.getState();
    if (state === 'disposed' || state === 'error') {
      throw new SimulationError(
        'INVALID_TRANSITION',
        `Cannot trigger module action while session is in "${state}" state.`,
        { sessionId: this.sessionId, action, state },
      );
    }

    if (!this.moduleInstance.triggerAction) {
      throw new SimulationError(
        'MODULE_EXECUTION_ERROR',
        `Module "${this.moduleId}" does not implement triggerAction("${action}").`,
        { moduleId: this.moduleId, action },
      );
    }

    try {
      await this.moduleInstance.triggerAction(action, payload);
      this.updatedAtMs = Date.now();
      this.onStateChange?.();
      return this.getSnapshot();
    } catch (error) {
      if (
        error instanceof SimulationError &&
        (error.code === 'INVALID_GPIO_OPERATION' ||
          error.code === 'INVALID_PERIPHERAL_INPUT' ||
          error.code === 'STORAGE_LIMIT_EXCEEDED')
      ) {
        this.metrics.incrementErrors();
        this.logger.record({
          level: 'error',
          category: 'peripheral',
          sessionId: this.sessionId,
          deviceId: this.deviceId,
          moduleId: this.moduleId,
          message: error.message,
          data: error.details,
        });
        this.eventBus.publish(
          'simulation:error',
          {
            sessionId: this.sessionId,
            deviceId: this.deviceId,
            moduleId: this.moduleId,
            code: error.code,
            message: error.message,
          },
          { source: `session:${this.sessionId}`, sessionId: this.sessionId },
        );
        this.lastError = { code: error.code, message: error.message };
        this.onStateChange?.();
        throw error;
      }
      throw this.handleModuleFailure(`Action "${action}" failed`, error);
    }
  }

  public async dispose(): Promise<void> {
    if (this.lifecycle.getState() === 'disposed') return;
    if (this.disposingPromise) {
      await this.disposingPromise;
      return;
    }

    this.disposingPromise = (async () => {
      this.scheduler.dispose();
      try {
        await this.moduleInstance.dispose();
      } catch {
        // Ensure peripheral & lifecycle disposal completes even if module cleanup throws
      }
      this.peripherals.disposeAll();
      if (this.lifecycle.getState() !== 'disposed') {
        this.lifecycle.transitionTo('disposed');
      }
      this.updatedAtMs = Date.now();
      this.metrics.incrementSessionsDisposed();
      this.onStateChange?.();
    })();

    await this.disposingPromise;
  }

  public getSnapshot(): SimulationSessionSnapshot {
    let moduleState: Record<string, unknown> = {};
    try {
      moduleState = this.moduleInstance.getState();
    } catch {
      moduleState = { error: 'Unavailable' };
    }

    return {
      sessionId: this.sessionId,
      deviceId: this.deviceId,
      moduleId: this.moduleId,
      moduleName: this.moduleName,
      lifecycleState: this.lifecycle.getState(),
      mode: this.mode,
      speed: this.scheduler.getSpeed(),
      seed: this.seed,
      virtualTimeMs: this.scheduler.getVirtualTimeMs(),
      tickCount: this.scheduler.getTickCount(),
      moduleState,
      peripherals: {
        display: this.peripherals.display.getState(),
        buttons: this.peripherals.buttons.getState(),
        battery: this.peripherals.battery.getState(),
        storage: this.peripherals.storage.getState(),
        gpio: this.peripherals.gpio.getState(),
      },
      lastError: this.lastError,
      createdAtMs: this.createdAtMs,
      updatedAtMs: this.updatedAtMs,
    };
  }

  private handleModuleFailure(prefix: string, error: unknown): SimulationError {
    this.scheduler.cancelAll();
    const simError =
      error instanceof SimulationError
        ? error
        : new SimulationError(
            'MODULE_EXECUTION_ERROR',
            `${prefix}: ${error instanceof Error ? error.message : String(error)}`,
            { sessionId: this.sessionId, moduleId: this.moduleId },
            error,
          );

    if (this.lifecycle.canTransitionTo('error')) {
      this.lifecycle.transitionTo('error');
    }
    this.lastError = { code: simError.code, message: simError.message };
    this.updatedAtMs = Date.now();
    this.metrics.incrementErrors();

    this.logger.record({
      level: 'error',
      category: 'module',
      sessionId: this.sessionId,
      deviceId: this.deviceId,
      moduleId: this.moduleId,
      message: simError.message,
      data: { code: simError.code },
    });

    this.eventBus.publish(
      'simulation:error',
      {
        sessionId: this.sessionId,
        deviceId: this.deviceId,
        moduleId: this.moduleId,
        code: simError.code,
        message: simError.message,
      },
      { source: `session:${this.sessionId}`, sessionId: this.sessionId },
    );

    this.onStateChange?.();
    return simError;
  }

  private assertNotDisposed(): void {
    if (this.lifecycle.getState() === 'disposed') {
      throw new SimulationError(
        'INVALID_TRANSITION',
        `Simulation session "${this.sessionId}" has already been disposed.`,
        { sessionId: this.sessionId },
      );
    }
  }
}
