import type {
  SimulationContext,
  SimulationModule,
  SimulationModuleDescriptor,
} from '@/core/simulation/types';

export abstract class BaseSimulationModule<TState extends Record<string, unknown>>
  implements SimulationModule<TState>
{
  public abstract readonly descriptor: SimulationModuleDescriptor;
  protected context: SimulationContext | null = null;
  protected running = false;
  protected paused = false;

  public initialize(context: SimulationContext): void {
    this.context = context;
    this.running = false;
    this.paused = false;
    this.onInitialize(context);
  }

  public start(): void {
    if (!this.context) return;
    this.running = true;
    this.paused = false;
    this.onStart(this.context);
  }

  public pause(): void {
    if (!this.context) return;
    this.paused = true;
    this.onPause(this.context);
  }

  public resume(): void {
    if (!this.context) return;
    this.paused = false;
    this.onResume(this.context);
  }

  public stop(): void {
    if (!this.context) return;
    this.running = false;
    this.paused = false;
    this.onStop(this.context);
  }

  public reset(): void {
    if (!this.context) return;
    this.running = false;
    this.paused = false;
    this.onReset(this.context);
  }

  public dispose(): void {
    if (this.context) {
      this.onDispose(this.context);
    }
    this.running = false;
    this.paused = false;
    this.context = null;
  }

  public abstract getState(): TState;

  public triggerAction?(action: string, payload?: Record<string, unknown>): void | Promise<void>;

  protected onInitialize(_context: SimulationContext): void {}
  protected onStart(_context: SimulationContext): void {}
  protected onPause(_context: SimulationContext): void {}
  protected onResume(_context: SimulationContext): void {}
  protected onStop(_context: SimulationContext): void {}
  protected onReset(_context: SimulationContext): void {}
  protected onDispose(_context: SimulationContext): void {}
}
