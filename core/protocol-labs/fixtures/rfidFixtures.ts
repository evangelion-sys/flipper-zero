import { z } from 'zod';
import type { TimelineEventItem, WaveformPoint } from '@/core/protocol-labs/types';

export const RfidEncodingSchema = z.enum(['Manchester', 'Biphase']);
export type RfidEncoding = z.infer<typeof RfidEncodingSchema>;

export const RfidVirtualTagSchema = z.object({
  id: z.string(),
  name: z.string(),
  formatLabel: z.string(),
  fictionalIdHex: z.string(),
  facilityCodeDemo: z.number().int(),
  cardNumberDemo: z.number().int(),
  encoding: RfidEncodingSchema,
  dataRateBps: z.number().int(),
  carrierKhz: z.literal(125),
  bitPattern: z.string().regex(/^[01]+$/),
  description: z.string(),
  synthetic: z.literal(true),
  educationalOnly: z.literal(true),
});

export type RfidVirtualTag = z.infer<typeof RfidVirtualTagSchema>;

export const RFID_VIRTUAL_TAGS: readonly RfidVirtualTag[] = [
  {
    id: 'rfid-em4100-demo',
    name: 'Synthetic EM4100-Style Lab Tag',
    formatLabel: 'EM4100-Style Conceptual Frame (64-bit)',
    fictionalIdHex: 'DEMO-0F-12-34-56',
    facilityCodeDemo: 15,
    cardNumberDemo: 12345,
    encoding: 'Manchester',
    dataRateBps: 1953,
    carrierKhz: 125,
    bitPattern: '11111111100010100101100110100110',
    description:
      'Conceptual 125 kHz read-only transponder frame using Manchester transitions (RF/64 clock). Fictional lab ID.',
    synthetic: true,
    educationalOnly: true,
  },
  {
    id: 'rfid-biphase-demo',
    name: 'Synthetic Biphase Telemetry Tag',
    formatLabel: 'Biphase Conceptual Frame',
    fictionalIdHex: 'DEMO-2A-88-99-01',
    facilityCodeDemo: 42,
    cardNumberDemo: 8899,
    encoding: 'Biphase',
    dataRateBps: 2500,
    carrierKhz: 125,
    bitPattern: '10101100110100101011010011100011',
    description:
      'Illustrates Biphase differential encoding where transitions inside a bit cell distinguish 1 vs 0.',
    synthetic: true,
    educationalOnly: true,
  },
  {
    id: 'rfid-asset-pet-demo',
    name: 'Fictional Animal/Asset Tag (125/134 kHz Concept)',
    formatLabel: 'FDX-Style Conceptual Identifier',
    fictionalIdHex: 'DEMO-99-00-42-77',
    facilityCodeDemo: 99,
    cardNumberDemo: 4277,
    encoding: 'Biphase',
    dataRateBps: 3906,
    carrierKhz: 125,
    bitPattern: '10000000001011001100101010110001',
    description:
      'Fictional passive asset tag illustrating inductive coupling and continuous broadcast modulation.',
    synthetic: true,
    educationalOnly: true,
  },
].map((t) => RfidVirtualTagSchema.parse(t));

export function buildRfidEncodingWaveform(
  bits: string,
  encoding: RfidEncoding,
): WaveformPoint[] {
  const sampleBits = bits.slice(0, 16);
  const points: WaveformPoint[] = [];
  let idx = 0;
  let prevState: 0 | 1 = 1;

  for (let i = 0; i < sampleBits.length; i += 1) {
    const bit: 0 | 1 = sampleBits[i] === '1' ? 1 : 0;

    if (encoding === 'Manchester') {
      // IEEE 802.3 Manchester: 0 -> high-to-low, 1 -> low-to-high
      const firstHalf = bit === 0 ? 1 : -1;
      const secondHalf = bit === 0 ? -1 : 1;
      points.push({ index: idx, timeUs: idx * 256, amplitude: firstHalf, bitValue: bit });
      idx += 1;
      points.push({ index: idx, timeUs: idx * 256, amplitude: secondHalf, bitValue: bit });
      idx += 1;
    } else {
      // Biphase: always toggle at boundary; toggle mid-cell if bit === 1
      prevState = prevState === 1 ? 0 : 1;
      const firstHalf = prevState === 1 ? 1 : -1;
      if (bit === 1) {
        prevState = prevState === 1 ? 0 : 1;
      }
      const secondHalf = prevState === 1 ? 1 : -1;
      points.push({ index: idx, timeUs: idx * 200, amplitude: firstHalf, bitValue: bit });
      idx += 1;
      points.push({ index: idx, timeUs: idx * 200, amplitude: secondHalf, bitValue: bit });
      idx += 1;
    }
  }

  return points;
}

export function buildRfidTimeline(tag: RfidVirtualTag): TimelineEventItem[] {
  return [
    {
      step: 1,
      timeUs: 0,
      actor: 'LF Coil (125 kHz)',
      label: 'Inductive Field Energized',
      detail: '125 kHz magnetic field induces voltage across virtual tag coil.',
    },
    {
      step: 2,
      timeUs: 512,
      actor: 'Virtual Tag',
      label: 'Load Modulation Preamble',
      detail: `Tag begins continuous ${tag.encoding} bit stream at ${tag.dataRateBps} bps.`,
    },
    {
      step: 3,
      timeUs: 2400,
      actor: 'Virtual Reader',
      label: 'Envelope Demodulation',
      detail: 'Reader detects load-modulation voltage drops across antenna coil.',
    },
    {
      step: 4,
      timeUs: 4800,
      actor: 'Virtual Reader',
      label: `Decoded Synthetic ID (${tag.fictionalIdHex})`,
      detail: `Fictional tag structure (${tag.formatLabel}) validated cleanly.`,
    },
  ];
}
