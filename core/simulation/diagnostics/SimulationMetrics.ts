import type { SimulationMetricsSnapshot } from '@/core/simulation/types';

export class SimulationMetrics {
  private eventsPublished = 0;
  private eventsDelivered = 0;
  private scheduledTicksExecuted = 0;
  private moduleInitCount = 0;
  private moduleStartCount = 0;
  private errorsRecorded = 0;
  private warningsRecorded = 0;
  private lastTaskDurationMs = 0;
  private totalTaskExecutionMs = 0;
  private activeListeners = 0;
  private activeListenersPeak = 0;
  private sessionsCreated = 0;
  private sessionsDisposed = 0;

  public incrementEventsPublished(): void {
    this.eventsPublished += 1;
  }

  public incrementEventsDelivered(count = 1): void {
    this.eventsDelivered += count;
  }

  public recordTaskExecution(durationMs: number): void {
    const safeDuration = Math.max(0, durationMs);
    this.scheduledTicksExecuted += 1;
    this.lastTaskDurationMs = Number(safeDuration.toFixed(3));
    this.totalTaskExecutionMs = Number((this.totalTaskExecutionMs + safeDuration).toFixed(3));
  }

  public incrementModuleInit(): void {
    this.moduleInitCount += 1;
  }

  public incrementModuleStart(): void {
    this.moduleStartCount += 1;
  }

  public incrementErrors(): void {
    this.errorsRecorded += 1;
  }

  public incrementWarnings(): void {
    this.warningsRecorded += 1;
  }

  public setActiveListeners(count: number): void {
    this.activeListeners = Math.max(0, count);
    if (this.activeListeners > this.activeListenersPeak) {
      this.activeListenersPeak = this.activeListeners;
    }
  }

  public incrementSessionsCreated(): void {
    this.sessionsCreated += 1;
  }

  public incrementSessionsDisposed(): void {
    this.sessionsDisposed += 1;
  }

  public getSnapshot(): SimulationMetricsSnapshot {
    const averageTaskDurationMs =
      this.scheduledTicksExecuted > 0
        ? Number((this.totalTaskExecutionMs / this.scheduledTicksExecuted).toFixed(3))
        : 0;

    return {
      eventsPublished: this.eventsPublished,
      eventsDelivered: this.eventsDelivered,
      scheduledTicksExecuted: this.scheduledTicksExecuted,
      moduleInitCount: this.moduleInitCount,
      moduleStartCount: this.moduleStartCount,
      errorsRecorded: this.errorsRecorded,
      warningsRecorded: this.warningsRecorded,
      lastTaskDurationMs: this.lastTaskDurationMs,
      totalTaskExecutionMs: this.totalTaskExecutionMs,
      averageTaskDurationMs,
      activeListeners: this.activeListeners,
      activeListenersPeak: this.activeListenersPeak,
      sessionsCreated: this.sessionsCreated,
      sessionsDisposed: this.sessionsDisposed,
    };
  }

  public reset(): void {
    this.eventsPublished = 0;
    this.eventsDelivered = 0;
    this.scheduledTicksExecuted = 0;
    this.moduleInitCount = 0;
    this.moduleStartCount = 0;
    this.errorsRecorded = 0;
    this.warningsRecorded = 0;
    this.lastTaskDurationMs = 0;
    this.totalTaskExecutionMs = 0;
    this.activeListenersPeak = this.activeListeners;
    this.sessionsCreated = 0;
    this.sessionsDisposed = 0;
  }
}
