import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import type {
  GpioLogicLevel,
  SimulationContext,
  SimulationModuleDescriptor,
} from '@/core/simulation/types';

export interface GpioEventLogItem {
  id: string;
  pinId: string;
  action: 'mode' | 'write' | 'external-input' | 'led-attach' | 'reset';
  detail: string;
  timestampMs: number;
}

export interface GpioStudioState extends Record<string, unknown> {
  selectedPinId: string;
  ledPinId: string | null;
  externalButtonHigh: boolean;
  externalInputsSimulated: number;
  transitionsRecorded: number;
  eventLog: GpioEventLogItem[];
}

/**
 * Connected directly to Phase 4 context.peripherals.gpio (VirtualGPIO) with zero duplicate GPIO state.
 */
export class GpioStudioModule extends BaseSimulationModule<GpioStudioState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'electronics-gpio',
    name: 'GPIO Studio & Hardware Pin Matrix Module',
    version: '1.0.0',
    description:
      'Controls VirtualGPIO pin directions, HIGH/LOW digital outputs, external input sensing, and virtual LED attachment.',
    supportedDevices: ['flipper-zero'],
    requiredCapabilities: ['gpio'],
    requiredPeripherals: ['gpio', 'display'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private selectedPinId = 'PA7';
  private ledPinId: string | null = null;
  private externalButtonHigh = false;
  private externalInputsSimulated = 0;
  private transitionsRecorded = 0;
  private eventLog: GpioEventLogItem[] = [];
  private logSeq = 0;

  protected onInitialize(context: SimulationContext): void {
    this.selectedPinId = 'PA7';
    this.ledPinId = null;
    this.externalButtonHigh = false;
    this.externalInputsSimulated = 0;
    this.transitionsRecorded = 0;
    this.eventLog = [];
    this.logSeq = 0;
    this.syncDisplay(context);
  }

  protected onStart(context: SimulationContext): void {
    this.emitLogicFrame(context, 'GPIO Studio Capture Ready');
  }

  protected onStop(_context: SimulationContext): void {
    // Interactive GPIO control
  }

  protected onReset(context: SimulationContext): void {
    context.peripherals.gpio.reset();
    this.onInitialize(context);
    this.appendLog(context, 'ALL', 'reset', 'Reset all VirtualGPIO pins to safe reference defaults');
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;

    const pinId = typeof payload?.pinId === 'string' ? payload.pinId : this.selectedPinId;

    if (action === 'select-pin') {
      this.context.peripherals.gpio.readPin(pinId);
      this.selectedPinId = pinId;
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'set-mode') {
      const mode = payload?.mode === 'output' ? 'output' : 'input';
      this.context.peripherals.gpio.setPinMode(pinId, mode);
      this.selectedPinId = pinId;
      this.appendLog(this.context, pinId, 'mode', `Configured ${pinId} as ${mode.toUpperCase()}`);
      this.syncDisplay(this.context);
      this.emitLogicFrame(this.context, `GPIO ${pinId} mode=${mode}`);
      return;
    }

    if (action === 'write-level') {
      const level: GpioLogicLevel = payload?.level === 'HIGH' ? 'HIGH' : 'LOW';
      this.context.peripherals.gpio.writePin(pinId, level);
      this.selectedPinId = pinId;
      this.transitionsRecorded += 1;
      this.appendLog(this.context, pinId, 'write', `Driven ${pinId} output ${level}`);
      this.syncDisplay(this.context);
      this.emitLogicFrame(this.context, `GPIO ${pinId}=${level}`);
      return;
    }

    if (action === 'toggle-pin') {
      const current = this.context.peripherals.gpio.readPin(pinId);
      const nextLevel: GpioLogicLevel = current.level === 'HIGH' ? 'LOW' : 'HIGH';
      this.context.peripherals.gpio.writePin(pinId, nextLevel);
      this.selectedPinId = pinId;
      this.transitionsRecorded += 1;
      this.appendLog(this.context, pinId, 'write', `Toggled ${pinId} -> ${nextLevel}`);
      this.syncDisplay(this.context);
      this.emitLogicFrame(this.context, `GPIO ${pinId} toggled -> ${nextLevel}`);
      return;
    }

    if (action === 'simulate-external-button') {
      const high = typeof payload?.high === 'boolean' ? payload.high : !this.externalButtonHigh;
      const level: GpioLogicLevel = high ? 'HIGH' : 'LOW';
      this.context.peripherals.gpio.sampleExternalInput(pinId, level);
      this.selectedPinId = pinId;
      this.externalButtonHigh = high;
      this.externalInputsSimulated += 1;
      this.transitionsRecorded += 1;
      this.appendLog(
        this.context,
        pinId,
        'external-input',
        `Simulated external button ${level} on input ${pinId}`,
      );
      this.syncDisplay(this.context);
      this.emitLogicFrame(this.context, `Ext Input ${pinId}=${level}`);
      return;
    }

    if (action === 'attach-led') {
      const targetPin = typeof payload?.pinId === 'string' && payload.pinId ? payload.pinId : null;
      if (targetPin) {
        this.context.peripherals.gpio.readPin(targetPin);
      }
      this.ledPinId = targetPin;
      this.appendLog(
        this.context,
        targetPin ?? 'NONE',
        'led-attach',
        targetPin ? `Attached Virtual Studio LED to ${targetPin}` : 'Detached Virtual Studio LED',
      );
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'reset-gpio') {
      this.onReset(this.context);
    }
  }

  public getState(): GpioStudioState {
    return {
      selectedPinId: this.selectedPinId,
      ledPinId: this.ledPinId,
      externalButtonHigh: this.externalButtonHigh,
      externalInputsSimulated: this.externalInputsSimulated,
      transitionsRecorded: this.transitionsRecorded,
      eventLog: [...this.eventLog],
    };
  }

  private appendLog(
    context: SimulationContext,
    pinId: string,
    action: GpioEventLogItem['action'],
    detail: string,
  ): void {
    this.logSeq += 1;
    this.eventLog = [
      {
        id: `gpio-log-${this.logSeq}`,
        pinId,
        action,
        detail,
        timestampMs: context.getVirtualTimeMs(),
      },
      ...this.eventLog,
    ].slice(0, 40);
  }

  private syncDisplay(context: SimulationContext): void {
    const sel = context.peripherals.gpio.readPin(this.selectedPinId);
    const ledPin = this.ledPinId ? context.peripherals.gpio.readPin(this.ledPinId) : null;
    context.peripherals.display.writeScreen('GPIO Studio (Zero)', [
      `${sel.id}: ${sel.mode.toUpperCase()} = ${sel.level}`,
      ledPin
        ? `LED(${ledPin.id}): ${ledPin.mode === 'output' && ledPin.level === 'HIGH' ? 'LIT' : 'OFF'}`
        : 'LED: Unattached',
      `Transitions: ${this.transitionsRecorded}`,
    ]);
  }

  private emitLogicFrame(context: SimulationContext, summary: string): void {
    const pa7 = context.peripherals.gpio.readPin('PA7');
    const pb2 = context.peripherals.gpio.readPin('PB2');
    const pb3 = context.peripherals.gpio.readPin('PB3');
    const sel = context.peripherals.gpio.readPin(this.selectedPinId);
    const repeat = (lvl: GpioLogicLevel): Array<0 | 1> => {
      const bit: 0 | 1 = lvl === 'HIGH' ? 1 : 0;
      return Array.from({ length: 16 }, () => bit);
    };

    context.emit('logic:signal-frame', {
      sessionId: context.sessionId,
      deviceId: context.deviceId,
      sourceLab: 'gpio',
      protocolHint: 'digital',
      sampleRateHz: 100_000,
      timeStepUs: 10,
      summary,
      channels: [
        { id: 'CH0', name: `SEL(${sel.id})`, color: '#10b981', samples: repeat(sel.level) },
        { id: 'CH1', name: 'PA7', color: '#38bdf8', samples: repeat(pa7.level) },
        { id: 'CH2', name: 'PB2', color: '#f59e0b', samples: repeat(pb2.level) },
        { id: 'CH3', name: 'PB3', color: '#a78bfa', samples: repeat(pb3.level) },
      ],
    });
  }
}
