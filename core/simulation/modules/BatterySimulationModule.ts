import { BATTERY_DRAIN_PROFILES } from '@/core/simulation/data/fixtures';
import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import type { SimulationContext, SimulationModuleDescriptor } from '@/core/simulation/types';

export interface BatterySimulationState extends Record<string, unknown> {
  profileId: string;
  chargePercent: number;
  isCharging: boolean;
  isLowBattery: boolean;
  ticksExecuted: number;
  lowBatteryAlertsIssued: number;
}

export class BatterySimulationModule extends BaseSimulationModule<BatterySimulationState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'battery-simulation',
    name: 'Battery & Power Telemetry Module',
    version: '1.0.0',
    description:
      'Models controlled synthetic battery discharge/charging curves, low-battery thresholds, and virtual display power telemetry.',
    supportedDevices: ['flipper-zero', 'flipper-one'],
    requiredCapabilities: [],
    requiredPeripherals: ['battery', 'display'],
    defaultMode: 'scheduled',
    syntheticOnly: true,
  };

  private profileId = BATTERY_DRAIN_PROFILES[0].id;
  private ticksExecuted = 0;
  private lowBatteryAlertsIssued = 0;
  private lowBatteryAlerted = false;

  protected onInitialize(context: SimulationContext): void {
    const profile = BATTERY_DRAIN_PROFILES[0];
    this.profileId = profile.id;
    this.ticksExecuted = 0;
    this.lowBatteryAlertsIssued = 0;
    this.lowBatteryAlerted = false;

    context.peripherals.battery.setDrainRate(profile.drainRatePerTick);
    context.peripherals.battery.setChargePercent(
      context.deviceId === 'flipper-zero' ? 84 : 91,
    );
    context.peripherals.battery.setCharging(false);
    this.renderBatteryDisplay(context);
  }

  protected onStart(context: SimulationContext): void {
    context.scheduleInterval('battery-telemetry-tick', 500, () => {
      this.executeTick(context);
    });
  }

  protected onStop(context: SimulationContext): void {
    context.cancelTask('battery-telemetry-tick');
  }

  protected onReset(context: SimulationContext): void {
    context.cancelTask('battery-telemetry-tick');
    this.onInitialize(context);
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;
    if (action === 'toggle-charging') {
      const current = this.context.peripherals.battery.getState();
      this.context.peripherals.battery.setCharging(!current.isCharging);
      this.renderBatteryDisplay(this.context);
      return;
    }
    if (action === 'set-profile') {
      const nextId = typeof payload?.profileId === 'string' ? payload.profileId : '';
      const profile = BATTERY_DRAIN_PROFILES.find((p) => p.id === nextId);
      if (profile) {
        this.profileId = profile.id;
        this.context.peripherals.battery.setDrainRate(profile.drainRatePerTick);
        this.context.peripherals.battery.setChargePercent(profile.initialChargePercent);
        this.renderBatteryDisplay(this.context);
      }
      return;
    }
    if (action === 'step-tick') {
      this.executeTick(this.context);
    }
  }

  public getState(): BatterySimulationState {
    const battery = this.context?.peripherals.battery.getState();
    return {
      profileId: this.profileId,
      chargePercent: battery?.chargePercent ?? 0,
      isCharging: battery?.isCharging ?? false,
      isLowBattery: battery?.isLowBattery ?? false,
      ticksExecuted: this.ticksExecuted,
      lowBatteryAlertsIssued: this.lowBatteryAlertsIssued,
    };
  }

  private executeTick(context: SimulationContext): void {
    context.peripherals.battery.applyTick(1);
    this.ticksExecuted += 1;

    const state = context.peripherals.battery.getState();
    if (state.isLowBattery && !this.lowBatteryAlerted) {
      this.lowBatteryAlerted = true;
      this.lowBatteryAlertsIssued += 1;
      context.log('warn', `Simulated low battery threshold reached (${state.chargePercent}%)`);
    } else if (!state.isLowBattery) {
      this.lowBatteryAlerted = false;
    }

    if (this.ticksExecuted > 0 && this.ticksExecuted % 10 === 0) {
      context.emit('experiment:completed', {
        sessionId: context.sessionId,
        deviceId: context.deviceId,
        moduleId: this.descriptor.id,
        summary: `Completed ${this.ticksExecuted} synthetic battery telemetry ticks (${state.chargePercent}%)`,
        synthetic: true,
      });
    }

    this.renderBatteryDisplay(context);
  }

  private renderBatteryDisplay(context: SimulationContext): void {
    const battery = context.peripherals.battery.getState();
    context.peripherals.display.writeScreen('Power Telemetry (Sim)', [
      `Charge: ${battery.chargePercent}% (${battery.isCharging ? 'Charging' : 'Discharging'})`,
      `Status: ${battery.isLowBattery ? 'LOW BATTERY WARN' : 'Nominal'}`,
      `Ticks: ${this.ticksExecuted} · Rate: ${battery.drainRatePerTick}%/tick`,
    ]);
  }
}
