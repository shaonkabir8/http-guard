import { describe, expect, it } from "vitest";
import { MemoryStore } from "../../src/modules/rate-limit/memory-store.js";
import { manualClock } from "../helpers/mock.js";

describe("MemoryStore", () => {
  it("counts hits within a window", () => {
    const clock = manualClock(0);
    const store = new MemoryStore(100, clock.now);
    expect(store.increment("a", 1000, 5).count).toBe(1);
    expect(store.increment("a", 1000, 5).count).toBe(2);
  });

  it("does not extend the window on subsequent hits (fixed window)", () => {
    const clock = manualClock(0);
    const store = new MemoryStore(100, clock.now);
    const first = store.increment("a", 1000, 5);
    clock.advance(500);
    const second = store.increment("a", 1000, 5);
    expect(second.resetAt).toBe(first.resetAt);
    expect(second.resetAt).toBe(1000);
  });

  it("starts a fresh window after expiry", () => {
    const clock = manualClock(0);
    const store = new MemoryStore(100, clock.now);
    store.increment("a", 1000, 5);
    store.increment("a", 1000, 5);
    clock.set(1000);
    const hit = store.increment("a", 1000, 5);
    expect(hit.count).toBe(1);
    expect(hit.resetAt).toBe(2000);
  });

  it("caps the counter at limit + 1 so it cannot grow without bound", () => {
    const clock = manualClock(0);
    const store = new MemoryStore(100, clock.now);
    let last = store.increment("a", 1000, 3);
    for (let i = 0; i < 50; i += 1) last = store.increment("a", 1000, 3);
    expect(last.count).toBe(4);
  });

  it("enforces the key capacity by evicting the oldest-inserted key", () => {
    const clock = manualClock(0);
    const store = new MemoryStore(3, clock.now);
    store.increment("k1", 10_000, 5);
    store.increment("k2", 10_000, 5);
    store.increment("k3", 10_000, 5);
    store.increment("k4", 10_000, 5);
    expect(store.size).toBe(3);
    // k1 was evicted, so its next hit starts from 1 again.
    expect(store.increment("k1", 10_000, 5).count).toBe(1);
  });

  it("purges expired keys before evicting active ones when at capacity", () => {
    const clock = manualClock(0);
    const store = new MemoryStore(2, clock.now);
    store.increment("old", 100, 5);
    store.increment("active", 10_000, 5);
    clock.set(2000);
    store.increment("new", 10_000, 5);
    expect(store.size).toBe(2);
    expect(store.increment("active", 10_000, 5).count).toBe(2);
  });

  it("sweep removes only expired entries", () => {
    const clock = manualClock(0);
    const store = new MemoryStore(100, clock.now);
    store.increment("short", 100, 5);
    store.increment("long", 10_000, 5);
    store.sweep(500);
    expect(store.size).toBe(1);
  });

  it("never exceeds maxKeys across a flood of unique keys", () => {
    const clock = manualClock(0);
    const store = new MemoryStore(50, clock.now);
    for (let i = 0; i < 5000; i += 1) store.increment(`ip-${i}`, 60_000, 5);
    expect(store.size).toBe(50);
  });
});
