import { SimulationError, SimulationLifecycleState } from '@/core/simulation/types';

const ALLOWED_LIFECYCLE_TRANSITIONS: Record<
  SimulationLifecycleState,
  SimulationLifecycleState[]
> = {
  created: ['initialized', 'error', 'disposed'],
  initialized: ['running', 'stopped', 'initialized', 'error', 'disposed'],
  running: ['paused', 'stopped', 'initialized', 'error', 'disposed'],
  paused: ['running', 'stopped', 'initialized', 'error', 'disposed'],
  stopped: ['running', 'initialized', 'error', 'disposed'],
  error: ['initialized', 'stopped', 'disposed'],
  disposed: [],
};

export class SimulationLifecycle {
  private state: SimulationLifecycleState = 'created';

  public getState(): SimulationLifecycleState {
    return this.state;
  }

  public canTransitionTo(next: SimulationLifecycleState): boolean {
    return ALLOWED_LIFECYCLE_TRANSITIONS[this.state].includes(next);
  }

  public transitionTo(next: SimulationLifecycleState): SimulationLifecycleState {
    if (!this.canTransitionTo(next)) {
      throw new SimulationError(
        'INVALID_TRANSITION',
        `Invalid simulation lifecycle transition from "${this.state}" to "${next}".`,
        { currentState: this.state, requestedState: next },
      );
    }
    this.state = next;
    return this.state;
  }
}
