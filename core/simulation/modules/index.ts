import { ModuleRegistry } from '@/core/simulation/modules/ModuleRegistry';
import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import { ButtonInteractionModule } from '@/core/simulation/modules/ButtonInteractionModule';
import { BatterySimulationModule } from '@/core/simulation/modules/BatterySimulationModule';
import { GpioLogicModule } from '@/core/simulation/modules/GpioLogicModule';
import { StorageOperationsModule } from '@/core/simulation/modules/StorageOperationsModule';
import { SubGhzLabModule } from '@/core/simulation/modules/protocols/SubGhzLabModule';
import { NfcLabModule } from '@/core/simulation/modules/protocols/NfcLabModule';
import { RfidLabModule } from '@/core/simulation/modules/protocols/RfidLabModule';
import { InfraredLabModule } from '@/core/simulation/modules/protocols/InfraredLabModule';
import { IButtonLabModule } from '@/core/simulation/modules/protocols/IButtonLabModule';
import { BleLabModule } from '@/core/simulation/modules/protocols/BleLabModule';
import { ElectronicsWorkbenchModule } from '@/core/simulation/modules/electronics/ElectronicsWorkbenchModule';
import { GpioStudioModule } from '@/core/simulation/modules/electronics/GpioStudioModule';
import { UartLabModule } from '@/core/simulation/modules/electronics/UartLabModule';
import { SpiLabModule } from '@/core/simulation/modules/electronics/SpiLabModule';
import { I2cLabModule } from '@/core/simulation/modules/electronics/I2cLabModule';
import { UsbLabModule } from '@/core/simulation/modules/electronics/UsbLabModule';
import { LogicAnalyzerModule } from '@/core/simulation/modules/electronics/LogicAnalyzerModule';
import { VirtualOSModule } from '@/core/simulation/modules/VirtualOSModule';

export {
  ModuleRegistry,
  BaseSimulationModule,
  ButtonInteractionModule,
  BatterySimulationModule,
  GpioLogicModule,
  StorageOperationsModule,
  SubGhzLabModule,
  NfcLabModule,
  RfidLabModule,
  InfraredLabModule,
  IButtonLabModule,
  BleLabModule,
  ElectronicsWorkbenchModule,
  GpioStudioModule,
  UartLabModule,
  SpiLabModule,
  I2cLabModule,
  UsbLabModule,
  LogicAnalyzerModule,
  VirtualOSModule,
};

export function registerDefaultSimulationModules(registry: ModuleRegistry): void {
  const factories = [
    () => new ButtonInteractionModule(),
    () => new BatterySimulationModule(),
    () => new GpioLogicModule(),
    () => new StorageOperationsModule(),
    () => new SubGhzLabModule(),
    () => new NfcLabModule(),
    () => new RfidLabModule(),
    () => new InfraredLabModule(),
    () => new IButtonLabModule(),
    () => new BleLabModule(),
    () => new ElectronicsWorkbenchModule(),
    () => new GpioStudioModule(),
    () => new UartLabModule(),
    () => new SpiLabModule(),
    () => new I2cLabModule(),
    () => new UsbLabModule(),
    () => new LogicAnalyzerModule(),
    () => new VirtualOSModule(),
  ];

  for (const factory of factories) {
    const probe = factory();
    if (!registry.has(probe.descriptor.id)) {
      registry.register(factory);
    }
  }
}
