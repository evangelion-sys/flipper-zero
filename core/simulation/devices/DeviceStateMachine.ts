import { DeviceRuntimePowerState, SimulationError } from '@/core/simulation/types';

const ALLOWED_POWER_TRANSITIONS: Record<DeviceRuntimePowerState, DeviceRuntimePowerState[]> = {
  off: ['booting', 'on', 'error'],
  booting: ['on', 'off', 'error'],
  on: ['shutting-down', 'off', 'restarting', 'error'],
  'shutting-down': ['off', 'error'],
  restarting: ['on', 'off', 'error'],
  error: ['off', 'booting', 'on'],
};

export class DeviceStateMachine {
  private state: DeviceRuntimePowerState;

  constructor(initialState: DeviceRuntimePowerState = 'on') {
    this.state = initialState;
  }

  public getState(): DeviceRuntimePowerState {
    return this.state;
  }

  public canTransitionTo(next: DeviceRuntimePowerState): boolean {
    if (next === this.state) return true;
    return ALLOWED_POWER_TRANSITIONS[this.state].includes(next);
  }

  public transition(next: DeviceRuntimePowerState): DeviceRuntimePowerState {
    if (!this.canTransitionTo(next)) {
      throw new SimulationError(
        'INVALID_TRANSITION',
        `Invalid device power transition from "${this.state}" to "${next}".`,
        { from: this.state, to: next },
      );
    }
    this.state = next;
    return this.state;
  }
}
