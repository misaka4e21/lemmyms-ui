import { describe, expect, it } from "vitest";

import {
  RouteHistoryCache,
  routeHistoryKey,
  type RouteHistorySnapshot,
} from "./routeHistory";

function snapshot(
  key: string,
  fullPath: string,
  accountId?: number,
): RouteHistorySnapshot {
  return {
    key,
    fullPath,
    accountId,
    params: {},
    query: {},
    data: { fullPath },
    scrollY: 240,
    savedAt: Date.now(),
  };
}

describe("route history cache", () => {
  it("keys snapshots by history position, path, and account", () => {
    expect(routeHistoryKey(4, "/?sort=new", 7)).toBe("4|/?sort=new|7");
    expect(routeHistoryKey(undefined, "/", undefined)).toBe("path|/|guest");
  });

  it("bounds stored entries and evicts the oldest entry", () => {
    const cache = new RouteHistoryCache(2);
    const first = snapshot(routeHistoryKey(1, "/"), "/");
    const second = snapshot(routeHistoryKey(2, "/?sort=old"), "/?sort=old");
    const third = snapshot(routeHistoryKey(3, "/?sort=new"), "/?sort=new");

    cache.set(first);
    cache.set(second);
    cache.set(third);

    expect(cache.size).toBe(2);
    expect(cache.get(first.key)).toBeUndefined();
    expect(cache.get(second.key)).toEqual(second);
    expect(cache.get(third.key)).toEqual(third);
  });

  it("clears entries and keeps account-specific keys separate", () => {
    const cache = new RouteHistoryCache(4);
    const alice = snapshot(routeHistoryKey(5, "/", 1), "/", 1);
    const bob = snapshot(routeHistoryKey(5, "/", 2), "/", 2);
    cache.set(alice);
    cache.set(bob);

    expect(cache.get(routeHistoryKey(5, "/", 1))).toEqual(alice);
    expect(cache.get(routeHistoryKey(5, "/", 2))).toEqual(bob);

    cache.clear();
    expect(cache.size).toBe(0);
  });
});
