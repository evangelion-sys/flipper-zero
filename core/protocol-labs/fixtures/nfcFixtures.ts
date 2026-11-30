import { z } from 'zod';
import type { TimelineEventItem } from '@/core/protocol-labs/types';

export const NfcMemoryBlockSchema = z.object({
  blockIndex: z.number().int().min(0),
  label: z.string(),
  hexBytes: z.string(),
  accessRole: z.enum(['uid-meta', 'capability-container', 'ndef-data', 'lock-or-padding']),
  note: z.string(),
});

export type NfcMemoryBlock = z.infer<typeof NfcMemoryBlockSchema>;

export const NfcVirtualTagSchema = z.object({
  id: z.string(),
  name: z.string(),
  tagStandard: z.enum(['ISO14443-3A / Type 2 Concept', 'ISO14443-4 / Type 4 Concept']),
  fictionalUid: z.string(),
  atqa: z.string(),
  sak: z.string(),
  memoryBytesTotal: z.number().int().positive(),
  ndefSupported: z.boolean(),
  defaultNdefText: z.string(),
  description: z.string(),
  memoryMap: z.array(NfcMemoryBlockSchema),
  synthetic: z.literal(true),
  educationalOnly: z.literal(true),
});

export type NfcVirtualTag = z.infer<typeof NfcVirtualTagSchema>;

export const NFC_VIRTUAL_TAGS: readonly NfcVirtualTag[] = [
  {
    id: 'nfc-type2-library',
    name: 'Fictional Library Book Label (Type 2 Concept)',
    tagStandard: 'ISO14443-3A / Type 2 Concept',
    fictionalUid: '04:A1:B2:C3:D4:E5:01',
    atqa: '00 44',
    sak: '00',
    memoryBytesTotal: 144,
    ndefSupported: true,
    defaultNdefText: 'EDU-CATALOG:EMBEDDED-101',
    description:
      'Simplified Type 2 contactless tag example showing 4-byte page layout, Capability Container (CC), and NDEF text payload.',
    memoryMap: [
      { blockIndex: 0, label: 'Page 00', hexBytes: '04 A1 B2 89', accessRole: 'uid-meta', note: 'Synthetic UID bytes 0–2 + BCC0' },
      { blockIndex: 1, label: 'Page 01', hexBytes: 'C3 D4 E5 01', accessRole: 'uid-meta', note: 'Synthetic UID bytes 3–6' },
      { blockIndex: 2, label: 'Page 02', hexBytes: '90 48 00 00', accessRole: 'lock-or-padding', note: 'Internal byte & simulated read-only lock status' },
      { blockIndex: 3, label: 'Page 03', hexBytes: 'E1 10 12 00', accessRole: 'capability-container', note: 'NDEF Magic (0xE1), v1.0, 144B capacity' },
      { blockIndex: 4, label: 'Page 04', hexBytes: '03 1B D1 01', accessRole: 'ndef-data', note: 'NDEF TLV header + Well-Known Record flags' },
      { blockIndex: 5, label: 'Page 05', hexBytes: '17 54 02 65', accessRole: 'ndef-data', note: 'Type "T" (Text), lang="en" header' },
    ],
    synthetic: true,
    educationalOnly: true,
  },
  {
    id: 'nfc-type4-conference',
    name: 'Fictional Conference Poster Tag (Type 4 Concept)',
    tagStandard: 'ISO14443-4 / Type 4 Concept',
    fictionalUid: '04:F0:11:22:33:44:99',
    atqa: '03 44',
    sak: '20',
    memoryBytesTotal: 2048,
    ndefSupported: true,
    defaultNdefText: 'https://example.edu/flipper-lab-nfc',
    description:
      'Conceptual Type 4 tag using ISO-DEP (SAK 0x20) file-selection APDUs and larger NDEF message buffer.',
    memoryMap: [
      { blockIndex: 0, label: 'CC File', hexBytes: '00 0F 20 00', accessRole: 'capability-container', note: 'Type 4 Capability Container metadata' },
      { blockIndex: 1, label: 'NDEF Len', hexBytes: '00 24 D1 01', accessRole: 'ndef-data', note: 'NDEF File length + URI Record header (0x55)' },
      { blockIndex: 2, label: 'NDEF Body', hexBytes: '20 55 04 65', accessRole: 'ndef-data', note: 'URI prefix 0x04 ("https://") + payload bytes' },
      { blockIndex: 3, label: 'Trail', hexBytes: '78 61 6D 70', accessRole: 'ndef-data', note: 'Continuation of synthetic educational URI' },
    ],
    synthetic: true,
    educationalOnly: true,
  },
  {
    id: 'nfc-type2-sensor-cfg',
    name: 'Fictional Workbench Asset Tag (Type 2 Concept)',
    tagStandard: 'ISO14443-3A / Type 2 Concept',
    fictionalUid: '04:77:88:99:AA:BB:02',
    atqa: '00 44',
    sak: '00',
    memoryBytesTotal: 504,
    ndefSupported: true,
    defaultNdefText: 'LAB-BENCH-CALIBRATION-SYNTHETIC',
    description:
      'Extended Type 2 tag structure illustrating multi-page NDEF storage for benign inventory metadata.',
    memoryMap: [
      { blockIndex: 0, label: 'Page 00', hexBytes: '04 77 88 12', accessRole: 'uid-meta', note: 'Synthetic UID prefix' },
      { blockIndex: 1, label: 'Page 01', hexBytes: '99 AA BB 02', accessRole: 'uid-meta', note: 'Synthetic UID suffix' },
      { blockIndex: 2, label: 'Page 03', hexBytes: 'E1 10 3E 00', accessRole: 'capability-container', note: 'NDEF Magic (0xE1), 504B conceptual size' },
      { blockIndex: 3, label: 'Page 04', hexBytes: '03 22 D1 01', accessRole: 'ndef-data', note: 'NDEF Text record header' },
    ],
    synthetic: true,
    educationalOnly: true,
  },
].map((t) => NfcVirtualTagSchema.parse(t));

