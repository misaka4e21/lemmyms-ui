import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { currentRouteState, loadCursorPage } from "../router";
import { currentUser } from "../services/session";

export function useRouteData<T>() {
  const route = useRoute();
  const router = useRouter();
  const data = computed(() => {
    if (currentRouteState.value?.fullPath === route.fullPath) {
      return currentRouteState.value.data as T | undefined;
    }

    return (
      route.meta as typeof route.meta & { routeData?: { data?: unknown } }
    ).routeData?.data as T | undefined;
  });
  const cursorError = computed(() =>
    currentRouteState.value?.fullPath === route.fullPath
      ? currentRouteState.value.cursorError?.message
      : undefined,
  );

  async function updateQuery(values: Record<string, string | undefined>) {
    const query = { ...route.query };
    for (const [key, value] of Object.entries(values)) {
      if (value === undefined || value === "") delete query[key];
      else query[key] = value;
    }
    delete query.cursor;
    await router.push({ path: route.path, query, hash: route.hash });
  }

  async function updateCursor(value?: string) {
    const infiniteScrollEnabled =
      currentUser.value?.local_user_view.local_user.infinite_scroll_enabled ===
      true;
    if (infiniteScrollEnabled) {
      if (value) await loadCursorPage(router, route, value);
      return;
    }

    const query = { ...route.query };
    if (value) query.cursor = value;
    else delete query.cursor;
    await router.push({
      path: route.path,
      query,
      hash: route.hash,
    });
  }

  async function retryCursor() {
    const error =
      currentRouteState.value?.fullPath === route.fullPath
        ? currentRouteState.value.cursorError
        : undefined;
    if (!error) return;
    await updateCursor(error.cursor);
  }

  return {
    route,
    router,
    data,
    cursorError,
    updateQuery,
    updateCursor,
    retryCursor,
  };
}
