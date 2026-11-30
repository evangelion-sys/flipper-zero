import { z } from 'zod';
import { createSeededPrng } from '@/core/simulation/data/seededPrng';
import type { WaveformPoint } from '@/core/protocol-labs/types';

export const SubGhzModulationSchema = z.enum(['ASK_OOK', 'FSK_2']);
export type SubGhzModulation = z.infer<typeof SubGhzModulationSchema>;

export const SubGhzBandPresetSchema = z.object({
  id: z.string(),
  frequencyMhz: z.number().min(300).max(930),
  label: z.string(),
  regionNote: z.string(),
  wavelengthMeters: z.number(),
  bandwidthKhz: z.number(),
});

export type SubGhzBandPreset = z.infer<typeof SubGhzBandPresetSchema>;

export const SubGhzSampleSignalSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  frequencyMhz: z.number(),
  modulation: SubGhzModulationSchema,
  symbolRateBaud: z.number(),
  payloadBits: z.string().regex(/^[01]+$/),
  preambleBits: z.string().regex(/^[01]+$/),
  packetFields: z.array(
    z.object({
      name: z.string(),
      bits: z.string(),
      meaning: z.string(),
    }),
  ),
  synthetic: z.literal(true),
  educationalOnly: z.literal(true),
});

export type SubGhzSampleSignal = z.infer<typeof SubGhzSampleSignalSchema>;

export const SUBGHZ_BAND_PRESETS: readonly SubGhzBandPreset[] = [
  {
    id: 'ism-315',
    frequencyMhz: 315.0,
    label: '315.00 MHz (Simulated ISM)',
    regionNote: 'Common educational reference band (~0.95 m wavelength)',
    wavelengthMeters: Number((299.792 / 315.0).toFixed(3)),
    bandwidthKhz: 65,
  },
  {
    id: 'ism-433',
    frequencyMhz: 433.92,
    label: '433.92 MHz (Simulated ISM)',
    regionNote: 'Widely studied telemetry & sensor band (~0.69 m wavelength)',
    wavelengthMeters: Number((299.792 / 433.92).toFixed(3)),
    bandwidthKhz: 80,
  },
  {
    id: 'ism-868',
    frequencyMhz: 868.35,
    label: '868.35 MHz (Simulated SRD)',
    regionNote: 'Short-range telemetry educational band (~0.35 m wavelength)',
    wavelengthMeters: Number((299.792 / 868.35).toFixed(3)),
    bandwidthKhz: 100,
  },
  {
    id: 'ism-915',
    frequencyMhz: 915.0,
    label: '915.00 MHz (Simulated ISM)',
    regionNote: '902–928 MHz ISM educational reference (~0.33 m wavelength)',
    wavelengthMeters: Number((299.792 / 915.0).toFixed(3)),
    bandwidthKhz: 120,
  },
].map((item) => SubGhzBandPresetSchema.parse(item));

export const SUBGHZ_SAMPLE_SIGNALS: readonly SubGhzSampleSignal[] = [
  {
    id: 'wx-telemetry-ook',
    name: 'Synthetic Weather Beacon (ASK/OOK)',
    description: 'Fictional ambient telemetry packet demonstrating preamble, node ID, temp nibble, and checksum.',
    frequencyMhz: 433.92,
    modulation: 'ASK_OOK',
    symbolRateBaud: 2000,
    preambleBits: '10101010',
    payloadBits: '1100101001101100',
    packetFields: [
      { name: 'Preamble', bits: '10101010', meaning: 'Clock synchronization alternating edges' },
      { name: 'Sync Word', bits: '1100', meaning: 'Frame delimiter (synthetic 0xC)' },
      { name: 'Node ID', bits: '1010', meaning: 'Fictional lab sensor #10' },
      { name: 'Telemetry', bits: '0110', meaning: 'Simulated reading index 6' },
      { name: 'Checksum', bits: '1100', meaning: 'Simple parity nibble (educational)' },
    ],
    synthetic: true,
    educationalOnly: true,
  },
  {
    id: 'lab-fsk-burst',
    name: 'Synthetic Pager/Telemetry Frame (2-FSK)',
    description: 'Two-frequency shift keying sample separating mark (+Δf) and space (-Δf) symbols.',
    frequencyMhz: 868.35,
    modulation: 'FSK_2',
    symbolRateBaud: 4800,
    preambleBits: '10101010',
    payloadBits: '1011001011100011',
    packetFields: [
      { name: 'Preamble', bits: '10101010', meaning: 'Carrier frequency lock pattern' },
      { name: 'Header', bits: '1011', meaning: 'Fictional telemetry frame v1' },
      { name: 'Payload', bits: '00101110', meaning: 'Synthetic payload byte 0x2E' },
      { name: 'CRC-4', bits: '0011', meaning: 'Educational 4-bit frame check' },
    ],
    synthetic: true,
    educationalOnly: true,
  },
  {
    id: 'burst-315-counter',
    name: 'Synthetic Fixed-Frame Pulse (ASK/OOK)',
    description: 'Short educational pulse frame illustrating envelope timing and noise margin.',
    frequencyMhz: 315.0,
    modulation: 'ASK_OOK',
    symbolRateBaud: 1200,
    preambleBits: '11110000',
    payloadBits: '010110011010',
    packetFields: [
      { name: 'Start Pulse', bits: '11110000', meaning: 'Long wake-up mark followed by space' },
      { name: 'Lab Code', bits: '01011001', meaning: 'Fictional 8-bit frame 0x59' },
      { name: 'Stop Bits', bits: '1010', meaning: 'End-of-burst trailer' },
    ],
    synthetic: true,
    educationalOnly: true,
  },
].map((item) => SubGhzSampleSignalSchema.parse(item));

