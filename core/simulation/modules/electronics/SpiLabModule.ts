import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import type { SimulationContext, SimulationModuleDescriptor } from '@/core/simulation/types';
import {
  generateSpiTransfer,
  type SpiClockCycleDetail,
  type SpiMode,
} from '@/core/electronics/serialProtocols';

export interface SpiLabState extends Record<string, unknown> {
  mode: SpiMode;
  cpol: 0 | 1;
  cpha: 0 | 1;
  clockKhz: number;
  csActiveLow: boolean;
  mosiHexInput: string;
  mosiBytes: number[];
  misoBytes: number[];
  cycles: SpiClockCycleDetail[];
  selectedCycleIndex: number | null;
  transferCount: number;
  sclkSamples: Array<0 | 1>;
  mosiSamples: Array<0 | 1>;
  misoSamples: Array<0 | 1>;
  csSamples: Array<0 | 1>;
}

export class SpiLabModule extends BaseSimulationModule<SpiLabState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'electronics-spi',
    name: 'SPI Synchronous Bus Module',
    version: '1.0.0',
    description:
      'Full-duplex SPI master/peripheral lab covering Modes 0–3 (CPOL/CPHA), Chip Select polarity, and SCLK/MOSI/MISO waveforms.',
    supportedDevices: ['flipper-zero'],
    requiredCapabilities: ['gpio'],
    requiredPeripherals: ['display', 'gpio'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private mode: SpiMode = 0;
  private cpol: 0 | 1 = 0;
  private cpha: 0 | 1 = 0;
  private clockKhz = 1000;
  private csActiveLow = true;
  private mosiHexInput = '9F 01';
  private mosiBytes: number[] = [];
  private misoBytes: number[] = [];
  private cycles: SpiClockCycleDetail[] = [];
  private selectedCycleIndex: number | null = 0;
  private transferCount = 0;
  private sclkSamples: Array<0 | 1> = [];
  private mosiSamples: Array<0 | 1> = [];
  private misoSamples: Array<0 | 1> = [];
  private csSamples: Array<0 | 1> = [];

  protected onInitialize(context: SimulationContext): void {
    this.mode = 0;
    this.clockKhz = 1000;
    this.csActiveLow = true;
    this.mosiHexInput = '9F 01';
    this.selectedCycleIndex = 0;
    this.transferCount = 0;
    this.runTransfer(context, false);
  }

  protected onStart(context: SimulationContext): void {
    this.runTransfer(context, true);
  }

  protected onStop(_context: SimulationContext): void {}

  protected onReset(context: SimulationContext): void {
    this.onInitialize(context);
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;

    if (action === 'configure') {
      if (payload?.mode === 0 || payload?.mode === 1 || payload?.mode === 2 || payload?.mode === 3) {
        this.mode = payload.mode;
      }
      if (typeof payload?.clockKhz === 'number') {
        this.clockKhz = payload.clockKhz;
      }
      if (typeof payload?.csActiveLow === 'boolean') {
        this.csActiveLow = payload.csActiveLow;
      }
      if (typeof payload?.mosiHexInput === 'string') {
        this.mosiHexInput = payload.mosiHexInput;
      }
      this.runTransfer(this.context, false);
      return;
    }

    if (action === 'select-cycle') {
      const idx = typeof payload?.cycleIndex === 'number' ? payload.cycleIndex : null;
      if (idx === null) {
        this.selectedCycleIndex = null;
      } else {
        this.selectedCycleIndex = Math.max(0, Math.min(this.cycles.length - 1, idx));
      }
      return;
    }

    if (action === 'transfer') {
      if (typeof payload?.mosiHexInput === 'string') {
        this.mosiHexInput = payload.mosiHexInput;
      }
      this.runTransfer(this.context, true);
    }
  }

  public getState(): SpiLabState {
    return {
      mode: this.mode,
      cpol: this.cpol,
      cpha: this.cpha,
      clockKhz: this.clockKhz,
      csActiveLow: this.csActiveLow,
      mosiHexInput: this.mosiHexInput,
      mosiBytes: [...this.mosiBytes],
      misoBytes: [...this.misoBytes],
      cycles: [...this.cycles],
      selectedCycleIndex: this.selectedCycleIndex,
      transferCount: this.transferCount,
      sclkSamples: [...this.sclkSamples],
      mosiSamples: [...this.mosiSamples],
      misoSamples: [...this.misoSamples],
      csSamples: [...this.csSamples],
    };
  }

  private runTransfer(context: SimulationContext, emitEvents: boolean): void {
    const res = generateSpiTransfer({
      mode: this.mode,
      clockKhz: this.clockKhz,
      mosiHex: this.mosiHexInput,
      csActiveLow: this.csActiveLow,
    });

    this.cpol = res.cpol;
    this.cpha = res.cpha;
    this.mosiBytes = res.mosiBytes;
    this.misoBytes = res.misoBytes;
    this.cycles = res.cycles;
    this.sclkSamples = res.sclkSamples;
    this.mosiSamples = res.mosiSamples;
    this.misoSamples = res.misoSamples;
    this.csSamples = res.csSamples;
    if (this.selectedCycleIndex !== null && this.selectedCycleIndex >= this.cycles.length) {
      this.selectedCycleIndex = this.cycles.length > 0 ? 0 : null;
    }

    const mosiHexFmt = this.mosiBytes
      .map((b) => `0x${b.toString(16).toUpperCase().padStart(2, '0')}`)
      .join(' ');

    context.peripherals.display.writeScreen('SPI Bus Lab', [
      `Mode ${this.mode} (CPOL=${this.cpol} CPHA=${this.cpha})`,
      `CLK: ${this.clockKhz} kHz · ${this.mosiBytes.length}B`,
      `MOSI: ${mosiHexFmt}`,
    ]);

    if (emitEvents) {
      this.transferCount += 1;
      // Reflect active-LOW CS pulse on PA4
      context.peripherals.gpio.writePin('PA4', this.csActiveLow ? 'LOW' : 'HIGH');
      context.peripherals.gpio.writePin('PA4', this.csActiveLow ? 'HIGH' : 'LOW');

      const summary = `SPI Mode ${this.mode} @ ${this.clockKhz} kHz (${mosiHexFmt})`;
      context.emit('lab:signal-generated', {
        sessionId: context.sessionId,
        deviceId: context.deviceId,
        labId: 'spi',
        summary,
        seed: context.prng.initialSeed,
        synthetic: true,
      });

      context.emit('logic:signal-frame', {
        sessionId: context.sessionId,
        deviceId: context.deviceId,
        sourceLab: 'spi',
        protocolHint: 'spi',
        sampleRateHz: this.clockKhz * 2000,
        timeStepUs: Number((500 / this.clockKhz).toFixed(3)),
        summary,
        channels: [
          { id: 'CH0', name: 'SCLK', color: '#10b981', samples: this.sclkSamples },
          { id: 'CH1', name: 'MOSI', color: '#38bdf8', samples: this.mosiSamples },
          { id: 'CH2', name: 'MISO', color: '#f59e0b', samples: this.misoSamples },
          { id: 'CH3', name: 'CS', color: '#a78bfa', samples: this.csSamples },
        ],
        meta: {
          mode: this.mode,
          csActiveLow: this.csActiveLow,
          clockKhz: this.clockKhz,
        },
      });
    }
  }
}
