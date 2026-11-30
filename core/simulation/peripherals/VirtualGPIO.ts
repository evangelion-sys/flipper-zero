import {
  DeviceId,
  GpioLogicLevel,
  GpioPeripheralState,
  GpioPinState,
  SimulationError,
} from '@/core/simulation/types';
import { BaseVirtualPeripheral, PeripheralChangeNotifier } from '@/core/simulation/peripherals/VirtualPeripheral';

function buildInitialPins(deviceId: DeviceId): Record<string, GpioPinState> {
  if (deviceId === 'flipper-zero') {
    const defs: Array<Omit<GpioPinState, 'toggleCount'>> = [
      { id: '5V', pinNumber: 1, label: '5V', role: 'power', mode: 'fixed', level: 'HIGH' },
      { id: 'PA7', pinNumber: 2, label: 'A7 (MOSI)', role: 'digital', mode: 'output', level: 'LOW' },
      { id: 'PA6', pinNumber: 3, label: 'A6 (MISO)', role: 'digital', mode: 'output', level: 'LOW' },
      { id: 'PA4', pinNumber: 4, label: 'A4 (CS)', role: 'digital', mode: 'output', level: 'HIGH' },
      { id: 'PB3', pinNumber: 5, label: 'B3 (SCK)', role: 'digital', mode: 'input', level: 'LOW' },
      { id: 'PB2', pinNumber: 6, label: 'B2', role: 'digital', mode: 'input', level: 'LOW' },
      { id: 'PC3', pinNumber: 7, label: 'C3', role: 'digital', mode: 'input', level: 'LOW' },
      { id: 'GND', pinNumber: 8, label: 'GND', role: 'ground', mode: 'fixed', level: 'LOW' },
      { id: '3V3', pinNumber: 9, label: '3V3', role: 'power', mode: 'fixed', level: 'HIGH' },
      { id: 'SWC', pinNumber: 10, label: 'SWCLK', role: 'debug', mode: 'fixed', level: 'LOW' },
      { id: 'SIO', pinNumber: 12, label: 'SWDIO', role: 'debug', mode: 'fixed', level: 'LOW' },
      { id: 'TX', pinNumber: 13, label: 'TX (PB6)', role: 'uart', mode: 'output', level: 'HIGH' },
      { id: 'RX', pinNumber: 14, label: 'RX (PB7)', role: 'uart', mode: 'input', level: 'HIGH' },
      { id: 'C1', pinNumber: 15, label: 'C1 (SDA)', role: 'digital', mode: 'input', level: 'HIGH' },
      { id: 'C0', pinNumber: 16, label: 'C0 (SCL)', role: 'digital', mode: 'input', level: 'HIGH' },
      { id: '1W', pinNumber: 17, label: '1-Wire (iButton)', role: 'digital', mode: 'input', level: 'HIGH' },
    ];
    return Object.fromEntries(defs.map((pin) => [pin.id, { ...pin, toggleCount: 0 }]));
  }

  // Flipper One provisional auxiliary module pins
  const auxDefs: Array<Omit<GpioPinState, 'toggleCount'>> = [
    { id: 'AUX_3V3', pinNumber: 1, label: 'AUX 3.3V (Provisional)', role: 'power', mode: 'fixed', level: 'HIGH' },
    { id: 'AUX_IO0', pinNumber: 2, label: 'AUX IO0 (Provisional)', role: 'digital', mode: 'input', level: 'LOW' },
    { id: 'AUX_IO1', pinNumber: 3, label: 'AUX IO1 (Provisional)', role: 'digital', mode: 'input', level: 'LOW' },
    { id: 'AUX_GND', pinNumber: 4, label: 'AUX GND', role: 'ground', mode: 'fixed', level: 'LOW' },
  ];
  return Object.fromEntries(auxDefs.map((pin) => [pin.id, { ...pin, toggleCount: 0 }]));
}

export class VirtualGPIO extends BaseVirtualPeripheral<GpioPeripheralState> {
  private readonly headerLabel: string;
  private pins: Record<string, GpioPinState>;
  private transitionCount = 0;

  constructor(deviceId: DeviceId, onChange?: PeripheralChangeNotifier) {
    super(`gpio-${deviceId}`, 'gpio', deviceId, onChange);
    this.headerLabel =
      deviceId === 'flipper-zero'
        ? '18-Pin 3.3V/5V-Tolerant Header (Reference)'
        : 'Auxiliary Expansion Pins (Provisional)';
    this.pins = buildInitialPins(deviceId);
  }

