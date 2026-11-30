import { listDeviceProfiles } from '@/core/devices/profiles';
import type { DeviceId, DeviceProfile } from '@/types/device';
import {
  PeripheralKind,
  RegisteredDeviceDescriptor,
  SimulationError,
} from '@/core/simulation/types';

const DEFAULT_DEVICE_PERIPHERALS: Record<DeviceId, PeripheralKind[]> = {
  'flipper-zero': ['display', 'buttons', 'battery', 'storage', 'gpio'],
  'flipper-one': ['display', 'buttons', 'battery', 'storage', 'gpio'],
};

export class DeviceRegistry {
  private readonly devices = new Map<DeviceId, RegisteredDeviceDescriptor>();

  public registerDefaults(): void {
    for (const profile of listDeviceProfiles()) {
      if (!this.devices.has(profile.id)) {
        this.register(profile);
      }
    }
  }

  public register(
    profile: DeviceProfile,
    supportedPeripherals?: PeripheralKind[],
  ): RegisteredDeviceDescriptor {
    if (this.devices.has(profile.id)) {
      throw new SimulationError(
        'DUPLICATE_DEVICE_ID',
        `Virtual device "${profile.id}" is already registered in the simulation engine.`,
        { deviceId: profile.id },
      );
    }

    const descriptor: RegisteredDeviceDescriptor = {
      id: profile.id,
      profile,
      hardwareCertainty: profile.hardware.certainty,
      supportedPeripherals:
        supportedPeripherals ?? [...DEFAULT_DEVICE_PERIPHERALS[profile.id]],
      powerState: 'on',
      registeredAtMs: Date.now(),
    };

    this.devices.set(profile.id, descriptor);
    return descriptor;
  }

  public get(deviceId: DeviceId): RegisteredDeviceDescriptor {
    const found = this.devices.get(deviceId);
    if (!found) {
      throw new SimulationError(
        'DEVICE_NOT_FOUND',
        `Virtual device "${deviceId}" is not registered in the simulation engine.`,
        { deviceId },
      );
    }
    return found;
  }

  public has(deviceId: DeviceId): boolean {
    return this.devices.has(deviceId);
  }

  public updatePowerState(
    deviceId: DeviceId,
    powerState: RegisteredDeviceDescriptor['powerState'],
  ): RegisteredDeviceDescriptor {
    const existing = this.get(deviceId);
    const updated: RegisteredDeviceDescriptor = {
      ...existing,
      powerState,
    };
    this.devices.set(deviceId, updated);
    return updated;
  }

  public listAll(): RegisteredDeviceDescriptor[] {
    return Array.from(this.devices.values());
  }

  public clear(): void {
    this.devices.clear();
  }
}
