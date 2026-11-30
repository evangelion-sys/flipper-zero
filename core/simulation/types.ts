import { z } from 'zod';
import type { CertaintyStatus, DeviceId, DeviceProfile } from '@/types/device';
import { DeviceIdSchema } from '@/types/device';
import type { FsNode } from '@/core/filesystem/types';

export type { CertaintyStatus, DeviceId, DeviceProfile };
export { DeviceIdSchema };

export const SimulationSpeedSchema = z.union([
  z.literal(0.25),
  z.literal(0.5),
  z.literal(1),
  z.literal(2),
  z.literal(4),
]);

export type SimulationSpeed = z.infer<typeof SimulationSpeedSchema>;

export const SimulationModeSchema = z.enum(['interactive', 'scheduled', 'step-replay']);
export type SimulationMode = z.infer<typeof SimulationModeSchema>;

export type SimulationLifecycleState =
  | 'created'
  | 'initialized'
  | 'running'
  | 'paused'
  | 'stopped'
  | 'disposed'
  | 'error';

export type DeviceRuntimePowerState = 'off' | 'booting' | 'on' | 'shutting-down' | 'restarting' | 'error';

export type SimulationLogLevel = 'debug' | 'info' | 'warn' | 'error';

export type PeripheralKind = 'display' | 'buttons' | 'battery' | 'storage' | 'gpio';

export type SimulationErrorCode =
  | 'ENGINE_NOT_INITIALIZED'
  | 'ENGINE_ALREADY_INITIALIZED'
  | 'ENGINE_DISPOSED'
  | 'DUPLICATE_DEVICE_ID'
  | 'DEVICE_NOT_FOUND'
  | 'DUPLICATE_MODULE_ID'
  | 'MODULE_NOT_FOUND'
  | 'SESSION_NOT_FOUND'
  | 'INCOMPATIBLE_CAPABILITY'
  | 'INVALID_TRANSITION'
  | 'MODULE_EXECUTION_ERROR'
  | 'INVALID_PERIPHERAL_INPUT'
  | 'INVALID_GPIO_OPERATION'
  | 'STORAGE_LIMIT_EXCEEDED'
  | 'PERIPHERAL_ERROR'
  | 'EVENT_VALIDATION_ERROR'
  | 'SCHEDULER_ERROR';

export class SimulationError extends Error {
  public readonly code: SimulationErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: SimulationErrorCode,
    message: string,
    details?: Record<string, unknown>,
    cause?: unknown,
  ) {
    super(message);
    this.name = 'SimulationError';
    this.code = code;
    this.details = details;
    if (cause !== undefined) {
      (this as Error & { cause?: unknown }).cause = cause;
    }
  }
}

