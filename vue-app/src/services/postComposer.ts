import { shallowRef } from "vue";
import type { RouteLocationNormalized, Router } from "vue-router";
import { loadPostCreateOptions } from "./routeLoaders";
import { validateSession } from "./session";

type ComposerData = Awaited<ReturnType<typeof loadPostCreateOptions>>;
export const postComposer = shallowRef<{
  visible: boolean;
  loading: boolean;
  data?: ComposerData;
  error?: string;
  queryKey: string;
  query?: Record<string, string | number>;
  differentContext?: boolean;
  requestId: symbol;
}>();

export async function openPostComposer(
  router: Router,
  query: Record<string, string | number> = {},
) {
  const queryKey = JSON.stringify(
    Object.entries(query).sort(([a], [b]) => a.localeCompare(b)),
  );
  const existingComposer = (() => postComposer.value)();
  if (existingComposer) {
    postComposer.value = {
      ...existingComposer,
      visible: true,
      differentContext: existingComposer.queryKey !== queryKey,
    };
    return;
  }
  if (!(await validateSession())) {
    await router.push({
      name: "login",
      query: { prev: router.currentRoute.value.fullPath },
    });
    return;
  }
  if (postComposer.value) {
    postComposer.value = {
      ...postComposer.value,
      visible: true,
      differentContext: postComposer.value.queryKey !== queryKey,
    };
    return;
  }
  const requestId = Symbol("post-composer");
  postComposer.value = {
    visible: true,
    loading: true,
    queryKey,
    query: { ...query },
    requestId,
  };
  await loadComposerData(router, query, requestId);
}

export async function retryPostComposer(router: Router) {
  const current = postComposer.value;
  if (!current || current.loading || current.data) return;
  const requestId = Symbol("post-composer");
  postComposer.value = {
    ...current,
    requestId,
    loading: true,
    error: undefined,
  };
  await loadComposerData(router, current.query ?? {}, requestId);
}

async function loadComposerData(
  router: Router,
  query: Record<string, string | number>,
  requestId: symbol,
) {
  try {
    const route = router.resolve({ path: "/create_post", query });
    const data = await loadPostCreateOptions(route as RouteLocationNormalized);
    if (postComposer.value?.requestId === requestId)
      postComposer.value = { ...postComposer.value, loading: false, data };
  } catch (error) {
    if (postComposer.value?.requestId === requestId)
      postComposer.value = {
        ...postComposer.value,
        loading: false,
        error:
          error instanceof Error ? error.message : "Unable to open the editor.",
      };
  }
}
