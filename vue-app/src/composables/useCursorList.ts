import { getCurrentScope, onScopeDispose, ref, type Ref } from "vue";

export interface CursorListPage<T> {
  items: T[];
  prev_page?: string;
  next_page?: string;
}

export interface CursorListLoadOptions {
  append?: boolean;
}

export interface CursorListRequest {
  cursor: string | undefined;
  append: boolean;
}

export interface UseCursorListOptions<T> {
  fetchPage: (cursor: string | undefined) => Promise<CursorListPage<T>>;
  failureMessage: (cause: unknown) => string;
  itemKey?: (item: T) => string | number;
}

export function useCursorList<T>(options: UseCursorListOptions<T>) {
  const items = ref([]) as Ref<T[]>;
  const prevPage = ref<string>();
  const nextPage = ref<string>();
  const cursor = ref<string>();
  const loading = ref(false);
  const error = ref("");
  const hasLoaded = ref(false);
  const selectedKeys = ref<Array<string | number>>([]);
  let sequence = 0;
  let lastRequest: CursorListRequest | undefined;

  async function load(
    nextCursor?: string,
    loadOptions: CursorListLoadOptions = {},
  ) {
    const append = loadOptions.append === true;
    lastRequest = { cursor: nextCursor, append };
    const request = ++sequence;
    loading.value = true;
    error.value = "";
    try {
      const page = await options.fetchPage(nextCursor);
      if (request !== sequence) return;
      applyPage(page, nextCursor, append);
    } catch (cause) {
      if (request !== sequence) return;
      error.value = options.failureMessage(cause);
    } finally {
      if (request === sequence) loading.value = false;
    }
  }

  function applyPage(
    page: CursorListPage<T>,
    nextCursor: string | undefined,
    append: boolean,
  ) {
    const incoming = Array.isArray(page?.items) ? page.items : [];
    items.value =
      append && items.value.length
        ? mergeItems(items.value, incoming)
        : incoming;
    prevPage.value = append
      ? (page?.prev_page ?? prevPage.value)
      : page?.prev_page;
    nextPage.value = page?.next_page;
    cursor.value = nextCursor;
    hasLoaded.value = true;
    if (!append) selectedKeys.value = [];
  }

  function mergeItems(current: T[], incoming: T[]) {
    if (!options.itemKey) return [...current, ...incoming];
    const seen = new Set(current.map(options.itemKey));
    const merged = [...current];
    for (const item of incoming) {
      const key = options.itemKey(item);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
    }
    return merged;
  }

  async function retry() {
    if (loading.value || !lastRequest) return;
    await load(lastRequest.cursor, { append: lastRequest.append });
  }

  function reset() {
    sequence += 1;
    lastRequest = undefined;
    items.value = [];
    prevPage.value = undefined;
    nextPage.value = undefined;
    cursor.value = undefined;
    loading.value = false;
    error.value = "";
    hasLoaded.value = false;
    selectedKeys.value = [];
  }

  function cancel() {
    sequence += 1;
    loading.value = false;
  }

  function isSelected(key: string | number) {
    return selectedKeys.value.includes(key);
  }

  function toggleSelection(key: string | number, checked: boolean) {
    selectedKeys.value = checked
      ? Array.from(new Set([...selectedKeys.value, key]))
      : selectedKeys.value.filter(value => value !== key);
  }

  function clearSelection() {
    selectedKeys.value = [];
  }

  if (getCurrentScope()) {
    onScopeDispose(() => {
      sequence += 1;
    });
  }

  return {
    items,
    prevPage,
    nextPage,
    cursor,
    loading,
    error,
    hasLoaded,
    selectedKeys,
    load,
    retry,
    reset,
    cancel,
    isSelected,
    toggleSelection,
    clearSelection,
  };
}