export const SimulationEventPayloadSchemas = {
  'device:power-on': z.object({
    deviceId: DeviceIdSchema,
    previousState: z.string(),
    instant: z.boolean().optional(),
  }),
  'device:power-off': z.object({
    deviceId: DeviceIdSchema,
    previousState: z.string(),
    instant: z.boolean().optional(),
  }),
  'device:restart': z.object({
    deviceId: DeviceIdSchema,
    instant: z.boolean().optional(),
  }),
  'module:initialized': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    moduleId: z.string(),
    seed: z.number(),
  }),
  'module:started': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    moduleId: z.string(),
    mode: SimulationModeSchema,
  }),
  'module:paused': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    moduleId: z.string(),
  }),
  'module:resumed': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    moduleId: z.string(),
  }),
  'module:stopped': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    moduleId: z.string(),
    reason: z.string().optional(),
  }),
  'simulation:reset': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    moduleId: z.string(),
    seed: z.number(),
  }),
  'peripheral:changed': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    peripheralId: z.string(),
    peripheralKind: z.enum(['display', 'buttons', 'battery', 'storage', 'gpio']),
    summary: z.string(),
  }),
  'experiment:completed': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    moduleId: z.string(),
    summary: z.string(),
    synthetic: z.literal(true),
  }),
  'lab:signal-generated': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    labId: z.string(),
    summary: z.string(),
    seed: z.number(),
    synthetic: z.literal(true),
  }),
  'lab:challenge-validated': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    labId: z.string(),
    challengeId: z.string(),
    passed: z.boolean(),
    summary: z.string(),
  }),
  'logic:signal-frame': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    sourceLab: z.enum(['workbench', 'gpio', 'uart', 'spi', 'i2c']),
    protocolHint: z.enum(['digital', 'uart', 'spi', 'i2c']),
    sampleRateHz: z.number().positive(),
    timeStepUs: z.number().positive(),
    summary: z.string(),
    channels: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          color: z.string(),
          samples: z.array(z.union([z.literal(0), z.literal(1)])),
        }),
      )
      .min(1)
      .max(4),
    markers: z
      .array(
        z.object({
          sampleIndex: z.number().int().min(0),
          label: z.string(),
        }),
      )
      .optional(),
    meta: z.record(z.string(), z.unknown()).optional(),
  }),
  'circuit:evaluated': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    activeComponents: z.number().int().min(0),
    warningsCount: z.number().int().min(0),
    ledLitCount: z.number().int().min(0),
    summary: z.string(),
    synthetic: z.literal(true),
  }),
  'os:app-opened': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    appId: z.string(),
    windowId: z.string(),
    title: z.string(),
  }),
  'os:app-closed': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    appId: z.string(),
    windowId: z.string(),
  }),
  'os:window-focused': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    appId: z.string(),
    windowId: z.string(),
  }),
  'os:command-executed': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    command: z.string(),
    exitCode: z.number().int(),
    cwd: z.string(),
    summary: z.string(),
  }),
  'os:file-modified': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    path: z.string(),
    action: z.enum(['created', 'updated', 'deleted', 'chmod', 'chown']),
    actor: z.string(),
  }),
  'os:process-started': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    pid: z.number().int().positive(),
    name: z.string(),
    owner: z.string(),
  }),
  'os:process-stopped': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    pid: z.number().int().positive(),
    name: z.string(),
    reason: z.string(),
  }),
  'os:service-changed': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    serviceName: z.string(),
    status: z.enum(['active', 'inactive', 'restarting']),
    action: z.enum(['start', 'stop', 'restart']),
  }),
  'net:interface-changed': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    nodeId: z.string(),
    interfaceName: z.string(),
    ipCidr: z.string(),
    up: z.boolean(),
  }),
  'net:packet-generated': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    packetId: z.string(),
    protocol: z.string(),
    srcIp: z.string(),
    dstIp: z.string(),
    synthetic: z.literal(true),
  }),
  'net:packet-delivered': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    packetId: z.string(),
    protocol: z.string(),
    status: z.enum(['delivered', 'dropped-firewall', 'unreachable', 'timed-out']),
    latencyMs: z.number().nonnegative(),
  }),
  'net:connection-changed': z.object({
    sessionId: z.string(),
    deviceId: DeviceIdSchema,
    kind: z.enum(['topology-link', 'wifi', 'ble']),
    summary: z.string(),
    connected: z.boolean(),
  }),
  'simulation:error': z.object({
    sessionId: z.string().optional(),
    deviceId: DeviceIdSchema.optional(),
    moduleId: z.string().optional(),
    code: z.string(),
    message: z.string(),
  }),
  'scenario:transitioned': z.object({
    scenarioId: z.string(),
    fromStatus: z.string(),
    toStatus: z.string(),
    reason: z.string().optional(),
  }),
  'scenario:task-validated': z.object({
    scenarioId: z.string(),
    taskId: z.string(),
    passed: z.boolean(),
    summary: z.string(),
  }),
  'fault:injected': z.object({
    scopeId: z.string(),
    faultId: z.string(),
    category: z.string(),
    targetModuleId: z.string(),
    summary: z.string(),
  }),
  'fault:cleared': z.object({
    scopeId: z.string(),
    faultId: z.string(),
    summary: z.string(),
  }),
  'snapshot:saved': z.object({
    snapshotId: z.string(),
    scope: z.enum(['scenario', 'sandbox']),
    scopeId: z.string(),
    kind: z.enum(['initial', 'checkpoint', 'current']),
    label: z.string(),
  }),
  'snapshot:restored': z.object({
    snapshotId: z.string(),
    scope: z.enum(['scenario', 'sandbox']),
    scopeId: z.string(),
    label: z.string(),
  }),
  'sandbox:lifecycle': z.object({
    sandboxId: z.string(),
    deviceId: DeviceIdSchema,
    action: z.enum(['created', 'started', 'stopped', 'reset', 'disposed']),
    moduleCount: z.number().int().min(0),
  }),
} as const;

export type SimulationEventType = keyof typeof SimulationEventPayloadSchemas;

export type SimulationEventPayloadMap = {
  [K in SimulationEventType]: z.infer<(typeof SimulationEventPayloadSchemas)[K]>;
};

