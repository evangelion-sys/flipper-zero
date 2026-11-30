import {
  ButtonsPeripheralState,
  DeviceId,
  SimulationError,
  VirtualButtonId,
} from '@/core/simulation/types';
import { BaseVirtualPeripheral, PeripheralChangeNotifier } from '@/core/simulation/peripherals/VirtualPeripheral';

const ZERO_BUTTONS: VirtualButtonId[] = ['up', 'down', 'left', 'right', 'ok', 'back'];
const ONE_BUTTONS: VirtualButtonId[] = ['up', 'down', 'left', 'right', 'ok', 'back', 'launcher'];

export class VirtualButtons extends BaseVirtualPeripheral<ButtonsPeripheralState> {
  private readonly supportedButtons: VirtualButtonId[];
  private pressedSet = new Set<VirtualButtonId>();
  private pressCounts: Record<string, number> = {};
  private lastButton: VirtualButtonId | null = null;
  private totalPresses = 0;

  constructor(deviceId: DeviceId, onChange?: PeripheralChangeNotifier) {
    super(`buttons-${deviceId}`, 'buttons', deviceId, onChange);
    this.supportedButtons = deviceId === 'flipper-zero' ? [...ZERO_BUTTONS] : [...ONE_BUTTONS];
    this.initializeCounts();
  }

  private initializeCounts(): void {
    this.pressedSet.clear();
    this.pressCounts = {};
    for (const button of this.supportedButtons) {
      this.pressCounts[button] = 0;
    }
    this.lastButton = null;
    this.totalPresses = 0;
  }

  private assertSupported(button: VirtualButtonId): void {
    if (!this.supportedButtons.includes(button)) {
      throw new SimulationError(
        'INVALID_PERIPHERAL_INPUT',
        `Button "${button}" is not supported on ${this.deviceId}.`,
        { deviceId: this.deviceId, button, supportedButtons: this.supportedButtons },
      );
    }
  }

  public getState(): ButtonsPeripheralState {
    return {
      supportedButtons: [...this.supportedButtons],
      pressedButtons: Array.from(this.pressedSet),
      pressCounts: { ...this.pressCounts },
      lastButton: this.lastButton,
      totalPresses: this.totalPresses,
    };
  }

  public press(button: VirtualButtonId): void {
    this.assertSupported(button);
    this.pressedSet.add(button);
    this.pressCounts[button] = (this.pressCounts[button] ?? 0) + 1;
    this.lastButton = button;
    this.totalPresses += 1;
    this.notifyChange(`Button pressed: ${button}`);
  }

  public release(button: VirtualButtonId): void {
    this.assertSupported(button);
    if (this.pressedSet.delete(button)) {
      this.notifyChange(`Button released: ${button}`);
    }
  }

  public tap(button: VirtualButtonId): void {
    this.press(button);
    this.release(button);
  }

  public reset(): void {
    this.initializeCounts();
    this.notifyChange('Buttons reset');
  }
}
