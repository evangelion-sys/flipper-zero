import { z } from 'zod';
import type { WaveformPoint } from '@/core/protocol-labs/types';

export const IrProtocolIdSchema = z.enum(['NEC_EDU', 'RC5_EDU', 'SIRC_EDU']);
export type IrProtocolId = z.infer<typeof IrProtocolIdSchema>;

export const IrProtocolProfileSchema = z.object({
  id: IrProtocolIdSchema,
  name: z.string(),
  encodingMethod: z.enum(['Pulse-Distance', 'Manchester Bi-Phase', 'Pulse-Width']),
  defaultCarrierKhz: z.number(),
  leadPulseUs: z.number().int(),
  leadSpaceUs: z.number().int(),
  description: z.string(),
});

export type IrProtocolProfile = z.infer<typeof IrProtocolProfileSchema>;

export const IrSampleCommandSchema = z.object({
  id: z.string(),
  label: z.string(),
  protocolId: IrProtocolIdSchema,
  addressHex: z.string(),
  commandHex: z.string(),
  description: z.string(),
  synthetic: z.literal(true),
  educationalOnly: z.literal(true),
});

export type IrSampleCommand = z.infer<typeof IrSampleCommandSchema>;

export interface IrPulseSegment {
  index: number;
  kind: 'mark' | 'space';
  durationUs: number;
  label: string;
}

export const IR_PROTOCOL_PROFILES: readonly IrProtocolProfile[] = [
  {
    id: 'NEC_EDU',
    name: 'NEC-Style Educational Profile',
    encodingMethod: 'Pulse-Distance',
    defaultCarrierKhz: 38,
    leadPulseUs: 9000,
    leadSpaceUs: 4500,
    description:
      'Encodes 0 and 1 bits via identical 562 µs marks followed by short (562 µs) or long (1687 µs) spaces.',
  },
  {
    id: 'RC5_EDU',
    name: 'RC5-Style Educational Profile',
    encodingMethod: 'Manchester Bi-Phase',
    defaultCarrierKhz: 36,
    leadPulseUs: 889,
    leadSpaceUs: 889,
    description:
      'Encodes bits using mid-cell transitions (889 µs half-bit intervals) modulated onto a 36 kHz carrier.',
  },
  {
    id: 'SIRC_EDU',
    name: 'SIRC-Style Educational Profile',
    encodingMethod: 'Pulse-Width',
    defaultCarrierKhz: 40,
    leadPulseUs: 2400,
    leadSpaceUs: 600,
    description:
      'Encodes 0 and 1 bits by varying IR mark width (600 µs vs 1200 µs) with fixed 600 µs spaces.',
  },
].map((p) => IrProtocolProfileSchema.parse(p));

export const IR_SAMPLE_COMMANDS: readonly IrSampleCommand[] = [
  {
    id: 'ir-cmd-ping',
    label: 'Fictional Bench Ping (0x04 / 0x1A)',
    protocolId: 'NEC_EDU',
    addressHex: '0x04',
    commandHex: '0x1A',
    description: 'Synthetic pulse-distance frame used for lab receiver verification.',
    synthetic: true,
    educationalOnly: true,
  },
  {
    id: 'ir-cmd-beacon',
    label: 'Fictional Sensor Poll (0x10 / 0x2C)',
    protocolId: 'RC5_EDU',
    addressHex: '0x10',
    commandHex: '0x2C',
    description: 'Manchester bi-phase command targeted at the virtual IR analyzer.',
    synthetic: true,
    educationalOnly: true,
  },
  {
    id: 'ir-cmd-step',
    label: 'Fictional Calibration Pulse (0x01 / 0x09)',
    protocolId: 'SIRC_EDU',
    addressHex: '0x01',
    commandHex: '0x09',
    description: 'Pulse-width modulated synthetic calibration command.',
    synthetic: true,
    educationalOnly: true,
  },
].map((c) => IrSampleCommandSchema.parse(c));

function hexByteToBits(hex: string): string {
  const numeric = Number.parseInt(hex.replace(/^0x/i, ''), 16);
  const safe = Number.isFinite(numeric) ? numeric & 0xff : 0x55;
  return safe.toString(2).padStart(8, '0');
}