export interface SpectrumBin {
  frequencyMhz: number;
  powerDbm: number;
  isCarrierPeak: boolean;
}

export function buildSubGhzWaveform(params: {
  bits: string;
  modulation: SubGhzModulation;
  frequencyMhz: number;
  amplitude: number;
  noiseLevel: number;
  seed: number;
  samplesPerBit?: number;
}): WaveformPoint[] {
  const safeAmplitude = Math.min(1, Math.max(0.1, params.amplitude));
  const safeNoise = Math.min(0.6, Math.max(0, params.noiseLevel));
  const samplesPerBit = params.samplesPerBit ?? 6;
  const prng = createSeededPrng(params.seed);
  const points: WaveformPoint[] = [];

  let idx = 0;
  for (let b = 0; b < params.bits.length; b += 1) {
    const bit: 0 | 1 = params.bits[b] === '1' ? 1 : 0;
    for (let s = 0; s < samplesPerBit; s += 1) {
      const phase = (s / samplesPerBit) * Math.PI * 2;
      const noise = (prng.next() - 0.5) * 2 * safeNoise;
      let clean = 0;
      let instFreq = params.frequencyMhz;

      if (params.modulation === 'ASK_OOK') {
        clean = bit === 1 ? safeAmplitude * Math.sin(phase * 2) : 0;
      } else {
        // 2-FSK shifts instantaneous carrier frequency & cycle density
        const freqShift = bit === 1 ? 0.045 : -0.045;
        instFreq = Number((params.frequencyMhz + freqShift).toFixed(3));
        const cycles = bit === 1 ? 3 : 1.5;
        clean = safeAmplitude * Math.sin(phase * cycles);
      }

      const amplitude = Number(Math.max(-1.2, Math.min(1.2, clean + noise)).toFixed(3));
      points.push({
        index: idx,
        timeUs: idx * 80,
        amplitude,
        bitValue: bit,
        frequencyMhz: instFreq,
      });
      idx += 1;
    }
  }

  return points;
}

export function buildSubGhzSpectrum(params: {
  centerFreqMhz: number;
  modulation: SubGhzModulation;
  amplitude: number;
  noiseLevel: number;
  bandwidthKhz: number;
  seed: number;
}): SpectrumBin[] {
  const prng = createSeededPrng(params.seed + 404);
  const bins: SpectrumBin[] = [];
  const totalBins = 25;
  const spanMhz = Math.max(0.2, params.bandwidthKhz / 200);
  const stepMhz = spanMhz / (totalBins - 1);
  const startMhz = params.centerFreqMhz - spanMhz / 2;

  const noiseFloorDbm = -98 + params.noiseLevel * 38;
  const peakBoostDbm = params.amplitude * 48;

  for (let i = 0; i < totalBins; i += 1) {
    const freq = Number((startMhz + i * stepMhz).toFixed(3));
    const distFromCenter = Math.abs(i - Math.floor(totalBins / 2));
    let signalPower = noiseFloorDbm + (prng.next() - 0.5) * 4;

    if (params.modulation === 'ASK_OOK') {
      if (distFromCenter === 0) signalPower = noiseFloorDbm + peakBoostDbm;
      else if (distFromCenter === 1) signalPower = noiseFloorDbm + peakBoostDbm * 0.55;
      else if (distFromCenter === 2) signalPower = noiseFloorDbm + peakBoostDbm * 0.2;
    } else {
      // 2-FSK twin sideband peaks around center frequency
      if (distFromCenter === 2) signalPower = noiseFloorDbm + peakBoostDbm * 0.92;
      else if (distFromCenter === 1 || distFromCenter === 3) {
        signalPower = noiseFloorDbm + peakBoostDbm * 0.55;
      } else if (distFromCenter === 0) {
        signalPower = noiseFloorDbm + peakBoostDbm * 0.35;
      }
    }

    bins.push({
      frequencyMhz: freq,
      powerDbm: Number(Math.min(-18, Math.max(-110, signalPower)).toFixed(1)),
      isCarrierPeak:
        params.modulation === 'ASK_OOK' ? distFromCenter === 0 : distFromCenter === 2,
    });
  }

  return bins;
}
