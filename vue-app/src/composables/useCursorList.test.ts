import { describe, expect, it, vi } from "vitest";
import { effectScope } from "vue";

import type { CursorListPage } from "./useCursorList";
import { useCursorList } from "./useCursorList";

interface Row {
  id: number;
  label: string;
}

function page(rows: Row[], cursors: { prev?: string; next?: string } = {}) {
  return { items: rows, prev_page: cursors.prev, next_page: cursors.next };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (cause?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function createFetch() {
  return vi.fn<(cursor: string | undefined) => Promise<CursorListPage<Row>>>();
}

describe("useCursorList", () => {
  it("replaces rows for a base query and appends rows for later pages", async () => {
    const fetchPage = createFetch()
      .mockResolvedValueOnce(page([{ id: 1, label: "one" }], { next: "next" }))
      .mockResolvedValueOnce(page([{ id: 2, label: "two" }]))
      .mockResolvedValueOnce(page([{ id: 3, label: "three" }]));
    const list = useCursorList<Row>({
      fetchPage,
      failureMessage: () => "failed",
    });

    await list.load(undefined);
    expect(list.items.value.map(row => row.label)).toEqual(["one"]);
    expect(list.nextPage.value).toBe("next");
    expect(list.hasLoaded.value).toBe(true);
    expect(list.loading.value).toBe(false);

    await list.load("next", { append: false });
    expect(list.items.value.map(row => row.label)).toEqual(["two"]);

    await list.load(undefined, { append: true });
    expect(list.items.value.map(row => row.label)).toEqual(["two", "three"]);
  });

  it("keeps the response of the newest request when responses race", async () => {
    const first = deferred<{ items: Row[] }>();
    const second = deferred<{ items: Row[] }>();
    const fetchPage = createFetch()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const list = useCursorList<Row>({
      fetchPage,
      failureMessage: () => "failed",
    });

    const firstLoad = list.load(undefined);
    const secondLoad = list.load("next");
    first.resolve(page([{ id: 1, label: "stale" }]));
    await firstLoad;
    expect(list.items.value).toEqual([]);
    expect(list.loading.value).toBe(true);

    second.resolve(page([{ id: 2, label: "current" }]));
    await secondLoad;
    expect(list.items.value.map(row => row.label)).toEqual(["current"]);
    expect(list.loading.value).toBe(false);
  });

  it("keeps rows on failure and retries the same cursor and mode", async () => {
    const fetchPage = createFetch()
      .mockResolvedValueOnce(page([{ id: 1, label: "one" }], { next: "next" }))
      .mockRejectedValueOnce(new Error("page failed"))
      .mockResolvedValueOnce(page([{ id: 2, label: "two" }]));
    const list = useCursorList<Row>({
      fetchPage,
      failureMessage: cause =>
        cause instanceof Error ? cause.message : "failed",
    });

    await list.load(undefined);
    await list.load("next", { append: true });
    expect(list.error.value).toBe("page failed");
    expect(list.items.value.map(row => row.label)).toEqual(["one"]);
    expect(list.loading.value).toBe(false);

    await list.retry();
    expect(fetchPage).toHaveBeenLastCalledWith("next");
    expect(list.error.value).toBe("");
    expect(list.items.value.map(row => row.label)).toEqual(["one", "two"]);
  });

  it("ignores a retry request while another request is pending", async () => {
    const pending = deferred<CursorListPage<Row>>();
    const fetchPage = createFetch().mockReturnValueOnce(pending.promise);
    const list = useCursorList<Row>({
      fetchPage,
      failureMessage: () => "failed",
    });

    const pendingLoad = list.load(undefined, { append: true });
    await list.retry();
    expect(fetchPage).toHaveBeenCalledTimes(1);

    pending.resolve(page([{ id: 1, label: "one" }]));
    await pendingLoad;
    expect(list.items.value.map(row => row.label)).toEqual(["one"]);
  });

  it("retains selection for appended pages and clears it on replacement", async () => {
    const fetchPage = createFetch()
      .mockResolvedValueOnce(page([{ id: 1, label: "one" }], { next: "next" }))
      .mockResolvedValueOnce(page([{ id: 2, label: "two" }]))
      .mockResolvedValueOnce(page([{ id: 3, label: "three" }]));
    const list = useCursorList<Row>({
      fetchPage,
      failureMessage: () => "failed",
      itemKey: row => row.id,
    });

    await list.load(undefined);
    list.toggleSelection(1, true);
    expect(list.isSelected(1)).toBe(true);

    await list.load("next", { append: true });
    expect(list.isSelected(1)).toBe(true);
    expect(list.selectedKeys.value).toEqual([1]);

    await list.load(undefined);
    expect(list.isSelected(1)).toBe(false);
    expect(list.selectedKeys.value).toEqual([]);
  });

  it("drops duplicate keys when pages overlap", async () => {
    const fetchPage = createFetch()
      .mockResolvedValueOnce(
        page(
          [
            { id: 1, label: "one" },
            { id: 2, label: "two" },
          ],
          {
            next: "next",
          },
        ),
      )
      .mockResolvedValueOnce(page([{ id: 2, label: "two" }]));
    const list = useCursorList<Row>({
      fetchPage,
      failureMessage: () => "failed",
      itemKey: row => row.id,
    });

    await list.load(undefined);
    await list.load("next", { append: true });
    expect(list.items.value.map(row => row.id)).toEqual([1, 2]);
  });

  it("resets loaded state and ignores a pending response afterwards", async () => {
    const pending = deferred<CursorListPage<Row>>();
    const fetchPage = createFetch().mockReturnValueOnce(pending.promise);
    const list = useCursorList<Row>({
      fetchPage,
      failureMessage: () => "failed",
    });

    const pendingLoad = list.load(undefined);
    list.reset();
    expect(list.items.value).toEqual([]);
    expect(list.hasLoaded.value).toBe(false);
    expect(list.loading.value).toBe(false);

    pending.resolve(page([{ id: 1, label: "stale" }]));
    await pendingLoad;
    expect(list.items.value).toEqual([]);
  });

  it("stops applying responses after the owning scope is disposed", async () => {
    const pending = deferred<CursorListPage<Row>>();
    const fetchPage = createFetch().mockReturnValueOnce(pending.promise);
    let handle: ReturnType<typeof useCursorList<Row>> | undefined;
    const scope = effectScope();
    scope.run(() => {
      handle = useCursorList<Row>({
        fetchPage,
        failureMessage: () => "failed",
      });
    });
    const list = handle!;

    const pendingLoad = list.load(undefined);
    scope.stop();
    pending.resolve(page([{ id: 1, label: "late" }]));
    await pendingLoad;
    expect(list.items.value).toEqual([]);
  });
});
