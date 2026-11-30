import { capabilityRegistry } from '@/core/devices/capabilities/registry';
import {
  ModuleCompatibilityResult,
  RegisteredDeviceDescriptor,
  SimulationError,
  SimulationModuleDescriptor,
} from '@/core/simulation/types';

export function validateModuleCompatibility(
  device: RegisteredDeviceDescriptor,
  moduleDescriptor: SimulationModuleDescriptor,
): ModuleCompatibilityResult {
  const unsupportedDevice = !moduleDescriptor.supportedDevices.includes(device.id);
  const missingCapabilities = moduleDescriptor.requiredCapabilities.filter((capId) => {
    const hasExact =
      device.profile.capabilityIds.includes(capId) && Boolean(capabilityRegistry.get(capId));
    if (hasExact) return false;
    const altMatch = moduleDescriptor.capabilityAlternatives?.some(
      (altId) =>
        device.profile.capabilityIds.includes(altId) && Boolean(capabilityRegistry.get(altId)),
    );
    return !altMatch;
  });
  const missingPeripherals = moduleDescriptor.requiredPeripherals.filter(
    (peripheral) => !device.supportedPeripherals.includes(peripheral),
  );

  const compatible =
    !unsupportedDevice && missingCapabilities.length === 0 && missingPeripherals.length === 0;

  let reason: string | undefined;
  if (!compatible) {
    const parts: string[] = [];
    if (unsupportedDevice) {
      parts.push(
        `module "${moduleDescriptor.name}" targets [${moduleDescriptor.supportedDevices.join(', ')}] and does not support ${device.profile.name}`,
      );
    }
    if (missingCapabilities.length > 0) {
      parts.push(
        `device ${device.profile.name} lacks required capabilities: ${missingCapabilities.join(', ')}`,
      );
    }
    if (missingPeripherals.length > 0) {
      parts.push(
        `device ${device.profile.name} lacks required peripherals: ${missingPeripherals.join(', ')}`,
      );
    }
    reason = `Incompatible simulation module: ${parts.join('; ')}.`;
  }

  return {
    compatible,
    deviceId: device.id,
    moduleId: moduleDescriptor.id,
    missingCapabilities,
    missingPeripherals,
    unsupportedDevice,
    reason,
  };
}

export function assertModuleCompatibility(
  device: RegisteredDeviceDescriptor,
  moduleDescriptor: SimulationModuleDescriptor,
): void {
  const result = validateModuleCompatibility(device, moduleDescriptor);
  if (!result.compatible) {
    throw new SimulationError(
      'INCOMPATIBLE_CAPABILITY',
      result.reason ?? `Module "${moduleDescriptor.id}" is incompatible with "${device.id}".`,
      {
        deviceId: device.id,
        moduleId: moduleDescriptor.id,
        missingCapabilities: result.missingCapabilities,
        missingPeripherals: result.missingPeripherals,
        unsupportedDevice: result.unsupportedDevice,
      },
    );
  }
}