export interface SimulationEvent<K extends SimulationEventType = SimulationEventType> {
  id: string;
  sequence: number;
  type: K;
  timestampMs: number;
  source: string;
  sessionId?: string;
  payload: SimulationEventPayloadMap[K];
}

export const SimulationConfigSchema = z.object({
  maxLogEntries: z.number().int().min(50).max(5000).default(500),
  maxEventListeners: z.number().int().min(10).max(1000).default(100),
  defaultSeed: z.number().int().default(1337),
  defaultSpeed: SimulationSpeedSchema.default(1),
});

export type SimulationConfig = z.infer<typeof SimulationConfigSchema>;

export interface SimulationLogEntry {
  id: string;
  sequence: number;
  timestampMs: number;
  level: SimulationLogLevel;
  category: 'engine' | 'device' | 'module' | 'peripheral' | 'scheduler' | 'diagnostics';
  eventType?: SimulationEventType;
  sessionId?: string;
  deviceId?: DeviceId;
  moduleId?: string;
  message: string;
  data?: Record<string, unknown>;
}

export interface SimulationMetricsSnapshot {
  eventsPublished: number;
  eventsDelivered: number;
  scheduledTicksExecuted: number;
  moduleInitCount: number;
  moduleStartCount: number;
  errorsRecorded: number;
  warningsRecorded: number;
  lastTaskDurationMs: number;
  totalTaskExecutionMs: number;
  averageTaskDurationMs: number;
  activeListeners: number;
  activeListenersPeak: number;
  sessionsCreated: number;
  sessionsDisposed: number;
}

export interface ModuleCompatibilityResult {
  compatible: boolean;
  deviceId: DeviceId;
  moduleId: string;
  missingCapabilities: string[];
  missingPeripherals: PeripheralKind[];
  unsupportedDevice: boolean;
  reason?: string;
}

export interface RegisteredDeviceDescriptor {
  id: DeviceId;
  profile: DeviceProfile;
  hardwareCertainty: CertaintyStatus;
  supportedPeripherals: PeripheralKind[];
  powerState: DeviceRuntimePowerState;
  registeredAtMs: number;
}

export interface DisplayPeripheralState {
  powered: boolean;
  brightness: number;
  width: number;
  height: number;
  resolutionLabel: string;
  screenTitle: string;
  lines: string[];
  refreshCount: number;
}

export type VirtualButtonId = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'launcher';

export interface ButtonsPeripheralState {
  supportedButtons: VirtualButtonId[];
  pressedButtons: VirtualButtonId[];
  pressCounts: Record<string, number>;
  lastButton: VirtualButtonId | null;
  totalPresses: number;
}

export interface BatteryPeripheralState {
  chargePercent: number;
  isCharging: boolean;
  lowBatteryThreshold: number;
  isLowBattery: boolean;
  drainRatePerTick: number;
  chargeRatePerTick: number;
  ticksApplied: number;
}

export interface StoragePeripheralState {
  capacityBytes: number;
  usedBytes: number;
  nodeCount: number;
  lastOperation: string | null;
  nodes: FsNode[];
}

export type GpioPinRole = 'digital' | 'power' | 'ground' | 'uart' | 'debug';
export type GpioPinMode = 'input' | 'output' | 'fixed';
export type GpioLogicLevel = 'HIGH' | 'LOW';

export interface GpioPinState {
  id: string;
  pinNumber: number;
  label: string;
  role: GpioPinRole;
  mode: GpioPinMode;
  level: GpioLogicLevel;
  toggleCount: number;
}

export interface GpioPeripheralState {
  headerLabel: string;
  pins: Record<string, GpioPinState>;
  transitionCount: number;
}

export interface PeripheralSnapshotMap {
  display: DisplayPeripheralState;
  buttons: ButtonsPeripheralState;
  battery: BatteryPeripheralState;
  storage: StoragePeripheralState;
  gpio: GpioPeripheralState;
}

export interface VirtualPeripheral<TState> {
  readonly id: string;
  readonly kind: PeripheralKind;
  readonly deviceId: DeviceId;
  getState(): TState;
  reset(): void;
  dispose(): void;
}

export interface StorageBridgeAdapter {
  readNodes: () => FsNode[];
  writeNodes: (nodes: FsNode[]) => void;
}

