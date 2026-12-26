export type RouteHistorySnapshot = {
  key: string;
  fullPath: string;
  accountId?: number;
  params: Record<string, string | string[]>;
  query: Record<string, unknown>;
  data: unknown;
  scrollY: number;
  savedAt: number;
};

export function routeHistoryKey(
  position: number | undefined,
  fullPath: string,
  accountId?: number,
) {
  return `${position ?? "path"}|${fullPath}|${accountId ?? "guest"}`;
}

export class RouteHistoryCache {
  private readonly entries = new Map<string, RouteHistorySnapshot>();

  constructor(private readonly limit = 20) {}

  get size() {
    return this.entries.size;
  }

  get(key: string) {
    const snapshot = this.entries.get(key);
    if (!snapshot) return undefined;
    this.entries.delete(key);
    this.entries.set(key, snapshot);
    return snapshot;
  }

  set(snapshot: RouteHistorySnapshot) {
    this.entries.delete(snapshot.key);
    this.entries.set(snapshot.key, snapshot);
    while (this.entries.size > this.limit) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
  }

  delete(key: string) {
    this.entries.delete(key);
  }

  clear() {
    this.entries.clear();
  }
}
