import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import {
  buildOneWireResetWaveform,
  buildOneWireRom,
  buildOneWireTimeline,
  ONEWIRE_VIRTUAL_DEVICES,
} from '@/core/protocol-labs/fixtures/ibuttonFixtures';
import type { TimelineEventItem, WaveformPoint } from '@/core/protocol-labs/types';
import type { SimulationContext, SimulationModuleDescriptor } from '@/core/simulation/types';

export interface IButtonLabState extends Record<string, unknown> {
  busInitialized: boolean;
  deviceAttached: boolean;
  selectedDeviceId: string;
  compareDeviceId: string | null;
  presenceDetected: boolean;
  probeCount: number;
  fullRomFormatted: string | null;
  crc8Hex: string | null;
  crcValid: boolean;
  waveform: WaveformPoint[];
  timeline: TimelineEventItem[];
}

export class IButtonLabModule extends BaseSimulationModule<IButtonLabState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'protocol-ibutton',
    name: 'iButton / 1-Wire Virtual Bus Module',
    version: '1.0.0',
    description:
      'Models open-drain 1-Wire master Reset pulses, slave Presence detection, and 64-bit ROM CRC-8 verification.',
    supportedDevices: ['flipper-zero'],
    requiredCapabilities: ['ibutton'],
    requiredPeripherals: ['display'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private busInitialized = false;
  private deviceAttached = true;
  private selectedDeviceId = ONEWIRE_VIRTUAL_DEVICES[0].id;
  private compareDeviceId: string | null = null;
  private presenceDetected = false;
  private probeCount = 0;
  private fullRomFormatted: string | null = null;
  private crc8Hex: string | null = null;
  private crcValid = false;
  private waveform: WaveformPoint[] = [];
  private timeline: TimelineEventItem[] = [];

  protected onInitialize(context: SimulationContext): void {
    this.busInitialized = true;
    this.deviceAttached = true;
    this.selectedDeviceId = ONEWIRE_VIRTUAL_DEVICES[0].id;
    this.compareDeviceId = null;
    this.presenceDetected = false;
    this.probeCount = 0;
    this.fullRomFormatted = null;
    this.crc8Hex = null;
    this.crcValid = false;
    this.waveform = buildOneWireResetWaveform(false);
    this.timeline = [];
    this.syncDisplay(context);
  }

  protected onStart(context: SimulationContext): void {
    this.runProbe(context);
  }

  protected onReset(context: SimulationContext): void {
    this.onInitialize(context);
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;

    if (action === 'init-bus') {
      this.busInitialized = true;
      this.context.log('info', '1-Wire open-drain pull-up bus initialized');
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'select-device' && typeof payload?.deviceId === 'string') {
      const found = ONEWIRE_VIRTUAL_DEVICES.find((d) => d.id === payload.deviceId);
      if (found) {
        this.selectedDeviceId = found.id;
        this.presenceDetected = false;
        this.syncDisplay(this.context);
      }
      return;
    }

    if (action === 'set-compare') {
      this.compareDeviceId =
        typeof payload?.deviceId === 'string' && payload.deviceId ? payload.deviceId : null;
      return;
    }

    if (action === 'toggle-attach') {
      this.deviceAttached =
        typeof payload?.attached === 'boolean' ? payload.attached : !this.deviceAttached;
      if (!this.deviceAttached) {
        this.presenceDetected = false;
        this.fullRomFormatted = null;
        this.crc8Hex = null;
        this.crcValid = false;
      }
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'probe-bus') {
      this.runProbe(this.context);
    }
  }

  public getState(): IButtonLabState {
    return {
      busInitialized: this.busInitialized,
      deviceAttached: this.deviceAttached,
      selectedDeviceId: this.selectedDeviceId,
      compareDeviceId: this.compareDeviceId,
      presenceDetected: this.presenceDetected,
      probeCount: this.probeCount,
      fullRomFormatted: this.fullRomFormatted,
      crc8Hex: this.crc8Hex,
      crcValid: this.crcValid,
      waveform: [...this.waveform],
      timeline: [...this.timeline],
    };
  }

  private runProbe(context: SimulationContext): void {
    this.busInitialized = true;
    this.probeCount += 1;
    const device =
      ONEWIRE_VIRTUAL_DEVICES.find((d) => d.id === this.selectedDeviceId) ??
      ONEWIRE_VIRTUAL_DEVICES[0];

    this.presenceDetected = this.deviceAttached;
    this.waveform = buildOneWireResetWaveform(this.presenceDetected);
    this.timeline = buildOneWireTimeline(
      this.deviceAttached ? device : null,
      this.presenceDetected,
    );

    if (this.presenceDetected) {
      const rom = buildOneWireRom(device);
      this.fullRomFormatted = rom.fullRomFormatted;
      this.crc8Hex = rom.crc8Hex;
      this.crcValid = rom.crcValid;
    } else {
      this.fullRomFormatted = null;
      this.crc8Hex = null;
      this.crcValid = false;
    }

    context.emit('lab:signal-generated', {
      sessionId: context.sessionId,
      deviceId: context.deviceId,
      labId: 'ibutton',
      summary: this.presenceDetected
        ? `1-Wire presence detected; ROM ${this.fullRomFormatted}`
        : '1-Wire reset completed; open bus (no slave presence)',
      seed: context.prng.initialSeed,
      synthetic: true,
    });
    context.log(
      this.presenceDetected ? 'info' : 'warn',
      this.presenceDetected
        ? `1-Wire slave present: ${this.fullRomFormatted}`
        : '1-Wire probe returned open bus (no presence pulse)',
    );
    this.syncDisplay(context);
  }

  private syncDisplay(context: SimulationContext): void {
    context.peripherals.display.writeScreen('1-Wire / iButton (Sim)', [
      `Bus: ${this.busInitialized ? 'PULL-UP 4.7k' : 'IDLE'} · Slave: ${this.deviceAttached ? 'ATTACHED' : 'OPEN'}`,
      this.presenceDetected && this.fullRomFormatted
        ? `ROM: ${this.fullRomFormatted.slice(0, 17)}...`
        : 'Presence: NONE',
      `Probes: ${this.probeCount} · CRC8: ${this.crc8Hex ?? '--'}`,
    ]);
  }
}
