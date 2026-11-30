import { DeviceId, DeviceProfile, DeviceProfileSchema } from '@/types/device';
import { FLIPPER_ZERO_PROFILE } from './flipperZero';
import { FLIPPER_ONE_PROFILE } from './flipperOne';
import { capabilityRegistry } from '../capabilities/registry';

export const DEVICE_PROFILE_MAP: Record<DeviceId, DeviceProfile> = {
  'flipper-zero': FLIPPER_ZERO_PROFILE,
  'flipper-one': FLIPPER_ONE_PROFILE,
};

export function listDeviceProfiles(): DeviceProfile[] {
  return [FLIPPER_ZERO_PROFILE, FLIPPER_ONE_PROFILE];
}

export function getDeviceProfile(id: DeviceId): DeviceProfile {
  return DEVICE_PROFILE_MAP[id];
}

export function getDeviceProfileBySlug(slug: 'zero' | 'one'): DeviceProfile {
  return slug === 'zero' ? FLIPPER_ZERO_PROFILE : FLIPPER_ONE_PROFILE;
}

export function getCapabilitiesForDevice(id: DeviceId) {
  const profile = getDeviceProfile(id);
  return capabilityRegistry.listByIds(profile.capabilityIds);
}

export function validateDeviceProfile(input: unknown): DeviceProfile {
  return DeviceProfileSchema.parse(input);
}