export interface SimulationModuleDescriptor {
  id: string;
  name: string;
  version: string;
  description: string;
  supportedDevices: DeviceId[];
  requiredCapabilities: string[];
  /** Optional alternative capabilities where any match satisfies a required capability check (e.g. ble vs bluetooth-dual). */
  capabilityAlternatives?: string[];
  requiredPeripherals: PeripheralKind[];
  defaultMode: SimulationMode;
  syntheticOnly: true;
}

export interface SimulationModule<TState = Record<string, unknown>> {
  readonly descriptor: SimulationModuleDescriptor;
  initialize(context: SimulationContext): void | Promise<void>;
  start(): void | Promise<void>;
  pause(): void | Promise<void>;
  resume(): void | Promise<void>;
  stop(): void | Promise<void>;
  reset(): void | Promise<void>;
  dispose(): void | Promise<void>;
  getState(): TState;
  triggerAction?(action: string, payload?: Record<string, unknown>): void | Promise<void>;
}

export type SimulationModuleFactory<TState = Record<string, unknown>> = () => SimulationModule<TState>;

export interface SeededPrng {
  readonly initialSeed: number;
  next(): number;
  nextInt(minInclusive: number, maxInclusive: number): number;
  nextFloat(minInclusive: number, maxExclusive: number): number;
  pick<T>(items: readonly T[]): T;
  nextBytes(length: number): number[];
  reset(seed?: number): void;
}

export interface PeripheralRegistryView {
  display: VirtualPeripheral<DisplayPeripheralState> & {
    setPowered(powered: boolean): void;
    setBrightness(brightness: number): void;
    writeScreen(title: string, lines: string[]): void;
    clear(): void;
  };
  buttons: VirtualPeripheral<ButtonsPeripheralState> & {
    press(button: VirtualButtonId): void;
    release(button: VirtualButtonId): void;
    tap(button: VirtualButtonId): void;
  };
  battery: VirtualPeripheral<BatteryPeripheralState> & {
    setCharging(isCharging: boolean): void;
    setChargePercent(percent: number): void;
    setDrainRate(rate: number): void;
    applyTick(speedMultiplier?: number): void;
  };
  storage: VirtualPeripheral<StoragePeripheralState> & {
    listDirectory(parentId?: string): FsNode[];
    createTextFile(parentId: string, name: string, content: string): FsNode;
    updateFileContent(fileId: string, content: string): FsNode;
    deleteNode(nodeId: string): void;
  };
  gpio: VirtualPeripheral<GpioPeripheralState> & {
    setPinMode(pinId: string, mode: 'input' | 'output'): GpioPinState;
    writePin(pinId: string, level: GpioLogicLevel): GpioPinState;
    sampleExternalInput(pinId: string, level: GpioLogicLevel): GpioPinState;
    readPin(pinId: string): GpioPinState;
    listPins(): GpioPinState[];
  };
}

export interface SimulationContext {
  readonly sessionId: string;
  readonly deviceId: DeviceId;
  readonly moduleId: string;
  readonly deviceProfile: DeviceProfile;
  readonly peripherals: PeripheralRegistryView;
  readonly prng: SeededPrng;
  emit<K extends SimulationEventType>(type: K, payload: SimulationEventPayloadMap[K]): void;
  log(level: SimulationLogLevel, message: string, data?: Record<string, unknown>): void;
  scheduleInterval(taskId: string, intervalMs: number, callback: () => void): void;
  scheduleTimeout(taskId: string, delayMs: number, callback: () => void): void;
  cancelTask(taskId: string): void;
  getVirtualTimeMs(): number;
}

export interface CreateSessionOptions {
  deviceId: DeviceId;
  moduleId: string;
  sessionId?: string;
  seed?: number;
  mode?: SimulationMode;
  speed?: SimulationSpeed;
  storageAdapter?: StorageBridgeAdapter;
}

export interface SimulationSessionSnapshot {
  sessionId: string;
  deviceId: DeviceId;
  moduleId: string;
  moduleName: string;
  lifecycleState: SimulationLifecycleState;
  mode: SimulationMode;
  speed: SimulationSpeed;
  seed: number;
  virtualTimeMs: number;
  tickCount: number;
  moduleState: Record<string, unknown>;
  peripherals: PeripheralSnapshotMap;
  lastError: { code: string; message: string } | null;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SimulationEngineSnapshot {
  initialized: boolean;
  disposed: boolean;
  devices: RegisteredDeviceDescriptor[];
  modules: SimulationModuleDescriptor[];
  sessions: SimulationSessionSnapshot[];
  metrics: SimulationMetricsSnapshot;
  recentLogs: SimulationLogEntry[];
}
