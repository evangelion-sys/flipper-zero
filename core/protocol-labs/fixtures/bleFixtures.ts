import { z } from 'zod';

export const BleCharacteristicSchema = z.object({
  uuid: z.string(),
  name: z.string(),
  properties: z.array(z.enum(['read', 'write', 'notify'])),
  initialValue: z.string(),
  allowedWriteValues: z.array(z.string()).optional(),
  descriptorNote: z.string(),
});

export type BleCharacteristicDef = z.infer<typeof BleCharacteristicSchema>;

export const BleServiceSchema = z.object({
  uuid: z.string(),
  name: z.string(),
  characteristics: z.array(BleCharacteristicSchema),
});

export type BleServiceDef = z.infer<typeof BleServiceSchema>;

export const BleVirtualPeripheralSchema = z.object({
  id: z.string(),
  localName: z.string(),
  syntheticAddress: z.string(),
  rssiDbm: z.number().int(),
  advIntervalMs: z.number().int(),
  advertisedServiceUuids: z.array(z.string()),
  manufacturerNote: z.string(),
  services: z.array(BleServiceSchema),
  synthetic: z.literal(true),
  educationalOnly: z.literal(true),
});

export type BleVirtualPeripheral = z.infer<typeof BleVirtualPeripheralSchema>;

export const BLE_VIRTUAL_PERIPHERALS: readonly BleVirtualPeripheral[] = [
  {
    id: 'ble-env-sensor',
    localName: 'LabEnvSensor-01',
    syntheticAddress: 'FA:CE:00:11:22:01',
    rssiDbm: -52,
    advIntervalMs: 250,
    advertisedServiceUuids: ['0x181A', '0x180F'],
    manufacturerNote: 'Fictional Environmental Telemetry Node (Synthetic)',
    services: [
      {
        uuid: '0x181A',
        name: 'Environmental Sensing (Educational)',
        characteristics: [
          {
            uuid: '0x2A6E',
            name: 'Simulated Temperature',
            properties: ['read', 'notify'],
            initialValue: '23.4 C',
            descriptorNote: 'CCCD (0x2902): Client Characteristic Configuration for notifications',
          },
          {
            uuid: '0x2A6F',
            name: 'Sampling Mode Control',
            properties: ['read', 'write'],
            initialValue: 'NORMAL',
            allowedWriteValues: ['NORMAL', 'LOW_POWER', 'FAST_POLL'],
            descriptorNote: 'Characteristic User Description (0x2901): Allowed modes NORMAL | LOW_POWER | FAST_POLL',
          },
        ],
      },
      {
        uuid: '0x180F',
        name: 'Virtual Battery Service',
        characteristics: [
          {
            uuid: '0x2A19',
            name: 'Battery Level',
            properties: ['read', 'notify'],
            initialValue: '88%',
            descriptorNote: 'CCCD (0x2902) notification enabled when subscribed',
          },
        ],
      },
    ],
    synthetic: true,
    educationalOnly: true,
  },
  {
    id: 'ble-beacon-edu',
    localName: 'BeaconTag-Edu',
    syntheticAddress: 'FA:CE:00:11:22:02',
    rssiDbm: -64,
    advIntervalMs: 500,
    advertisedServiceUuids: ['0xFEAA'],
    manufacturerNote: 'Fictional Classroom Eddystone-Style Beacon',
    services: [
      {
        uuid: '0x180A',
        name: 'Device Information (Synthetic)',
        characteristics: [
          {
            uuid: '0x2A29',
            name: 'Manufacturer Name',
            properties: ['read'],
            initialValue: 'FLIPPER-LAB-EDU',
            descriptorNote: 'Read-only characteristic metadata',
          },
          {
            uuid: '0x2A24',
            name: 'Beacon Label',
            properties: ['read', 'write'],
            initialValue: 'BENCH-A',
            allowedWriteValues: ['BENCH-A', 'BENCH-B', 'LAB-NORTH'],
            descriptorNote: 'Allows safe fictional bench identifier updates',
          },
        ],
      },
    ],
    synthetic: true,
    educationalOnly: true,
  },
  {
    id: 'ble-pulse-sim',
    localName: 'PulseDemo-Sim',
    syntheticAddress: 'FA:CE:00:11:22:03',
    rssiDbm: -48,
    advIntervalMs: 300,
    advertisedServiceUuids: ['0x180D'],
    manufacturerNote: 'Fictional Heart-Rate Profile Simulator',
    services: [
      {
        uuid: '0x180D',
        name: 'Heart Rate Profile (Synthetic)',
        characteristics: [
          {
            uuid: '0x2A37',
            name: 'Simulated BPM Stream',
            properties: ['read', 'notify'],
            initialValue: '72 bpm',
            descriptorNote: 'CCCD (0x2902): Notify-capable telemetry characteristic',
          },
          {
            uuid: '0x2A39',
            name: 'Simulation Control Point',
            properties: ['write'],
            initialValue: 'IDLE',
            allowedWriteValues: ['IDLE', 'RESTING', 'ACTIVE'],
            descriptorNote: 'Write-only control point accepting RESTING | ACTIVE | IDLE',
          },
        ],
      },
    ],
    synthetic: true,
    educationalOnly: true,
  },
].map((p) => BleVirtualPeripheralSchema.parse(p));
