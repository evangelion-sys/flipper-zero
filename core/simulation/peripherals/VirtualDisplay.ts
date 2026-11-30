import type { DeviceId, DisplayPeripheralState } from '@/core/simulation/types';
import { BaseVirtualPeripheral, PeripheralChangeNotifier } from '@/core/simulation/peripherals/VirtualPeripheral';

export class VirtualDisplay extends BaseVirtualPeripheral<DisplayPeripheralState> {
  private state: DisplayPeripheralState;

  constructor(deviceId: DeviceId, onChange?: PeripheralChangeNotifier) {
    super(`display-${deviceId}`, 'display', deviceId, onChange);
    this.state = this.createInitialState();
  }

  private createInitialState(): DisplayPeripheralState {
    const isZero = this.deviceId === 'flipper-zero';
    return {
      powered: true,
      brightness: isZero ? 88 : 92,
      width: isZero ? 128 : 800,
      height: isZero ? 64 : 480,
      resolutionLabel: isZero ? '128 × 64 px (Monochrome LCD)' : '800 × 480 px (Provisional)',
      screenTitle: isZero ? 'Flipper Zero Sim Display' : 'Flipper One Sim Display',
      lines: ['[IDLE] Virtual display initialized.', 'Awaiting simulation module output.'],
      refreshCount: 0,
    };
  }

  public getState(): DisplayPeripheralState {
    return {
      ...this.state,
      lines: [...this.state.lines],
    };
  }

  public setPowered(powered: boolean): void {
    this.state = {
      ...this.state,
      powered,
      refreshCount: this.state.refreshCount + 1,
    };
    this.notifyChange(`Display power ${powered ? 'ON' : 'OFF'}`);
  }

  public setBrightness(brightness: number): void {
    const clamped = Math.min(100, Math.max(20, Math.round(brightness)));
    this.state = {
      ...this.state,
      brightness: clamped,
      refreshCount: this.state.refreshCount + 1,
    };
    this.notifyChange(`Display brightness set to ${clamped}%`);
  }

  public writeScreen(title: string, lines: string[]): void {
    this.state = {
      ...this.state,
      screenTitle: title.slice(0, 48),
      lines: lines.slice(0, 8).map((line) => line.slice(0, 80)),
      refreshCount: this.state.refreshCount + 1,
    };
    this.notifyChange(`Display refreshed: ${this.state.screenTitle}`);
  }

  public clear(): void {
    this.state = {
      ...this.state,
      screenTitle: this.deviceId === 'flipper-zero' ? 'Flipper Zero Sim Display' : 'Flipper One Sim Display',
      lines: [],
      refreshCount: this.state.refreshCount + 1,
    };
    this.notifyChange('Display cleared');
  }

  public reset(): void {
    this.state = this.createInitialState();
    this.notifyChange('Display reset');
  }
}
