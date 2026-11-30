import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import {
  buildIrPulseSequence,
  decodeSyntheticIrSummary,
  IR_PROTOCOL_PROFILES,
  IR_SAMPLE_COMMANDS,
  irPulsesToWaveform,
  type IrProtocolId,
  type IrPulseSegment,
} from '@/core/protocol-labs/fixtures/infraredFixtures';
import type { WaveformPoint } from '@/core/protocol-labs/types';
import type { SimulationContext, SimulationModuleDescriptor } from '@/core/simulation/types';

export interface InfraredLabState extends Record<string, unknown> {
  protocolId: IrProtocolId;
  compareProtocolId: IrProtocolId | null;
  carrierKhz: number;
  addressHex: string;
  commandHex: string;
  framesGenerated: number;
  selectedPulseIndex: number | null;
  pulses: IrPulseSegment[];
  waveform: WaveformPoint[];
  compareWaveform: WaveformPoint[];
  decodedSummary: {
    decodedProtocol: string;
    addressValue: string;
    commandValue: string;
    carrierWarning: string | null;
  };
}

export class InfraredLabModule extends BaseSimulationModule<InfraredLabState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'protocol-infrared',
    name: 'Infrared Carrier & Timing Module',
    version: '1.0.0',
    description:
      'Synthesizes 36–40 kHz modulated IR pulse sequences across NEC-style, RC5-style, and SIRC-style educational encoders.',
    supportedDevices: ['flipper-zero'],
    requiredCapabilities: ['infrared'],
    requiredPeripherals: ['display'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private protocolId: IrProtocolId = 'NEC_EDU';
  private compareProtocolId: IrProtocolId | null = null;
  private carrierKhz = 38;
  private addressHex = '0x04';
  private commandHex = '0x1A';
  private framesGenerated = 0;
  private selectedPulseIndex: number | null = null;
  private pulses: IrPulseSegment[] = [];
  private waveform: WaveformPoint[] = [];
  private compareWaveform: WaveformPoint[] = [];

  protected onInitialize(context: SimulationContext): void {
    this.protocolId = 'NEC_EDU';
    this.compareProtocolId = null;
    this.carrierKhz = 38;
    this.addressHex = '0x04';
    this.commandHex = '0x1A';
    this.framesGenerated = 0;
    this.selectedPulseIndex = null;
    this.recompute(context, false);
    this.syncDisplay(context);
  }

  protected onStart(context: SimulationContext): void {
    this.recompute(context, true);
    this.syncDisplay(context);
  }

  protected onReset(context: SimulationContext): void {
    this.onInitialize(context);
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;

    if (action === 'select-sample' && typeof payload?.sampleId === 'string') {
      const sample = IR_SAMPLE_COMMANDS.find((c) => c.id === payload.sampleId);
      if (sample) {
        this.protocolId = sample.protocolId;
        this.addressHex = sample.addressHex;
        this.commandHex = sample.commandHex;
        const prof = IR_PROTOCOL_PROFILES.find((p) => p.id === sample.protocolId);
        if (prof) this.carrierKhz = prof.defaultCarrierKhz;
        this.recompute(this.context, true);
        this.syncDisplay(this.context);
      }
      return;
    }

    if (action === 'configure') {
      if (
        payload?.protocolId === 'NEC_EDU' ||
        payload?.protocolId === 'RC5_EDU' ||
        payload?.protocolId === 'SIRC_EDU'
      ) {
        this.protocolId = payload.protocolId;
      }
      if (
        payload?.compareProtocolId === null ||
        payload?.compareProtocolId === 'NEC_EDU' ||
        payload?.compareProtocolId === 'RC5_EDU' ||
        payload?.compareProtocolId === 'SIRC_EDU'
      ) {
        this.compareProtocolId = payload.compareProtocolId;
      }
      if (typeof payload?.carrierKhz === 'number') {
        this.carrierKhz = Math.min(56, Math.max(30, Math.round(payload.carrierKhz)));
      }
      if (typeof payload?.addressHex === 'string') {
        this.addressHex = payload.addressHex.trim().slice(0, 6) || '0x04';
      }
      if (typeof payload?.commandHex === 'string') {
        this.commandHex = payload.commandHex.trim().slice(0, 6) || '0x1A';
      }
      this.recompute(this.context, false);
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'select-pulse') {
      const idx = typeof payload?.index === 'number' ? payload.index : null;
      this.selectedPulseIndex = idx;
      return;
    }

    if (action === 'generate') {
      this.recompute(this.context, true);
      this.syncDisplay(this.context);
    }
  }

  public getState(): InfraredLabState {
    return {
      protocolId: this.protocolId,
      compareProtocolId: this.compareProtocolId,
      carrierKhz: this.carrierKhz,
      addressHex: this.addressHex,
      commandHex: this.commandHex,
      framesGenerated: this.framesGenerated,
      selectedPulseIndex: this.selectedPulseIndex,
      pulses: [...this.pulses],
      waveform: [...this.waveform],
      compareWaveform: [...this.compareWaveform],
      decodedSummary: decodeSyntheticIrSummary({
        protocolId: this.protocolId,
        addressHex: this.addressHex,
        commandHex: this.commandHex,
        carrierKhz: this.carrierKhz,
      }),
    };
  }

  private recompute(context: SimulationContext, countFrame: boolean): void {
    this.pulses = buildIrPulseSequence({
      protocolId: this.protocolId,
      addressHex: this.addressHex,
      commandHex: this.commandHex,
    });
    this.waveform = irPulsesToWaveform(this.pulses, this.carrierKhz);

    if (this.compareProtocolId) {
      const cmpPulses = buildIrPulseSequence({
        protocolId: this.compareProtocolId,
        addressHex: this.addressHex,
        commandHex: this.commandHex,
      });
      this.compareWaveform = irPulsesToWaveform(cmpPulses, 38);
    } else {
      this.compareWaveform = [];
    }

    if (countFrame) {
      this.framesGenerated += 1;
      context.emit('lab:signal-generated', {
        sessionId: context.sessionId,
        deviceId: context.deviceId,
        labId: 'infrared',
        summary: `Synthesized ${this.protocolId} (${this.carrierKhz} kHz) addr=${this.addressHex} cmd=${this.commandHex}`,
        seed: context.prng.initialSeed,
        synthetic: true,
      });
      context.log('info', `IR ${this.protocolId} frame synthesized (${this.pulses.length} pulses)`);
    }
  }

  private syncDisplay(context: SimulationContext): void {
    context.peripherals.display.writeScreen('Infrared Lab (Sim)', [
      `Proto: ${this.protocolId} · ${this.carrierKhz} kHz`,
      `Addr: ${this.addressHex} · Cmd: ${this.commandHex}`,
      `Frames: ${this.framesGenerated} · Virtual Target`,
    ]);
  }
}