export interface SynthesizedNdefRecord {
  recordType: 'T' | 'U';
  textPayload: string;
  tnfHeaderHex: string;
  totalBytes: number;
  hexPreview: string;
}

export function buildSyntheticNdefRecord(
  recordType: 'T' | 'U',
  rawText: string,
): SynthesizedNdefRecord {
  const cleanText = rawText.trim().slice(0, 64) || 'FLIPPER-LAB-EDU';
  const encoder = new TextEncoder();
  const payloadBytes = Array.from(encoder.encode(cleanText));
  const langBytes = recordType === 'T' ? [0x02, 0x65, 0x6e] : [0x00]; // 'en' or no URI abbrev
  const payloadLength = payloadBytes.length + langBytes.length;
  const headerBytes = [0xd1, 0x01, payloadLength, recordType === 'T' ? 0x54 : 0x55];
  const fullBytes = [...headerBytes, ...langBytes, ...payloadBytes];

  return {
    recordType,
    textPayload: cleanText,
    tnfHeaderHex: '0xD1 (MB=1, ME=1, SR=1, TNF=Well-Known)',
    totalBytes: fullBytes.length,
    hexPreview: fullBytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' '),
  };
}

export function buildNfcExchangeTimeline(tag: NfcVirtualTag): TimelineEventItem[] {
  const isType4 = tag.tagStandard.includes('Type 4');
  const steps: TimelineEventItem[] = [
    {
      step: 1,
      timeUs: 0,
      actor: 'Virtual Reader',
      label: 'RF Field Activation (13.56 MHz)',
      detail: 'Inductive 13.56 MHz carrier powers passive virtual transponder.',
    },
    {
      step: 2,
      timeUs: 450,
      actor: 'Virtual Reader',
      label: 'REQA / WUPA Wake-Up',
      detail: 'Reader polls for nearby ISO 14443-A targets.',
    },
    {
      step: 3,
      timeUs: 900,
      actor: 'Virtual Tag',
      label: `ATQA (${tag.atqa})`,
      detail: 'Tag signals frame structure & synthetic UID size.',
    },
    {
      step: 4,
      timeUs: 1500,
      actor: 'Reader ↔ Tag',
      label: `Anti-Collision & SELECT (${tag.fictionalUid})`,
      detail: `Reader resolves collision and receives SAK=${tag.sak}.`,
    },
    {
      step: 5,
      timeUs: 2300,
      actor: 'Virtual Reader',
      label: isType4 ? 'RATS / Select NDEF Application' : 'READ Page 03 (Capability Container)',
      detail: isType4
        ? 'Activates ISO-DEP layer and opens synthetic NDEF file.'
        : 'Reads NDEF Magic 0xE1 capability container.',
    },
    {
      step: 6,
      timeUs: 3200,
      actor: 'Virtual Tag',
      label: 'NDEF Payload Returned',
      detail: `Delivers synthetic payload "${tag.defaultNdefText}".`,
    },
  ];
  return steps;
}
