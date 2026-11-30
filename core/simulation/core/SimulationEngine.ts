import type { DeviceId, DeviceProfile } from '@/types/device';
import {
  SimulationEventBus,
  SimulationEventHandler,
  WildcardEventHandler,
} from '@/core/simulation/core/SimulationEventBus';
import { SimulationRegistry } from '@/core/simulation/core/SimulationRegistry';
import { SimulationSession } from '@/core/simulation/core/SimulationSession';
import { DeviceStateMachine } from '@/core/simulation/devices/DeviceStateMachine';
import {
  assertModuleCompatibility,
  validateModuleCompatibility,
} from '@/core/simulation/devices/DeviceCapabilities';
import { registerDefaultSimulationModules } from '@/core/simulation/modules';
import { LogFilter, SimulationLogger } from '@/core/simulation/diagnostics/SimulationLogger';
import { SimulationMetrics } from '@/core/simulation/diagnostics/SimulationMetrics';
import {
  CreateSessionOptions,
  DeviceRuntimePowerState,
  ModuleCompatibilityResult,
  RegisteredDeviceDescriptor,
  SimulationConfig,
  SimulationConfigSchema,
  SimulationEngineSnapshot,
  SimulationError,
  SimulationEventPayloadMap,
  SimulationEventType,
  SimulationLogEntry,
  SimulationMetricsSnapshot,
  SimulationModuleDescriptor,
  SimulationModuleFactory,
  SimulationSessionSnapshot,
  SimulationSpeed,
} from '@/core/simulation/types';

export type EngineSnapshotListener = (snapshot: SimulationEngineSnapshot) => void;

export class SimulationEngine {
  private readonly config: SimulationConfig;
  private readonly registry = new SimulationRegistry();
  private readonly logger: SimulationLogger;
  private readonly metrics = new SimulationMetrics();
  private readonly eventBus: SimulationEventBus;
  private readonly deviceStateMachines = new Map<DeviceId, DeviceStateMachine>();
  private readonly snapshotListeners = new Set<EngineSnapshotListener>();

  private initialized = false;
  private disposed = false;
  private sessionSeq = 0;

  constructor(partialConfig: Partial<SimulationConfig> = {}) {
    this.config = SimulationConfigSchema.parse(partialConfig);
    this.logger = new SimulationLogger(this.config.maxLogEntries);
    this.eventBus = new SimulationEventBus(this.config.maxEventListeners, {
      onPublish: (event, deliveredCount) => {
        this.metrics.incrementEventsPublished();
        this.metrics.incrementEventsDelivered(deliveredCount);
        this.logger.record({
          level: event.type === 'simulation:error' ? 'error' : 'info',
          category: event.type.startsWith('device:')
            ? 'device'
            : event.type.startsWith('peripheral:')
              ? 'peripheral'
              : 'engine',
          eventType: event.type,
          sessionId: event.sessionId,
          deviceId:
            typeof (event.payload as { deviceId?: unknown }).deviceId === 'string'
              ? ((event.payload as { deviceId: DeviceId }).deviceId)
              : undefined,
          moduleId:
            typeof (event.payload as { moduleId?: unknown }).moduleId === 'string'
              ? ((event.payload as { moduleId: string }).moduleId)
              : undefined,
          message: `Event ${event.type}`,
          data: event.payload as Record<string, unknown>,
        });
        this.notifySnapshotListeners();
      },
      onListenerError: (event, error) => {
        this.metrics.incrementErrors();
        this.logger.record({
          level: 'error',
          category: 'diagnostics',
          eventType: event.type,
          message: `Listener error on "${event.type}": ${error instanceof Error ? error.message : String(error)}`,
        });
      },
      onListenerCountChange: (count) => {
        this.metrics.setActiveListeners(count);
      },
      onMaxListenersExceeded: (activeCount, maxListeners) => {
        this.metrics.incrementWarnings();
        this.logger.record({
          level: 'warn',
          category: 'diagnostics',
          message: `Event bus listener count (${activeCount}) exceeded configured ceiling (${maxListeners}). Verify unsubscribe cleanup.`,
        });
      },
    });
  }

  public initialize(options: { registerDefaults?: boolean } = {}): void {
    if (this.disposed) {
      throw new SimulationError(
        'ENGINE_DISPOSED',
        'Cannot initialize a disposed SimulationEngine. Create a new instance instead.',
      );
    }
    if (this.initialized) {
      throw new SimulationError(
        'ENGINE_ALREADY_INITIALIZED',
        'SimulationEngine is already initialized.',
      );
    }

    const shouldRegisterDefaults = options.registerDefaults ?? true;
    if (shouldRegisterDefaults) {
      this.registry.devices.registerDefaults();
      for (const dev of this.registry.devices.listAll()) {
        this.deviceStateMachines.set(dev.id, new DeviceStateMachine(dev.powerState));
      }
      registerDefaultSimulationModules(this.registry.modules);
    }

    this.initialized = true;
    this.logger.record({
      level: 'info',
      category: 'engine',
      message: 'SimulationEngine initialized',
      data: {
        devices: this.registry.devices.listAll().map((d) => d.id),
        modules: this.registry.modules.listAll().map((m) => m.id),
      },
    });
    this.notifySnapshotListeners();
  }

