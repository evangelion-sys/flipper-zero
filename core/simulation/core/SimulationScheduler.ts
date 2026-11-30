import { SimulationError, SimulationSpeed } from '@/core/simulation/types';

interface ScheduledTask {
  id: string;
  kind: 'interval' | 'timeout';
  baseDelayMs: number;
  nextRunAtMs: number;
  callback: () => void | Promise<void>;
  handle: ReturnType<typeof setTimeout> | null;
}

interface SchedulerHooks {
  onTaskExecuted?: (taskId: string, durationMs: number) => void;
  onTaskError?: (taskId: string, error: unknown) => void;
}

export class SimulationScheduler {
  private readonly tasks = new Map<string, ScheduledTask>();
  private virtualTimeMs = 0;
  private tickCount = 0;
  private speed: SimulationSpeed = 1;
  private paused = false;
  private disposed = false;
  private readonly hooks: SchedulerHooks;

  constructor(initialSpeed: SimulationSpeed = 1, hooks: SchedulerHooks = {}) {
    this.speed = initialSpeed;
    this.hooks = hooks;
  }

  public getVirtualTimeMs(): number {
    return this.virtualTimeMs;
  }

  public getTickCount(): number {
    return this.tickCount;
  }

  public getSpeed(): SimulationSpeed {
    return this.speed;
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public getActiveTaskIds(): string[] {
    return Array.from(this.tasks.keys());
  }

  public setSpeed(speed: SimulationSpeed): void {
    this.assertNotDisposed();
    this.speed = speed;
    if (!this.paused) {
      for (const task of this.tasks.values()) {
        this.clearHandle(task);
        this.armTaskTimer(task);
      }
    }
  }

  public scheduleInterval(
    taskId: string,
    intervalMs: number,
    callback: () => void | Promise<void>,
  ): void {
    this.assertNotDisposed();
    const safeInterval = Math.max(25, Math.floor(intervalMs));
    this.cancelTask(taskId);

    const task: ScheduledTask = {
      id: taskId,
      kind: 'interval',
      baseDelayMs: safeInterval,
      nextRunAtMs: this.virtualTimeMs + safeInterval,
      callback,
      handle: null,
    };

    this.tasks.set(taskId, task);
    if (!this.paused) {
      this.armTaskTimer(task);
    }
  }

  public scheduleTimeout(
    taskId: string,
    delayMs: number,
    callback: () => void | Promise<void>,
  ): void {
    this.assertNotDisposed();
    const safeDelay = Math.max(10, Math.floor(delayMs));
    this.cancelTask(taskId);

    const task: ScheduledTask = {
      id: taskId,
      kind: 'timeout',
      baseDelayMs: safeDelay,
      nextRunAtMs: this.virtualTimeMs + safeDelay,
      callback,
      handle: null,
    };

    this.tasks.set(taskId, task);
    if (!this.paused) {
      this.armTaskTimer(task);
    }
  }

  public cancelTask(taskId: string): void {
    const existing = this.tasks.get(taskId);
    if (!existing) return;
    this.clearHandle(existing);
    this.tasks.delete(taskId);
  }

  public cancelAll(): void {
    for (const task of this.tasks.values()) {
      this.clearHandle(task);
    }
    this.tasks.clear();
  }

  public pause(): void {
    if (this.disposed || this.paused) return;
    this.paused = true;
    for (const task of this.tasks.values()) {
      this.clearHandle(task);
    }
  }

  public resume(): void {
    this.assertNotDisposed();
    if (!this.paused) return;
    this.paused = false;
    for (const task of this.tasks.values()) {
      this.armTaskTimer(task);
    }
  }

  /**
   * Advances virtual time deterministically and executes due tasks in chronological order.
   * Safe for unit testing, pause-mode stepping, and deterministic experiment replay.
   */
  public step(deltaMs: number): number {
    this.assertNotDisposed();
    const safeDelta = Math.max(0, Math.floor(deltaMs));
    const targetTimeMs = this.virtualTimeMs + safeDelta;
    let executed = 0;

    while (true) {
      let earliestTask: ScheduledTask | null = null;
      for (const task of this.tasks.values()) {
        if (task.nextRunAtMs <= targetTimeMs) {
          if (!earliestTask || task.nextRunAtMs < earliestTask.nextRunAtMs) {
            earliestTask = task;
          }
        }
      }

      if (!earliestTask) {
        break;
      }

      this.virtualTimeMs = earliestTask.nextRunAtMs;
      const task = earliestTask;

      if (task.kind === 'timeout') {
        this.clearHandle(task);
        this.tasks.delete(task.id);
      } else {
        task.nextRunAtMs += task.baseDelayMs;
      }

      this.executeTaskCallback(task);
      executed += 1;

      if (this.disposed) {
        break;
      }
    }

    this.virtualTimeMs = targetTimeMs;
    return executed;
  }

  public reset(): void {
    this.cancelAll();
    this.virtualTimeMs = 0;
    this.tickCount = 0;
    this.paused = false;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.cancelAll();
    this.disposed = true;
  }

  private armTaskTimer(task: ScheduledTask): void {
    if (this.disposed || this.paused) return;
    const realDelayMs = Math.max(10, Math.round(task.baseDelayMs / this.speed));
    task.handle = setTimeout(() => {
      task.handle = null;
      if (this.disposed || this.paused) return;
      if (!this.tasks.has(task.id)) return;

      this.virtualTimeMs += task.baseDelayMs;
      if (task.kind === 'timeout') {
        this.tasks.delete(task.id);
      } else {
        task.nextRunAtMs = this.virtualTimeMs + task.baseDelayMs;
      }

      this.executeTaskCallback(task);

      if (!this.disposed && !this.paused && task.kind === 'interval' && this.tasks.has(task.id)) {
        this.armTaskTimer(task);
      }
    }, realDelayMs);
  }

  private executeTaskCallback(task: ScheduledTask): void {
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.tickCount += 1;
    try {
      const result = task.callback();
      if (result && typeof (result as Promise<void>).catch === 'function') {
        (result as Promise<void>).catch((error) => {
          this.hooks.onTaskError?.(task.id, error);
        });
      }
    } catch (error) {
      this.hooks.onTaskError?.(task.id, error);
    } finally {
      const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
      this.hooks.onTaskExecuted?.(task.id, Math.max(0, end - start));
    }
  }

  private clearHandle(task: ScheduledTask): void {
    if (task.handle !== null) {
      clearTimeout(task.handle);
      task.handle = null;
    }
  }

  private assertNotDisposed(): void {
    if (this.disposed) {
      throw new SimulationError(
        'SCHEDULER_ERROR',
        'Cannot operate on a disposed SimulationScheduler.',
      );
    }
  }
}