  private getPinOrThrow(pinId: string): GpioPinState {
    const pin = this.pins[pinId];
    if (!pin) {
      throw new SimulationError(
        'INVALID_GPIO_OPERATION',
        `Unknown GPIO pin "${pinId}" on ${this.deviceId}.`,
        { deviceId: this.deviceId, pinId, availablePins: Object.keys(this.pins) },
      );
    }
    return pin;
  }

  public getState(): GpioPeripheralState {
    const clonedPins: Record<string, GpioPinState> = {};
    for (const [id, pin] of Object.entries(this.pins)) {
      clonedPins[id] = { ...pin };
    }
    return {
      headerLabel: this.headerLabel,
      pins: clonedPins,
      transitionCount: this.transitionCount,
    };
  }

  public listPins(): GpioPinState[] {
    return Object.values(this.pins)
      .map((pin) => ({ ...pin }))
      .sort((a, b) => a.pinNumber - b.pinNumber);
  }

  public setPinMode(pinId: string, mode: 'input' | 'output'): GpioPinState {
    const pin = this.getPinOrThrow(pinId);
    if (pin.role === 'power' || pin.role === 'ground' || pin.role === 'debug') {
      throw new SimulationError(
        'INVALID_GPIO_OPERATION',
        `Cannot reconfigure ${pin.role} pin "${pinId}" to "${mode}" mode.`,
        { pinId, role: pin.role, requestedMode: mode },
      );
    }
    const updated: GpioPinState = {
      ...pin,
      mode,
    };
    this.pins[pinId] = updated;
    this.notifyChange(`GPIO ${pinId} mode -> ${mode}`);
    return { ...updated };
  }

  public writePin(pinId: string, level: GpioLogicLevel): GpioPinState {
    const pin = this.getPinOrThrow(pinId);
    if (pin.role === 'power' || pin.role === 'ground' || pin.role === 'debug') {
      throw new SimulationError(
        'INVALID_GPIO_OPERATION',
        `Cannot write digital logic level to fixed ${pin.role} pin "${pinId}".`,
        { pinId, role: pin.role },
      );
    }
    if (pin.mode !== 'output') {
      throw new SimulationError(
        'INVALID_GPIO_OPERATION',
        `Cannot write "${level}" to GPIO pin "${pinId}" because its mode is "${pin.mode}". Configure it as "output" first.`,
        { pinId, currentMode: pin.mode },
      );
    }

    const changed = pin.level !== level;
    const updated: GpioPinState = {
      ...pin,
      level,
      toggleCount: changed ? pin.toggleCount + 1 : pin.toggleCount,
    };
    this.pins[pinId] = updated;
    if (changed) {
      this.transitionCount += 1;
    }
    this.notifyChange(`GPIO ${pinId} = ${level}`);
    return { ...updated };
  }

  /**
   * Simulates an external hardware circuit (e.g., push-button or pull-up) driving a GPIO pin configured as "input".
   * Rejects fixed power/ground/debug pins and pins currently configured as software "output" to model bus contention guards.
   */
  public sampleExternalInput(pinId: string, level: GpioLogicLevel): GpioPinState {
    const pin = this.getPinOrThrow(pinId);
    if (pin.role === 'power' || pin.role === 'ground' || pin.role === 'debug') {
      throw new SimulationError(
        'INVALID_GPIO_OPERATION',
        `Cannot apply external digital input to fixed ${pin.role} pin "${pinId}".`,
        { pinId, role: pin.role },
      );
    }
    if (pin.mode !== 'input') {
      throw new SimulationError(
        'INVALID_GPIO_OPERATION',
        `Pin "${pinId}" is configured as "${pin.mode}". Switch it to "input" mode before applying external signals to avoid contention.`,
        { pinId, currentMode: pin.mode },
      );
    }

    const changed = pin.level !== level;
    const updated: GpioPinState = {
      ...pin,
      level,
      toggleCount: changed ? pin.toggleCount + 1 : pin.toggleCount,
    };
    this.pins[pinId] = updated;
    if (changed) {
      this.transitionCount += 1;
    }
    this.notifyChange(`External input on ${pinId} = ${level}`);
    return { ...updated };
  }

  public readPin(pinId: string): GpioPinState {
    const pin = this.getPinOrThrow(pinId);
    return { ...pin };
  }

  public reset(): void {
    this.pins = buildInitialPins(this.deviceId);
    this.transitionCount = 0;
    this.notifyChange('GPIO header reset');
  }
}