  public isInitialized(): boolean {
    return this.initialized;
  }

  public isDisposed(): boolean {
    return this.disposed;
  }

  public registerDevice(profile: DeviceProfile): RegisteredDeviceDescriptor {
    this.assertReady();
    const descriptor = this.registry.devices.register(profile);
    this.deviceStateMachines.set(descriptor.id, new DeviceStateMachine(descriptor.powerState));
    this.logger.record({
      level: 'info',
      category: 'device',
      deviceId: descriptor.id,
      message: `Registered virtual device ${descriptor.profile.name}`,
    });
    this.notifySnapshotListeners();
    return descriptor;
  }

  public registerModule(factory: SimulationModuleFactory): SimulationModuleDescriptor {
    this.assertReady();
    const descriptor = this.registry.modules.register(factory);
    this.logger.record({
      level: 'info',
      category: 'module',
      moduleId: descriptor.id,
      message: `Registered simulation module ${descriptor.name} (${descriptor.id})`,
    });
    this.notifySnapshotListeners();
    return descriptor;
  }

  public listDevices(): RegisteredDeviceDescriptor[] {
    return this.registry.devices.listAll();
  }

  public getDevice(deviceId: DeviceId): RegisteredDeviceDescriptor {
    return this.registry.devices.get(deviceId);
  }

  public listModules(): SimulationModuleDescriptor[] {
    return this.registry.modules.listAll();
  }

  public checkCompatibility(deviceId: DeviceId, moduleId: string): ModuleCompatibilityResult {
    this.assertReady();
    const device = this.registry.devices.get(deviceId);
    const moduleDescriptor = this.registry.modules.getDescriptor(moduleId);
    return validateModuleCompatibility(device, moduleDescriptor);
  }

  public setDevicePowerState(
    deviceId: DeviceId,
    targetState: DeviceRuntimePowerState,
    options: { instant?: boolean } = {},
  ): RegisteredDeviceDescriptor {
    this.assertReady();
    const device = this.registry.devices.get(deviceId);
    const machine = this.deviceStateMachines.get(deviceId) ?? new DeviceStateMachine(device.powerState);
    this.deviceStateMachines.set(deviceId, machine);

    const previousState = machine.getState();
    const nextState = machine.transition(targetState);
    const updated = this.registry.devices.updatePowerState(deviceId, nextState);

    if (nextState === 'on' && previousState !== 'on') {
      this.eventBus.publish(
        'device:power-on',
        { deviceId, previousState, instant: options.instant },
        { source: `device:${deviceId}` },
      );
    } else if (nextState === 'off' && previousState !== 'off') {
      this.eventBus.publish(
        'device:power-off',
        { deviceId, previousState, instant: options.instant },
        { source: `device:${deviceId}` },
      );
    } else if (nextState === 'restarting') {
      this.eventBus.publish(
        'device:restart',
        { deviceId, instant: options.instant },
        { source: `device:${deviceId}` },
      );
    }

    this.notifySnapshotListeners();
    return updated;
  }

  public async createSession(options: CreateSessionOptions): Promise<SimulationSessionSnapshot> {
    this.assertReady();
    const device = this.registry.devices.get(options.deviceId);
    const moduleDescriptor = this.registry.modules.getDescriptor(options.moduleId);

    // Validate capabilities strictly before instantiating a session
    assertModuleCompatibility(device, moduleDescriptor);

    this.sessionSeq += 1;
    const sessionId =
      options.sessionId?.trim() || `sim-${options.deviceId}-${options.moduleId}-${this.sessionSeq}`;

    const moduleInstance = this.registry.modules.instantiate(options.moduleId);
    const session = new SimulationSession({
      sessionId,
      device,
      moduleInstance,
      seed: options.seed ?? this.config.defaultSeed,
      mode: options.mode ?? moduleDescriptor.defaultMode,
      speed: options.speed ?? this.config.defaultSpeed,
      eventBus: this.eventBus,
      logger: this.logger,
      metrics: this.metrics,
      storageAdapter: options.storageAdapter,
      onStateChange: () => this.notifySnapshotListeners(),
    });

    this.registry.addSession(session);
    this.metrics.incrementSessionsCreated();

    try {
      const snapshot = await session.initialize();
      this.notifySnapshotListeners();
      return snapshot;
    } catch (error) {
      await session.dispose();
      this.registry.removeSession(sessionId);
      throw error;
    }
  }

  public getSession(sessionId: string): SimulationSession {
    this.assertReady();
    return this.registry.getSession(sessionId);
  }

  public listSessions(): SimulationSessionSnapshot[] {
    return this.registry.listSessions().map((session) => session.getSnapshot());
  }

