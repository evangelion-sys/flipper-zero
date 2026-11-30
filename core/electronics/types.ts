import { z } from 'zod';
import type { DeviceId } from '@/types/device';
import type { ChallengeDifficulty, ElectronicsLabId } from '@/core/protocol-labs/types';

export type { ElectronicsLabId };

export type CapabilityTier =
  | 'verified-hardware'
  | 'simulated'
  | 'conceptual'
  | 'unsupported';

export type WorkbenchComponentType =
  | 'breadboard'
  | 'led'
  | 'resistor'
  | 'push-button'
  | 'switch'
  | 'capacitor'
  | 'potentiometer'
  | 'logic-gate'
  | 'buzzer'
  | 'power-source'
  | 'jumper-wire'
  | 'digital-ic';

export type LogicGateKind = 'AND' | 'OR' | 'NAND' | 'XOR';
export type DigitalIcKind = 'INVERTER' | 'BUFFER';

export interface WorkbenchPinDef {
  id: string;
  label: string;
  dx: number;
  dy: number;
}

export interface WorkbenchComponent {
  id: string;
  type: WorkbenchComponentType;
  label: string;
  x: number;
  y: number;
  rotation: 0 | 90 | 180 | 270;
  /** Component-specific editable properties */
  resistanceOhms?: number;
  capacitanceUf?: number;
  voltageVolts?: number;
  potPercent?: number; // 0..100 wiper ratio
  pressed?: boolean; // push-button momentary state
  closed?: boolean; // switch latched state
  gateKind?: LogicGateKind;
  icKind?: DigitalIcKind;
  ledColor?: 'emerald' | 'amber' | 'red';
  gpioPinId?: string; // optional bridge to VirtualGPIO pin (e.g., PA7)
}

export interface WorkbenchWire {
  id: string;
  fromComponentId: string;
  fromPinId: string;
  toComponentId: string;
  toPinId: string;
  color: string;
}

export interface CircuitWarning {
  id: string;
  severity: 'info' | 'warn' | 'error';
  code:
    | 'OPEN_CIRCUIT'
    | 'SHORT_CIRCUIT'
    | 'MISSING_RESISTOR'
    | 'REVERSED_POLARITY'
    | 'UNPOWERED'
    | 'OVER_CURRENT'
    | 'INVALID_WIRE'
    | 'GPIO_INPUT_CONFLICT';
  message: string;
  componentId?: string;
}

export interface ComponentRuntimeEval {
  active: boolean;
  energized: boolean;
  level: 'HIGH' | 'LOW' | 'FLOAT';
  currentMa: number;
  brightnessPct?: number;
  voltageDropV?: number;
  chargeState?: 'empty' | 'charging' | 'charged';
  note: string;
}

export interface CircuitEvaluationResult {
  valid: boolean;
  powerPresent: boolean;
  groundPresent: boolean;
  shortDetected: boolean;
  totalEstimatedMa: number;
  ledLitCount: number;
  buzzerActiveCount: number;
  pinLevels: Record<string, 'HIGH' | 'LOW' | 'FLOAT'>;
  componentStates: Record<string, ComponentRuntimeEval>;
  warnings: CircuitWarning[];
  assumptionsNote: string;
}

export type StarterCircuitId =
  | 'led-basic'
  | 'button-led'
  | 'switch-circuit'
  | 'logic-gate'
  | 'gpio-led';

export interface ElectronicsLabMetadata {
  id: ElectronicsLabId;
  moduleId: string;
  slug: ElectronicsLabId;
  title: string;
  shortTitle: string;
  subtitle: string;
  capabilityTier: CapabilityTier;
  requiredCapabilities: string[];
  supportedDevices: DeviceId[];
  safetyBoundarySummary: string;
  assumptionsAndLimitations: string[];
}

export interface ElectronicsFundamentalsSection {
  id: string;
  title: string;
  summary: string;
  keyTerms: Array<{ term: string; definition: string }>;
}

export interface ElectronicsChallengeDefinition {
  id: string;
  labId: ElectronicsLabId;
  title: string;
  difficulty: ChallengeDifficulty;
  learningObjective: string;
  instructions: string[];
  expectedOutcome: string;
  solutionExplanation: string;
  validate: (moduleState: Record<string, unknown>, context?: Record<string, unknown>) => {
    passed: boolean;
    feedback: string;
  };
}

export type LogicChannelColor = '#10b981' | '#38bdf8' | '#f59e0b' | '#a78bfa';

export const LogicChannelSchema = z.object({
  id: z.string(),
  name: z.string(),
  visible: z.boolean(),
  color: z.string(),
  samples: z.array(z.union([z.literal(0), z.literal(1)])),
});

export type LogicChannelState = z.infer<typeof LogicChannelSchema>;

export interface LogicEventMarker {
  sampleIndex: number;
  label: string;
}

export interface LogicDecodedItem {
  id: string;
  protocol: 'uart' | 'spi' | 'i2c';
  startSample: number;
  endSample: number;
  label: string;
  hexValue: string;
  asciiValue?: string;
  status: 'ok' | 'framing-error' | 'nack' | 'info';
  detail: string;
}
