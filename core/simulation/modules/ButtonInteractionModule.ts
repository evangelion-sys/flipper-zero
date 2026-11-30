import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import type {
  SimulationContext,
  SimulationModuleDescriptor,
  VirtualButtonId,
} from '@/core/simulation/types';

export interface ButtonInteractionState extends Record<string, unknown> {
  sequenceIndex: number;
  lastButton: VirtualButtonId | null;
  recentHistory: VirtualButtonId[];
  cyclesCompleted: number;
}

const DEFAULT_SEQUENCE: VirtualButtonId[] = ['down', 'down', 'ok', 'right', 'back', 'up'];

export class ButtonInteractionModule extends BaseSimulationModule<ButtonInteractionState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'button-interaction',
    name: 'Button & Display Input Validator',
    version: '1.0.0',
    description:
      'Validates deterministic tactile button press/release routing and live virtual display feedback across Flipper Zero and Flipper One.',
    supportedDevices: ['flipper-zero', 'flipper-one'],
    requiredCapabilities: [],
    requiredPeripherals: ['buttons', 'display'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private sequenceIndex = 0;
  private lastButton: VirtualButtonId | null = null;
  private recentHistory: VirtualButtonId[] = [];
  private cyclesCompleted = 0;

  protected onInitialize(context: SimulationContext): void {
    this.sequenceIndex = 0;
    this.lastButton = null;
    this.recentHistory = [];
    this.cyclesCompleted = 0;

    context.peripherals.display.writeScreen('Input Validator Ready', [
      `Target: ${context.deviceProfile.name}`,
      'Buttons: waiting for input',
      'Press OK / Arrows or Run Auto-Tap',
    ]);
  }

  protected onStart(context: SimulationContext): void {
    context.scheduleInterval('button-demo-sequence', 650, () => {
      const nextButton = DEFAULT_SEQUENCE[this.sequenceIndex % DEFAULT_SEQUENCE.length];
      this.sequenceIndex += 1;
      if (this.sequenceIndex % DEFAULT_SEQUENCE.length === 0) {
        this.cyclesCompleted += 1;
        context.emit('experiment:completed', {
          sessionId: context.sessionId,
          deviceId: context.deviceId,
          moduleId: this.descriptor.id,
          summary: `Completed button input validation cycle #${this.cyclesCompleted}`,
          synthetic: true,
        });
      }
      this.applyTap(context, nextButton);
    });
  }

  protected onStop(context: SimulationContext): void {
    context.cancelTask('button-demo-sequence');
  }

  protected onReset(context: SimulationContext): void {
    context.cancelTask('button-demo-sequence');
    this.onInitialize(context);
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;
    if (action === 'tap-button') {
      const button = (payload?.button as VirtualButtonId | undefined) ?? 'ok';
      this.applyTap(this.context, button);
      return;
    }
    if (action === 'cycle-seed-input') {
      const supported = this.context.peripherals.buttons.getState().supportedButtons;
      const chosen = this.context.prng.pick(supported);
      this.applyTap(this.context, chosen);
    }
  }

  public getState(): ButtonInteractionState {
    return {
      sequenceIndex: this.sequenceIndex,
      lastButton: this.lastButton,
      recentHistory: [...this.recentHistory],
      cyclesCompleted: this.cyclesCompleted,
    };
  }

  private applyTap(context: SimulationContext, button: VirtualButtonId): void {
    context.peripherals.buttons.tap(button);
    this.lastButton = button;
    this.recentHistory = [...this.recentHistory.slice(-5), button];

    const buttonState = context.peripherals.buttons.getState();
    context.peripherals.display.writeScreen('Input Validator Active', [
      `Last Input: ${button.toUpperCase()}`,
      `Total Presses: ${buttonState.totalPresses}`,
      `History: ${this.recentHistory.join(' -> ')}`,
    ]);

    context.log('info', `Simulated button tap: ${button}`, {
      totalPresses: buttonState.totalPresses,
    });
  }
}
