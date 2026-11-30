import { GPIO_SIGNAL_PATTERNS } from '@/core/simulation/data/fixtures';
import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import type {
  GpioLogicLevel,
  SimulationContext,
  SimulationModuleDescriptor,
} from '@/core/simulation/types';

export interface GpioLogicState extends Record<string, unknown> {
  activePatternId: string;
  stepIndex: number;
  lastPinToggled: string | null;
  lastLevel: GpioLogicLevel | null;
  transitionsRecorded: number;
}

export class GpioLogicModule extends BaseSimulationModule<GpioLogicState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'gpio-logic',
    name: 'GPIO Logic & Pin Validation Module',
    version: '1.0.0',
    description:
      'Drives deterministic HIGH/LOW wave patterns across Flipper Zero output pins while enforcing input/power pin safety rules.',
    supportedDevices: ['flipper-zero'],
    requiredCapabilities: ['gpio'],
    requiredPeripherals: ['gpio', 'display'],
    defaultMode: 'scheduled',
    syntheticOnly: true,
  };

  private activePatternId = GPIO_SIGNAL_PATTERNS[0].id;
  private stepIndex = 0;
  private lastPinToggled: string | null = null;
  private lastLevel: GpioLogicLevel | null = null;
  private transitionsRecorded = 0;

  protected onInitialize(context: SimulationContext): void {
    this.activePatternId = GPIO_SIGNAL_PATTERNS[0].id;
    this.stepIndex = 0;
    this.lastPinToggled = null;
    this.lastLevel = null;
    this.transitionsRecorded = 0;

    context.peripherals.gpio.setPinMode('PA7', 'output');
    context.peripherals.gpio.setPinMode('PA6', 'output');
    context.peripherals.gpio.setPinMode('PB3', 'input');

    context.peripherals.display.writeScreen('GPIO Logic Bench (Sim)', [
      'PA7: OUTPUT · PA6: OUTPUT',
      'PB3: INPUT (read-only guard)',
      'Ready for square-wave toggle',
    ]);
  }

  protected onStart(context: SimulationContext): void {
    const pattern = GPIO_SIGNAL_PATTERNS[0];
    context.scheduleInterval('gpio-wave-step', pattern.intervalMs, () => {
      this.stepWave(context);
    });
  }

  protected onStop(context: SimulationContext): void {
    context.cancelTask('gpio-wave-step');
  }

  protected onReset(context: SimulationContext): void {
    context.cancelTask('gpio-wave-step');
    this.onInitialize(context);
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;

    if (action === 'toggle-pin') {
      const pinId = typeof payload?.pinId === 'string' ? payload.pinId : 'PA7';
      const current = this.context.peripherals.gpio.readPin(pinId);
      const nextLevel: GpioLogicLevel = current.level === 'HIGH' ? 'LOW' : 'HIGH';
      this.context.peripherals.gpio.writePin(pinId, nextLevel);
      this.lastPinToggled = pinId;
      this.lastLevel = nextLevel;
      this.transitionsRecorded += 1;
      this.refreshDisplay(this.context);
      return;
    }

    if (action === 'step-wave') {
      this.stepWave(this.context);
    }
  }

  public getState(): GpioLogicState {
    return {
      activePatternId: this.activePatternId,
      stepIndex: this.stepIndex,
      lastPinToggled: this.lastPinToggled,
      lastLevel: this.lastLevel,
      transitionsRecorded: this.transitionsRecorded,
    };
  }

  private stepWave(context: SimulationContext): void {
    const pattern =
      GPIO_SIGNAL_PATTERNS.find((p) => p.id === this.activePatternId) ?? GPIO_SIGNAL_PATTERNS[0];
    const level = pattern.levels[this.stepIndex % pattern.levels.length];
    this.stepIndex += 1;

    context.peripherals.gpio.writePin(pattern.pinId, level);
    this.lastPinToggled = pattern.pinId;
    this.lastLevel = level;
    this.transitionsRecorded += 1;

    if (this.stepIndex === pattern.levels.length) {
      context.emit('experiment:completed', {
        sessionId: context.sessionId,
        deviceId: context.deviceId,
        moduleId: this.descriptor.id,
        summary: `Completed GPIO wave cycle on ${pattern.pinId}`,
        synthetic: true,
      });
    }

    this.refreshDisplay(context);
  }

  private refreshDisplay(context: SimulationContext): void {
    const pa7 = context.peripherals.gpio.readPin('PA7');
    const pa6 = context.peripherals.gpio.readPin('PA6');
    const pb3 = context.peripherals.gpio.readPin('PB3');
    context.peripherals.display.writeScreen('GPIO Logic Bench (Sim)', [
      `PA7=${pa7.level} (${pa7.toggleCount}x) · PA6=${pa6.level}`,
      `PB3=${pb3.level} (INPUT)`,
      `Total Transitions: ${this.transitionsRecorded}`,
    ]);
  }
}
