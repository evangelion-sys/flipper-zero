import type {
  DeviceId,
  PeripheralRegistryView,
  StorageBridgeAdapter,
} from '@/core/simulation/types';
import type { PeripheralChangeNotifier } from '@/core/simulation/peripherals/VirtualPeripheral';
import { BaseVirtualPeripheral } from '@/core/simulation/peripherals/VirtualPeripheral';
import { VirtualDisplay } from '@/core/simulation/peripherals/VirtualDisplay';
import { VirtualButtons } from '@/core/simulation/peripherals/VirtualButtons';
import { VirtualBattery } from '@/core/simulation/peripherals/VirtualBattery';
import { VirtualStorage } from '@/core/simulation/peripherals/VirtualStorage';
import { VirtualGPIO } from '@/core/simulation/peripherals/VirtualGPIO';

export {
  BaseVirtualPeripheral,
  VirtualDisplay,
  VirtualButtons,
  VirtualBattery,
  VirtualStorage,
  VirtualGPIO,
};

export interface ManagedPeripheralSet extends PeripheralRegistryView {
  resetAll(): void;
  disposeAll(): void;
}

export function createPeripheralSetForDevice(
  deviceId: DeviceId,
  options: {
    onChange?: PeripheralChangeNotifier;
    storageAdapter?: StorageBridgeAdapter;
  } = {},
): ManagedPeripheralSet {
  const display = new VirtualDisplay(deviceId, options.onChange);
  const buttons = new VirtualButtons(deviceId, options.onChange);
  const battery = new VirtualBattery(deviceId, options.onChange);
  const storage = new VirtualStorage(deviceId, options.onChange, options.storageAdapter);
  const gpio = new VirtualGPIO(deviceId, options.onChange);

  return {
    display,
    buttons,
    battery,
    storage,
    gpio,
    resetAll() {
      display.reset();
      buttons.reset();
      battery.reset();
      storage.reset();
      gpio.reset();
    },
    disposeAll() {
      display.dispose();
      buttons.dispose();
      battery.dispose();
      storage.dispose();
      gpio.dispose();
    },
  };
}
