import { z } from 'zod';
import type { TimelineEventItem, WaveformPoint } from '@/core/protocol-labs/types';

export const OneWireDeviceSchema = z.object({
  id: z.string(),
  name: z.string(),
  familyCodeHex: z.string(),
  serialBytesHex: z.array(z.string()).length(6),
  description: z.string(),
  conceptualNote: z.string(),
  synthetic: z.literal(true),
  educationalOnly: z.literal(true),
});

export type OneWireDevice = z.infer<typeof OneWireDeviceSchema>;

/**
 * Maxim/Dallas 1-Wire CRC-8 polynomial (x^8 + x^5 + x^4 + 1, reflected 0x8C).
 */
export function computeOneWireCrc8(bytes: number[]): number {
  let crc = 0;
  for (const byte of bytes) {
    let inByte = byte & 0xff;
    for (let bit = 0; bit < 8; bit += 1) {
      const mix = (crc ^ inByte) & 0x01;
      crc >>= 1;
      if (mix !== 0) {
        crc ^= 0x8c;
      }
      inByte >>= 1;
    }
  }
  return crc & 0xff;
}

export function buildOneWireRom(device: OneWireDevice): {
  romBytesHex: string[];
  crc8Hex: string;
  crcValid: boolean;
  fullRomFormatted: string;
} {
  const familyNum = Number.parseInt(device.familyCodeHex, 16) & 0xff;
  const serialNums = device.serialBytesHex.map((h) => Number.parseInt(h, 16) & 0xff);
  const firstSeven = [familyNum, ...serialNums];
  const crc = computeOneWireCrc8(firstSeven);
  const crcHex = crc.toString(16).padStart(2, '0').toUpperCase();
  const romBytesHex = [
    familyNum.toString(16).padStart(2, '0').toUpperCase(),
    ...serialNums.map((n) => n.toString(16).padStart(2, '0').toUpperCase()),
    crcHex,
  ];
  return {
    romBytesHex,
    crc8Hex: crcHex,
    crcValid: computeOneWireCrc8([...firstSeven, crc]) === 0,
    fullRomFormatted: romBytesHex.join(':'),
  };
}

export const ONEWIRE_VIRTUAL_DEVICES: readonly OneWireDevice[] = [
  {
    id: 'ow-serial-demo',
    name: 'DS1990A-Style Conceptual ROM Key',
    familyCodeHex: '01',
    serialBytesHex: ['A4', '31', '9C', '00', '12', '5E'],
    description: 'Read-only 64-bit ROM identifier model illustrating family code 0x01 and CRC-8 validation.',
    conceptualNote: 'Fictional identifier for 1-Wire bus timing education only; not a real access token.',
    synthetic: true,
    educationalOnly: true,
  },
  {
    id: 'ow-thermal-probe',
    name: 'DS18B20-Style Thermal Sensor Probe',
    familyCodeHex: '28',
    serialBytesHex: ['F1', '08', '4B', '19', '00', '7A'],
    description: '1-Wire temperature sensor model showing family code 0x28 and scratchpad read concepts.',
    conceptualNote: 'Simulated bus handshake and ROM enumeration only.',
    synthetic: true,
    educationalOnly: true,
  },
  {
    id: 'ow-eeprom-demo',
    name: 'DS1971-Style Conceptual Memory Token',
    familyCodeHex: '14',
    serialBytesHex: ['3C', '55', '81', '02', '44', '11'],
    description: 'Conceptual 1-Wire EEPROM device illustrating family code 0x14.',
    conceptualNote: 'Fictional lab specimen; never reads or duplicates physical iButtons.',
    synthetic: true,
    educationalOnly: true,
  },
].map((d) => OneWireDeviceSchema.parse(d));

export function buildOneWireResetWaveform(devicePresent: boolean): WaveformPoint[] {
  // Open-drain bus: idle HIGH (1), Master Reset LOW (0) for 480us, Release HIGH, Slave Presence LOW if present
  const pattern: Array<{ amp: number; timeUs: number; bit: 0 | 1 }> = [
    { timeUs: 0, amp: 1, bit: 1 },
    { timeUs: 40, amp: 0, bit: 0 },
    { timeUs: 240, amp: 0, bit: 0 },
    { timeUs: 480, amp: 0, bit: 0 },
    { timeUs: 520, amp: 1, bit: 1 },
    { timeUs: 580, amp: devicePresent ? 0 : 1, bit: devicePresent ? 0 : 1 },
    { timeUs: 720, amp: devicePresent ? 0 : 1, bit: devicePresent ? 0 : 1 },
    { timeUs: 860, amp: 1, bit: 1 },
    { timeUs: 960, amp: 1, bit: 1 },
  ];

  return pattern.map((step, index) => ({
    index,
    timeUs: step.timeUs,
    amplitude: step.amp,
    bitValue: step.bit,
  }));
}

export function buildOneWireTimeline(
  device: OneWireDevice | null,
  presenceDetected: boolean,
): TimelineEventItem[] {
  const rom = device ? buildOneWireRom(device) : null;
  const timeline: TimelineEventItem[] = [
    {
      step: 1,
      timeUs: 0,
      actor: '1-Wire Master',
      label: 'Pull Bus LOW (Reset Pulse ~480 µs)',
      detail: 'Master discharges open-drain line to reset any attached virtual slaves.',
    },
    {
      step: 2,
      timeUs: 520,
      actor: 'Pull-Up Resistor',
      label: 'Bus Released HIGH',
      detail: 'External 4.7 kΩ pull-up model returns line HIGH so slaves may respond.',
    },
    {
      step: 3,
      timeUs: 585,
      actor: device ? device.name : 'Empty Bus',
      label: presenceDetected ? 'Presence Pulse LOW (~140 µs)' : 'No Presence Pulse (Bus Stays HIGH)',
      detail: presenceDetected
        ? 'Attached virtual slave acknowledges reset pulse.'
        : 'No virtual device attached; master detects open bus.',
    },
  ];

  if (presenceDetected && rom) {
    timeline.push({
      step: 4,
      timeUs: 960,
      actor: '1-Wire Master',
      label: 'Send READ ROM (0x33)',
      detail: `Master clocks 64 ROM bits: ${rom.fullRomFormatted} (CRC8=0x${rom.crc8Hex}, valid=${rom.crcValid}).`,
    });
  }

  return timeline;
}
