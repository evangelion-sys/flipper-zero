import { z } from 'zod';
import { createSeededPrng } from '@/core/simulation/data/seededPrng';
import type { DeviceId, GpioLogicLevel } from '@/core/simulation/types';

export const SyntheticTelemetryFrameSchema = z.object({
  seed: z.number().int(),
  step: z.number().int().min(0),
  deviceId: z.enum(['flipper-zero', 'flipper-one']),
  sampleHex: z.string(),
  voltageMillivolts: z.number().int().min(0).max(5500),
  temperatureCelsius: z.number().min(-10).max(95),
  synthetic: z.literal(true),
});

export type SyntheticTelemetryFrame = z.infer<typeof SyntheticTelemetryFrameSchema>;

/**
 * Generates deterministic synthetic telemetry samples using seeded PRNG.
 */
export function generateSyntheticTelemetryFrame(
  seed: number,
  step: number,
  deviceId: DeviceId,
): SyntheticTelemetryFrame {
  const prng = createSeededPrng(seed + step * 97 + (deviceId === 'flipper-one' ? 31 : 7));
  const bytes = prng.nextBytes(4);
  const sampleHex = bytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
  const baseVoltage = deviceId === 'flipper-zero' ? 3300 : 3800;
  const voltageMillivolts = baseVoltage + prng.nextInt(-85, 85);
  const temperatureCelsius = Number((deviceId === 'flipper-zero' ? 28 + prng.nextFloat(0, 4.5) : 34 + prng.nextFloat(0, 7.5)).toFixed(1));

  return SyntheticTelemetryFrameSchema.parse({
    seed,
    step,
    deviceId,
    sampleHex,
    voltageMillivolts,
    temperatureCelsius,
    synthetic: true,
  });
}

/**
 * Generates a repeatable synthetic digital HIGH/LOW sequence from a numeric seed.
 */
export function generateSyntheticGpioWave(seed: number, length: number): GpioLogicLevel[] {
  const prng = createSeededPrng(seed);
  const count = Math.max(1, Math.min(64, Math.floor(length)));
  const wave: GpioLogicLevel[] = [];
  for (let i = 0; i < count; i += 1) {
    wave.push(prng.next() >= 0.5 ? 'HIGH' : 'LOW');
  }
  return wave;
}
