import type { BatteryPeripheralState, DeviceId } from '@/core/simulation/types';
import { BaseVirtualPeripheral, PeripheralChangeNotifier } from '@/core/simulation/peripherals/VirtualPeripheral';

export class VirtualBattery extends BaseVirtualPeripheral<BatteryPeripheralState> {
  private state: BatteryPeripheralState;

  constructor(deviceId: DeviceId, onChange?: PeripheralChangeNotifier) {
    super(`battery-${deviceId}`, 'battery', deviceId, onChange);
    this.state = this.createInitialState();
  }

  private createInitialState(): BatteryPeripheralState {
    const initialCharge = this.deviceId === 'flipper-zero' ? 84 : 91;
    return {
      chargePercent: initialCharge,
      isCharging: false,
      lowBatteryThreshold: 20,
      isLowBattery: initialCharge <= 20,
      drainRatePerTick: 2,
      chargeRatePerTick: 5,
      ticksApplied: 0,
    };
  }

  public getState(): BatteryPeripheralState {
    return { ...this.state };
  }

  public setCharging(isCharging: boolean): void {
    this.state = {
      ...this.state,
      isCharging,
    };
    this.notifyChange(`Battery charging ${isCharging ? 'enabled' : 'disabled'}`);
  }

  public setChargePercent(percent: number): void {
    const clamped = Math.min(100, Math.max(0, Number(percent.toFixed(1))));
    this.state = {
      ...this.state,
      chargePercent: clamped,
      isLowBattery: clamped <= this.state.lowBatteryThreshold,
    };
    this.notifyChange(`Battery level set to ${clamped}%`);
  }

  public setDrainRate(rate: number): void {
    this.state = {
      ...this.state,
      drainRatePerTick: Math.min(25, Math.max(0, rate)),
    };
  }

  public applyTick(speedMultiplier = 1): void {
    const delta = this.state.isCharging
      ? this.state.chargeRatePerTick * speedMultiplier
      : -this.state.drainRatePerTick * speedMultiplier;

    const nextCharge = Math.min(100, Math.max(0, Number((this.state.chargePercent + delta).toFixed(1))));
    const nextLow = nextCharge <= this.state.lowBatteryThreshold;

    this.state = {
      ...this.state,
      chargePercent: nextCharge,
      isLowBattery: nextLow,
      ticksApplied: this.state.ticksApplied + 1,
    };

    this.notifyChange(
      `Battery ${this.state.isCharging ? 'charged' : 'discharged'} to ${nextCharge}%`,
    );
  }

  public reset(): void {
    this.state = this.createInitialState();
    this.notifyChange('Battery reset');
  }
}