  public async startSession(sessionId: string): Promise<SimulationSessionSnapshot> {
    this.assertReady();
    return this.registry.getSession(sessionId).start();
  }

  public async pauseSession(sessionId: string): Promise<SimulationSessionSnapshot> {
    this.assertReady();
    return this.registry.getSession(sessionId).pause();
  }

  public async resumeSession(sessionId: string): Promise<SimulationSessionSnapshot> {
    this.assertReady();
    return this.registry.getSession(sessionId).resume();
  }

  public async stopSession(
    sessionId: string,
    reason?: string,
  ): Promise<SimulationSessionSnapshot> {
    this.assertReady();
    return this.registry.getSession(sessionId).stop(reason);
  }

  public async resetSession(sessionId: string): Promise<SimulationSessionSnapshot> {
    this.assertReady();
    return this.registry.getSession(sessionId).reset();
  }

  public stepSession(sessionId: string, deltaMs = 500): SimulationSessionSnapshot {
    this.assertReady();
    return this.registry.getSession(sessionId).step(deltaMs);
  }

  public setSessionSpeed(
    sessionId: string,
    speed: SimulationSpeed,
  ): SimulationSessionSnapshot {
    this.assertReady();
    return this.registry.getSession(sessionId).setSpeed(speed);
  }

  public async triggerSessionAction(
    sessionId: string,
    action: string,
    payload?: Record<string, unknown>,
  ): Promise<SimulationSessionSnapshot> {
    this.assertReady();
    return this.registry.getSession(sessionId).triggerAction(action, payload);
  }

  public async disposeSession(sessionId: string): Promise<void> {
    this.assertReady();
    const session = this.registry.getSession(sessionId);
    await session.dispose();
    this.registry.removeSession(sessionId);
    this.notifySnapshotListeners();
  }

  public publish<K extends SimulationEventType>(
    type: K,
    payload: SimulationEventPayloadMap[K],
    options: { source?: string; sessionId?: string } = {},
  ): void {
    this.assertNotDisposed();
    this.eventBus.publish(type, payload, {
      source: options.source ?? 'phase9-platform',
      sessionId: options.sessionId,
    });
  }

  public subscribe<K extends SimulationEventType>(
    type: K,
    handler: SimulationEventHandler<K>,
  ): () => void;
  public subscribe(type: '*', handler: WildcardEventHandler): () => void;
  public subscribe(
    type: SimulationEventType | '*',
    handler: SimulationEventHandler<never> | WildcardEventHandler,
  ): () => void {
    this.assertNotDisposed();
    if (type === '*') {
      return this.eventBus.subscribe('*', handler as WildcardEventHandler);
    }
    return this.eventBus.subscribe(type, handler as SimulationEventHandler);
  }

  public subscribeSnapshot(listener: EngineSnapshotListener): () => void {
    this.assertNotDisposed();
    this.snapshotListeners.add(listener);
    let unsubscribed = false;
    return () => {
      if (unsubscribed) return;
      unsubscribed = true;
      this.snapshotListeners.delete(listener);
    };
  }

  public getEventListenerCount(type?: SimulationEventType): number {
    return this.eventBus.getListenerCount(type);
  }

  public getLogs(filter?: LogFilter): SimulationLogEntry[] {
    return this.logger.getLogs(filter);
  }

  public clearLogs(): void {
    this.logger.clear();
    this.notifySnapshotListeners();
  }

  public getMetrics(): SimulationMetricsSnapshot {
    return this.metrics.getSnapshot();
  }

  public getSnapshot(): SimulationEngineSnapshot {
    return {
      initialized: this.initialized,
      disposed: this.disposed,
      devices: this.listDevices(),
      modules: this.listModules(),
      sessions: this.listSessions(),
      metrics: this.metrics.getSnapshot(),
      recentLogs: this.logger.getLogs().slice(-150),
    };
  }

  public async dispose(): Promise<void> {
    if (this.disposed) return;

    const sessions = this.registry.listSessions();
    for (const session of sessions) {
      await session.dispose();
    }

    this.registry.clearAll();
    this.deviceStateMachines.clear();
    this.eventBus.clear();
    this.snapshotListeners.clear();
    this.initialized = false;
    this.disposed = true;
  }

  private notifySnapshotListeners(): void {
    if (this.disposed || this.snapshotListeners.size === 0) return;
    const snapshot = this.getSnapshot();
    for (const listener of Array.from(this.snapshotListeners)) {
      try {
        listener(snapshot);
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  private assertNotDisposed(): void {
    if (this.disposed) {
      throw new SimulationError(
        'ENGINE_DISPOSED',
        'SimulationEngine has been disposed and cannot accept further operations.',
      );
    }
  }

  private assertReady(): void {
    this.assertNotDisposed();
    if (!this.initialized) {
      throw new SimulationError(
        'ENGINE_NOT_INITIALIZED',
        'SimulationEngine must be initialized before performing operations.',
      );
    }
  }
}