export function buildIrPulseSequence(params: {
  protocolId: IrProtocolId;
  addressHex: string;
  commandHex: string;
}): IrPulseSegment[] {
  const profile =
    IR_PROTOCOL_PROFILES.find((p) => p.id === params.protocolId) ?? IR_PROTOCOL_PROFILES[0];
  const bits = `${hexByteToBits(params.addressHex)}${hexByteToBits(params.commandHex)}`.slice(0, 12);

  const segments: IrPulseSegment[] = [
    { index: 0, kind: 'mark', durationUs: profile.leadPulseUs, label: 'Start AGC Mark' },
    { index: 1, kind: 'space', durationUs: profile.leadSpaceUs, label: 'Start Space' },
  ];

  let idx = 2;
  for (let i = 0; i < bits.length; i += 1) {
    const bit = bits[i];
    if (params.protocolId === 'NEC_EDU') {
      segments.push({ index: idx++, kind: 'mark', durationUs: 562, label: `Bit ${i} Mark` });
      segments.push({
        index: idx++,
        kind: 'space',
        durationUs: bit === '1' ? 1687 : 562,
        label: `Bit ${i}=${bit} Space`,
      });
    } else if (params.protocolId === 'SIRC_EDU') {
      segments.push({
        index: idx++,
        kind: 'mark',
        durationUs: bit === '1' ? 1200 : 600,
        label: `Bit ${i}=${bit} Mark`,
      });
      segments.push({ index: idx++, kind: 'space', durationUs: 600, label: `Bit ${i} Space` });
    } else {
      // RC5 Manchester halves
      segments.push({
        index: idx++,
        kind: bit === '1' ? 'space' : 'mark',
        durationUs: 889,
        label: `Bit ${i}=${bit} Half-A`,
      });
      segments.push({
        index: idx++,
        kind: bit === '1' ? 'mark' : 'space',
        durationUs: 889,
        label: `Bit ${i}=${bit} Half-B`,
      });
    }
  }

  if (params.protocolId === 'NEC_EDU') {
    segments.push({ index: idx, kind: 'mark', durationUs: 562, label: 'Stop Pulse' });
  }
  return segments;
}

export function irPulsesToWaveform(
  segments: IrPulseSegment[],
  carrierKhz: number,
): WaveformPoint[] {
  const points: WaveformPoint[] = [];
  let timeUs = 0;
  let pointIndex = 0;
  const carrierFactor = Math.max(1, Math.round(carrierKhz / 12));

  for (const seg of segments.slice(0, 20)) {
    const steps = seg.kind === 'mark' ? 4 : 2;
    const stepUs = Math.round(seg.durationUs / steps);
    for (let s = 0; s < steps; s += 1) {
      const amp = seg.kind === 'mark' ? (s % 2 === 0 ? 1 : 0.25 * carrierFactor * 0.25) : 0;
      points.push({
        index: pointIndex++,
        timeUs,
        amplitude: Number(Math.min(1, amp).toFixed(2)),
        bitValue: seg.kind === 'mark' ? 1 : 0,
      });
      timeUs += stepUs;
    }
  }
  return points;
}

export function decodeSyntheticIrSummary(params: {
  protocolId: IrProtocolId;
  addressHex: string;
  commandHex: string;
  carrierKhz: number;
}): {
  decodedProtocol: string;
  addressValue: string;
  commandValue: string;
  carrierWarning: string | null;
} {
  const profile =
    IR_PROTOCOL_PROFILES.find((p) => p.id === params.protocolId) ?? IR_PROTOCOL_PROFILES[0];
  const drift = Math.abs(params.carrierKhz - profile.defaultCarrierKhz);
  return {
    decodedProtocol: `${profile.name} (${profile.encodingMethod})`,
    addressValue: params.addressHex.toUpperCase(),
    commandValue: params.commandHex.toUpperCase(),
    carrierWarning:
      drift > 4
        ? `Carrier offset (${params.carrierKhz} kHz vs nominal ${profile.defaultCarrierKhz} kHz) increases simulated demodulator attenuation.`
        : null,
  };
}
