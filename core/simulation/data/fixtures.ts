import { z } from 'zod';
import type { GpioLogicLevel } from '@/core/simulation/types';

export const SyntheticGpioPatternSchema = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string(),
  pinId: z.string(),
  levels: z.array(z.enum(['HIGH', 'LOW'])).min(2),
  intervalMs: z.number().int().positive(),
  synthetic: z.literal(true),
  educationalNote: z.string(),
});

export type SyntheticGpioPattern = z.infer<typeof SyntheticGpioPatternSchema>;

export const SyntheticBatteryProfileSchema = z.object({
  id: z.string(),
  label: z.string(),
  initialChargePercent: z.number().min(0).max(100),
  drainRatePerTick: z.number().min(0).max(25),
  chargeRatePerTick: z.number().min(0).max(25),
  lowBatteryThreshold: z.number().min(1).max(50),
  synthetic: z.literal(true),
});

export type SyntheticBatteryProfile = z.infer<typeof SyntheticBatteryProfileSchema>;

export const SyntheticProtocolEnvelopeSchema = z.object({
  id: z.string(),
  protocolFamily: z.enum(['subghz', 'nfc', 'rfid-125khz', 'infrared', 'uart', 'ethernet']),
  title: z.string(),
  summary: z.string(),
  sampleBytesHex: z.array(z.string()),
  decoderStatus: z.literal('future-phase-placeholder'),
  synthetic: z.literal(true),
  educationalOnly: z.literal(true),
});

export type SyntheticProtocolEnvelope = z.infer<typeof SyntheticProtocolEnvelopeSchema>;

export const GPIO_SIGNAL_PATTERNS: readonly SyntheticGpioPattern[] = [
  SyntheticGpioPatternSchema.parse({
    id: 'gpio-square-clock',
    label: 'Synthetic 50% Square Wave',
    description: 'Alternating HIGH/LOW educational digital output pattern for GPIO pin verification.',
    pinId: 'PA7',
    levels: ['HIGH', 'LOW', 'HIGH', 'LOW', 'HIGH', 'LOW'] satisfies GpioLogicLevel[],
    intervalMs: 400,
    synthetic: true,
    educationalNote: 'Illustrates deterministic digital pin toggling without physical electrical load.',
  }),
  SyntheticGpioPatternSchema.parse({
    id: 'gpio-uart-preamble',
    label: 'Synthetic Serial Preamble Burst',
    description: 'Simulated start-bit and data transitions modeled on PA6.',
    pinId: 'PA6',
    levels: ['HIGH', 'LOW', 'HIGH', 'HIGH', 'LOW', 'LOW', 'HIGH'] satisfies GpioLogicLevel[],
    intervalMs: 350,
    synthetic: true,
    educationalNote: 'Educational preamble trace; full UART frame decoding belongs to Electronics Lab.',
  }),
];

export const BATTERY_DRAIN_PROFILES: readonly SyntheticBatteryProfile[] = [
  SyntheticBatteryProfileSchema.parse({
    id: 'standard-idle',
    label: 'Standard Lab Idle Profile',
    initialChargePercent: 84,
    drainRatePerTick: 2,
    chargeRatePerTick: 5,
    lowBatteryThreshold: 20,
    synthetic: true,
  }),
  SyntheticBatteryProfileSchema.parse({
    id: 'accelerated-drain-demo',
    label: 'Accelerated Low-Battery Threshold Demo',
    initialChargePercent: 32,
    drainRatePerTick: 6,
    chargeRatePerTick: 8,
    lowBatteryThreshold: 20,
    synthetic: true,
  }),
];

export const PROTOCOL_FIXTURE_ENVELOPES: readonly SyntheticProtocolEnvelope[] = [
  SyntheticProtocolEnvelopeSchema.parse({
    id: 'env-subghz-ook-demo',
    protocolFamily: 'subghz',
    title: 'Sub-GHz OOK Educational Fixture Envelope',
    summary: 'Synthetic frame envelope reserved for Phase 5 Protocol Lab integration.',
    sampleBytesHex: ['AA', '55', '0F', 'F0'],
    decoderStatus: 'future-phase-placeholder',
    synthetic: true,
    educationalOnly: true,
  }),
  SyntheticProtocolEnvelopeSchema.parse({
    id: 'env-nfc-iso14443a-demo',
    protocolFamily: 'nfc',
    title: 'ISO 14443-3A Synthetic Tag Envelope',
    summary: 'Synthetic contactless header fixture reserved for Phase 5 Protocol Lab.',
    sampleBytesHex: ['00', '04', '08', 'FE'],
    decoderStatus: 'future-phase-placeholder',
    synthetic: true,
    educationalOnly: true,
  }),
];
