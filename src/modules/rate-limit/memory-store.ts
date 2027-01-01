export type Clock = () => number;

export interface HitResult {
  /** Requests counted in the current window, capped at limit + 1. */
  readonly count: number;
  /** Monotonic timestamp (ms) at which the window ends. */
  readonly resetAt: number;
}

interface Entry {
  count: number;
  resetAt: number;
}

const SWEEP_INTERVAL_MS = 1_000;

/**
 * Process-local fixed-window counter store. It is bounded by `maxKeys`, uses no timers
 * (cleanup is lazy and synchronous), and is therefore safe under concurrent request handling
 * because Node executes each increment atomically on the event loop.
 * It is NOT shared across processes or instances.
 */
export class MemoryStore {
  readonly #entries = new Map<string, Entry>();
  readonly #maxKeys: number;
  readonly #clock: Clock;
  #lastSweep: number;

  constructor(maxKeys: number, clock: Clock) {
    this.#maxKeys = maxKeys;
    this.#clock = clock;
    this.#lastSweep = clock();
  }

  get size(): number {
    return this.#entries.size;
  }

  increment(key: string, windowMs: number, limit: number): HitResult {
    const now = this.#clock();
    let entry = this.#entries.get(key);

    if (entry !== undefined && entry.resetAt <= now) {
      this.#entries.delete(key);
      entry = undefined;
    }

    if (entry === undefined) {
      if (this.#entries.size >= this.#maxKeys) this.#makeRoom(now);
      entry = { count: 0, resetAt: now + windowMs };
      this.#entries.set(key, entry);
    }

    // Stop incrementing once over the limit so the counter stays bounded.
    if (entry.count <= limit) entry.count += 1;
    return { count: entry.count, resetAt: entry.resetAt };
  }

  /** Removes every entry whose window has ended. */
  sweep(now: number): void {
    for (const [key, entry] of this.#entries) {
      if (entry.resetAt <= now) this.#entries.delete(key);
    }
    this.#lastSweep = now;
  }

  #makeRoom(now: number): void {
    if (now - this.#lastSweep >= SWEEP_INTERVAL_MS) this.sweep(now);
    if (this.#entries.size >= this.#maxKeys) {
      const oldest = this.#entries.keys().next();
      if (!oldest.done) this.#entries.delete(oldest.value);
    }
  }
}
