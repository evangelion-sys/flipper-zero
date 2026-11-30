export * from '@/core/simulation/types';
export { SimulationEngine } from '@/core/simulation/core/SimulationEngine';
export { SimulationEventBus } from '@/core/simulation/core/SimulationEventBus';
export { SimulationScheduler } from '@/core/simulation/core/SimulationScheduler';
export { SimulationLifecycle } from '@/core/simulation/core/SimulationLifecycle';
export { SimulationSession } from '@/core/simulation/core/SimulationSession';
export { SimulationRegistry } from '@/core/simulation/core/SimulationRegistry';
export { DeviceRegistry } from '@/core/simulation/devices/DeviceRegistry';
export {
  validateModuleCompatibility,
  assertModuleCompatibility,
} from '@/core/simulation/devices/DeviceCapabilities';
export { DeviceStateMachine } from '@/core/simulation/devices/DeviceStateMachine';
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
  registerDefaultSimulationModules,
} from '@/core/simulation/modules';
export {
  VirtualDisplay,
  VirtualButtons,
  VirtualBattery,
  VirtualStorage,
  VirtualGPIO,
  createPeripheralSetForDevice,
} from '@/core/simulation/peripherals';
export { SimulationLogger } from '@/core/simulation/diagnostics/SimulationLogger';
export { SimulationMetrics } from '@/core/simulation/diagnostics/SimulationMetrics';
export { createSeededPrng } from '@/core/simulation/data/seededPrng';
export * from '@/core/simulation/data/fixtures';
export * from '@/core/simulation/data/generators';
