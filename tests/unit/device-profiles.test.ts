import { describe, it, expect } from 'vitest';
import {
  getCapabilitiesForDevice,
  getDeviceProfile,
  getDeviceProfileBySlug,
  listDeviceProfiles,
  validateDeviceProfile,
} from '@/core/devices/profiles';
import { capabilityRegistry } from '@/core/devices/capabilities/registry';

describe('Device Profile & Capability Registry Architecture', () => {
  it('exposes Flipper Zero and Flipper One profiles passing strict Zod validation', () => {
    const profiles = listDeviceProfiles();
    expect(profiles).toHaveLength(2);
    for (const profile of profiles) {
      expect(() => validateDeviceProfile(profile)).not.toThrow();
      expect(profile.plannedModules.every((m) => m.status === 'unimplemented')).toBe(true);
    }
  });

  it('resolves Flipper Zero reference profile and capabilities', () => {
    const zero = getDeviceProfile('flipper-zero');
    expect(getDeviceProfileBySlug('zero').id).toBe('flipper-zero');
    expect(zero.hardware.certainty).toBe('verified-reference');
    expect(zero.display.resolution).toContain('128');
    expect(zero.capabilityIds).toEqual(
      expect.arrayContaining(['nfc', 'rfid-125khz', 'subghz', 'infrared', 'ble', 'ibutton', 'gpio']),
    );

    const resolvedCaps = getCapabilitiesForDevice('flipper-zero');
    expect(resolvedCaps).toHaveLength(zero.capabilityIds.length);
  });

  it('marks Flipper One provisional specifications and capabilities explicitly', () => {
    const one = getDeviceProfile('flipper-one');
    expect(getDeviceProfileBySlug('one').id).toBe('flipper-one');
    expect(one.hardware.certainty).toBe('provisional');
    expect(one.display.certainty).toBe('provisional');
    expect(one.operatingEnvironment.certainty).toBe('provisional');
    expect(one.expansion.certainty).toBe('provisional');

    const resolvedCaps = getCapabilitiesForDevice('flipper-one');
    expect(resolvedCaps.every((c) => c.certainty === 'provisional')).toBe(true);
  });

  it('supports registering and querying capabilities in CapabilityRegistry', () => {
    expect(capabilityRegistry.listAll().length).toBeGreaterThanOrEqual(20);
    expect(capabilityRegistry.listByCategory('rf').length).toBeGreaterThanOrEqual(4);
  });
});
