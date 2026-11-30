import {
  SimulationError,
  SimulationEvent,
  SimulationEventPayloadMap,
  SimulationEventPayloadSchemas,
  SimulationEventType,
} from '@/core/simulation/types';

export type SimulationEventHandler<K extends SimulationEventType = SimulationEventType> = (
  event: SimulationEvent<K>,
) => void;

export type WildcardEventHandler = (event: SimulationEvent) => void;

interface EventBusHooks {
  onPublish?: (event: SimulationEvent, deliveredCount: number) => void;
  onListenerError?: (event: SimulationEvent, error: unknown) => void;
  onListenerCountChange?: (activeCount: number) => void;
  onMaxListenersExceeded?: (activeCount: number, maxListeners: number) => void;
}

export class SimulationEventBus {
  private readonly typedListeners = new Map<SimulationEventType, Set<SimulationEventHandler>>();
  private readonly wildcardListeners = new Set<WildcardEventHandler>();
  private sequence = 0;
  private maxListeners: number;
  private readonly hooks: EventBusHooks;

  constructor(maxListeners = 100, hooks: EventBusHooks = {}) {
    this.maxListeners = Math.max(10, maxListeners);
    this.hooks = hooks;
  }

  public subscribe<K extends SimulationEventType>(
    type: K,
    handler: SimulationEventHandler<K>,
  ): () => void;
  public subscribe(type: '*', handler: WildcardEventHandler): () => void;
  public subscribe(
    type: SimulationEventType | '*',
    handler: SimulationEventHandler<never> | WildcardEventHandler,
  ): () => void {
    if (type === '*') {
      const fn = handler as WildcardEventHandler;
      const alreadyRegistered = this.wildcardListeners.has(fn);
      this.wildcardListeners.add(fn);
      if (!alreadyRegistered) {
        this.notifyListenerCount();
      }
      let unsubscribed = false;
      return () => {
        if (unsubscribed) return;
        unsubscribed = true;
        if (this.wildcardListeners.delete(fn)) {
          this.notifyListenerCount();
        }
      };
    }

    let bucket = this.typedListeners.get(type);
    if (!bucket) {
      bucket = new Set();
      this.typedListeners.set(type, bucket);
    }

    const fn = handler as SimulationEventHandler;
    const alreadyRegistered = bucket.has(fn);
    bucket.add(fn);
    if (!alreadyRegistered) {
      this.notifyListenerCount();
    }

    let unsubscribed = false;
    return () => {
      if (unsubscribed) return;
      unsubscribed = true;
      const existingBucket = this.typedListeners.get(type);
      if (existingBucket && existingBucket.delete(fn)) {
        if (existingBucket.size === 0) {
          this.typedListeners.delete(type);
        }
        this.notifyListenerCount();
      }
    };
  }

  public publish<K extends SimulationEventType>(
    type: K,
    payload: SimulationEventPayloadMap[K],
    meta: { source: string; sessionId?: string; timestampMs?: number },
  ): SimulationEvent<K> {
    const schema = SimulationEventPayloadSchemas[type];
    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      throw new SimulationError(
        'EVENT_VALIDATION_ERROR',
        `Invalid payload for simulation event "${type}": ${parsed.error.message}`,
        { type, issues: parsed.error.issues },
      );
    }

    this.sequence += 1;
    const event: SimulationEvent<K> = {
      id: `sim-evt-${this.sequence}`,
      sequence: this.sequence,
      type,
      timestampMs: meta.timestampMs ?? Date.now(),
      source: meta.source,
      sessionId: meta.sessionId,
      payload: parsed.data as SimulationEventPayloadMap[K],
    };

    const typedBucket = this.typedListeners.get(type);
    const typedSnapshot = typedBucket ? Array.from(typedBucket) : [];
    const wildcardSnapshot = Array.from(this.wildcardListeners);

    let deliveredCount = 0;

    for (const listener of typedSnapshot) {
      deliveredCount += 1;
      try {
        listener(event);
      } catch (error) {
        this.hooks.onListenerError?.(event, error);
      }
    }

    for (const listener of wildcardSnapshot) {
      deliveredCount += 1;
      try {
        listener(event);
      } catch (error) {
        this.hooks.onListenerError?.(event, error);
      }
    }

    this.hooks.onPublish?.(event, deliveredCount);
    return event;
  }

  public getListenerCount(type?: SimulationEventType): number {
    if (type) {
      return this.typedListeners.get(type)?.size ?? 0;
    }
    let total = this.wildcardListeners.size;
    for (const bucket of this.typedListeners.values()) {
      total += bucket.size;
    }
    return total;
  }

  public getMaxListeners(): number {
    return this.maxListeners;
  }

  public setMaxListeners(max: number): void {
    this.maxListeners = Math.max(10, max);
  }

  public clear(): void {
    this.typedListeners.clear();
    this.wildcardListeners.clear();
    this.notifyListenerCount();
  }

  private notifyListenerCount(): void {
    const count = this.getListenerCount();
    this.hooks.onListenerCountChange?.(count);
    if (count > this.maxListeners) {
      this.hooks.onMaxListenersExceeded?.(count, this.maxListeners);
    }
  }
}
