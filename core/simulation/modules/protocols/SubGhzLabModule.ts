import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import {
  buildSubGhzSpectrum,
  buildSubGhzWaveform,
  SUBGHZ_BAND_PRESETS,
  SUBGHZ_SAMPLE_SIGNALS,
  type SpectrumBin,
  type SubGhzModulation,
} from '@/core/protocol-labs/fixtures/subghzFixtures';
import type { WaveformPoint } from '@/core/protocol-labs/types';
import type { SimulationContext, SimulationModuleDescriptor } from '@/core/simulation/types';

export interface SubGhzLabState extends Record<string, unknown> {
  sampleId: string;
  frequencyMhz: number;
  wavelengthMeters: number;
  bandwidthKhz: number;
  modulation: SubGhzModulation;
  amplitude: number;
  noiseLevel: number;
  compareSampleId: string | null;
  generationCount: number;
  snrDbEstimate: number;
  waveform: WaveformPoint[];
  compareWaveform: WaveformPoint[];
  spectrum: SpectrumBin[];
}

export class SubGhzLabModule extends BaseSimulationModule<SubGhzLabState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'protocol-subghz',
    name: 'Sub-GHz Signal Laboratory Module',
    version: '1.0.0',
    description:
      'Synthetic Sub-GHz frequency exploration, ASK/OOK & 2-FSK modulation, noise margin stress testing, and spectrum analysis.',
    supportedDevices: ['flipper-zero'],
    requiredCapabilities: ['subghz'],
    requiredPeripherals: ['display'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private sampleId = SUBGHZ_SAMPLE_SIGNALS[0].id;
  private frequencyMhz = 433.92;
  private modulation: SubGhzModulation = 'ASK_OOK';
  private amplitude = 0.85;
  private noiseLevel = 0.06;
  private compareSampleId: string | null = null;
  private generationCount = 0;
  private waveform: WaveformPoint[] = [];
  private compareWaveform: WaveformPoint[] = [];
  private spectrum: SpectrumBin[] = [];

  protected onInitialize(context: SimulationContext): void {
    this.sampleId = SUBGHZ_SAMPLE_SIGNALS[0].id;
    this.frequencyMhz = 433.92;
    this.modulation = 'ASK_OOK';
    this.amplitude = 0.85;
    this.noiseLevel = 0.06;
    this.compareSampleId = null;
    this.generationCount = 0;
    this.recomputeSignals(context, false);
    this.syncDisplay(context);
  }

  protected onStart(context: SimulationContext): void {
    this.recomputeSignals(context, true);
    context.scheduleInterval('subghz-spectrum-sweep', 900, () => {
      if (!this.running || this.paused) return;
      this.recomputeSignals(context, false);
    });
  }

  protected onStop(context: SimulationContext): void {
    context.cancelTask('subghz-spectrum-sweep');
  }

  protected onReset(context: SimulationContext): void {
    context.cancelTask('subghz-spectrum-sweep');
    this.onInitialize(context);
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;

    if (action === 'configure') {
      if (typeof payload?.sampleId === 'string') {
        const match = SUBGHZ_SAMPLE_SIGNALS.find((s) => s.id === payload.sampleId);
        if (match) {
          this.sampleId = match.id;
          if (payload.applySamplePreset === true) {
            this.frequencyMhz = match.frequencyMhz;
            this.modulation = match.modulation;
          }
        }
      }
      if (typeof payload?.frequencyMhz === 'number') {
        this.frequencyMhz = payload.frequencyMhz;
      }
      if (payload?.modulation === 'ASK_OOK' || payload?.modulation === 'FSK_2') {
        this.modulation = payload.modulation;
      }
      if (typeof payload?.amplitude === 'number') {
        this.amplitude = Math.min(1, Math.max(0.1, Number(payload.amplitude.toFixed(2))));
      }
      if (typeof payload?.noiseLevel === 'number') {
        this.noiseLevel = Math.min(0.6, Math.max(0, Number(payload.noiseLevel.toFixed(2))));
      }
      if (payload?.compareSampleId === null || typeof payload?.compareSampleId === 'string') {
        this.compareSampleId = payload.compareSampleId || null;
      }
      this.recomputeSignals(this.context, false);
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'generate') {
      this.recomputeSignals(this.context, true);
      this.syncDisplay(this.context);
    }
  }

  public getState(): SubGhzLabState {
    const preset =
      SUBGHZ_BAND_PRESETS.find((b) => b.frequencyMhz === this.frequencyMhz) ??
      SUBGHZ_BAND_PRESETS[1];
    const snrDb = Number(
      (20 * Math.log10(Math.max(0.1, this.amplitude) / Math.max(0.02, this.noiseLevel))).toFixed(1),
    );
    return {
      sampleId: this.sampleId,
      frequencyMhz: this.frequencyMhz,
      wavelengthMeters: Number((299.792 / this.frequencyMhz).toFixed(3)),
      bandwidthKhz: preset.bandwidthKhz,
      modulation: this.modulation,
      amplitude: this.amplitude,
      noiseLevel: this.noiseLevel,
      compareSampleId: this.compareSampleId,
      generationCount: this.generationCount,
      snrDbEstimate: snrDb,
      waveform: [...this.waveform],
      compareWaveform: [...this.compareWaveform],
      spectrum: [...this.spectrum],
    };
  }

  private recomputeSignals(context: SimulationContext, countAsGeneration: boolean): void {
    const sample =
      SUBGHZ_SAMPLE_SIGNALS.find((s) => s.id === this.sampleId) ?? SUBGHZ_SAMPLE_SIGNALS[0];
    const preset =
      SUBGHZ_BAND_PRESETS.find((b) => b.frequencyMhz === this.frequencyMhz) ??
      SUBGHZ_BAND_PRESETS[1];

    const seedOffset = countAsGeneration ? this.generationCount + 1 : this.generationCount;
    const effectiveSeed = context.prng.initialSeed + seedOffset * 17;

    this.waveform = buildSubGhzWaveform({
      bits: `${sample.preambleBits.slice(0, 4)}${sample.payloadBits.slice(0, 12)}`,
      modulation: this.modulation,
      frequencyMhz: this.frequencyMhz,
      amplitude: this.amplitude,
      noiseLevel: this.noiseLevel,
      seed: effectiveSeed,
    });

    if (this.compareSampleId) {
      const cmp =
        SUBGHZ_SAMPLE_SIGNALS.find((s) => s.id === this.compareSampleId) ?? SUBGHZ_SAMPLE_SIGNALS[1];
      this.compareWaveform = buildSubGhzWaveform({
        bits: `${cmp.preambleBits.slice(0, 4)}${cmp.payloadBits.slice(0, 12)}`,
        modulation: cmp.modulation,
        frequencyMhz: cmp.frequencyMhz,
        amplitude: 0.85,
        noiseLevel: 0.04,
        seed: effectiveSeed + 99,
      });
    } else {
      this.compareWaveform = [];
    }

    this.spectrum = buildSubGhzSpectrum({
      centerFreqMhz: this.frequencyMhz,
      modulation: this.modulation,
      amplitude: this.amplitude,
      noiseLevel: this.noiseLevel,
      bandwidthKhz: preset.bandwidthKhz,
      seed: effectiveSeed,
    });

    if (countAsGeneration) {
      this.generationCount += 1;
      context.emit('lab:signal-generated', {
        sessionId: context.sessionId,
        deviceId: context.deviceId,
        labId: 'subghz',
        summary: `Synthesized ${this.frequencyMhz} MHz ${this.modulation} frame (amp=${this.amplitude}, noise=${this.noiseLevel})`,
        seed: effectiveSeed,
        synthetic: true,
      });
      context.log('info', `Sub-GHz signal synthesized (${this.frequencyMhz} MHz ${this.modulation})`);
    }
  }

  private syncDisplay(context: SimulationContext): void {
    context.peripherals.display.writeScreen('Sub-GHz Lab (Sim)', [
      `Freq: ${this.frequencyMhz.toFixed(2)} MHz · ${this.modulation}`,
      `Amp: ${Math.round(this.amplitude * 100)}% · Noise: ${Math.round(this.noiseLevel * 100)}%`,
      `Generations: ${this.generationCount} · Synthetic`,
    ]);
  }
}
