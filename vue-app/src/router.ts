import {
  createRouter,
  createWebHistory,
  type RouteRecordRaw,
  type RouteLocationNormalized,
  type RouteLocationNormalizedLoaded,
  type Router,
  type RouterHistory,
} from "vue-router";
import { shallowRef, watch } from "vue";
import {
  loadInstallationSession,
  onInstallationSessionEnded,
} from "./services/installationAdminSession";
import { beginSiteNavigation, loadSharedSite } from "./services/site";
import {
  beginSessionNavigation,
  currentUser,
  currentUserStatus,
  loadNavigationCurrentUser,
  validateSession,
} from "./services/session";
import {
  loadCommunity,
  loadCommunityCreateOptions,
  loadCommunitySettings,
  loadCommunities,
  loadHome,
  loadInstances,
  loadMultiCommunities,
  loadMultiCommunity,
  loadMultiCommunitySettings,
  loadPendingFollows,
  loadCommunityInvitations,
  loadSearch,
  loadPostDiscussion,
  loadExternalInteraction,
  loadAuthSite,
  loadSignupOptions,
  loadProfile,
  loadAccountSettings,
  loadNotifications,
  loadPrivateMessageRecipient,
  loadSetupOptions,
  loadReports,
  loadModlog,
  loadRegistrationApplications,
  loadPostEmbed,
  loadAdminSettings,
  loadAdminUser,
  loadLegalInformation,
  loadSiteInformation,
} from "./services/routeLoaders";
import {
  RouteHistoryCache,
  routeHistoryKey,
  type RouteHistorySnapshot,
} from "./services/routeHistory";

const placeholder = () => import("./views/RoutePlaceholder.vue");

export const routeRecords: RouteRecordRaw[] = [
  {
    path: "/",
    name: "home",
    component: () => import("./views/HomeFeed.vue"),
    meta: { load: loadHome },
  },
  {
    path: "/login",
    name: "login",
    component: () => import("./views/Login.vue"),
    meta: { anonymousOnly: true, load: loadAuthSite },
  },
  {
    path: "/login_reset",
    name: "login-reset",
    component: () => import("./views/LoginReset.vue"),
    meta: { anonymousOnly: true, load: loadAuthSite },
  },
  {
    path: "/signup",
    name: "signup",
    component: () => import("./views/Signup.vue"),
    meta: { anonymousOnly: true, load: loadSignupOptions },
  },
  {
    path: "/create_post",
    name: "create-post",
    component: () => import("./views/PostComposerRoute.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/create_community",
    name: "create-community",
    component: () => import("./views/CommunityForm.vue"),
    meta: { requiresAuth: true, load: loadCommunityCreateOptions },
  },
  {
    path: "/create_multi_community",
    name: "create-multi-community",
    component: () => import("./views/MultiCommunityForm.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/create_private_message/:recipient_id",
    name: "create-private-message",
    component: () => import("./views/PrivateMessageCreate.vue"),
    meta: { requiresAuth: true, load: loadPrivateMessageRecipient },
  },
  {
    path: "/communities",
    name: "communities",
    component: () => import("./views/Communities.vue"),
    meta: { load: loadCommunities },
  },
  {
    path: "/multi_communities",
    name: "multi-communities",
    component: () => import("./views/MultiCommunities.vue"),
    meta: { load: loadMultiCommunities },
  },
  {
    path: "/post/:post_id/:comment_id?",
    name: "post",
    component: () => import("./views/PostDiscussion.vue"),
    meta: { load: loadPostDiscussion },
  },
  {
    path: "/embed/post/:post_id",
    name: "embed-post",
    component: () => import("./views/EmbedPost.vue"),
    meta: { embed: true, load: loadPostEmbed },
  },
  {
    path: "/comment/:comment_id",
    name: "comment",
    component: () => import("./views/PostDiscussion.vue"),
    meta: { load: loadPostDiscussion },
  },
  {
    path: "/c/:name/settings",
    name: "community-settings",
    component: () => import("./views/CommunitySettings.vue"),
    meta: { requiresAuth: true, load: loadCommunitySettings },
  },
  {
    path: "/c/:name",
    name: "community",
    component: () => import("./views/Community.vue"),
    meta: { load: loadCommunity },
  },
  {
    path: "/m/:name/settings",
    name: "multi-community-settings",
    component: () => import("./views/MultiCommunitySettings.vue"),
    meta: { requiresAuth: true, load: loadMultiCommunitySettings },
  },
  {
    path: "/m/:name",
    name: "multi-community",
    component: () => import("./views/MultiCommunity.vue"),
    meta: { load: loadMultiCommunity },
  },
  {
    path: "/u/:username",
    name: "profile",
    component: () => import("./views/Profile.vue"),
    meta: { load: loadProfile },
  },
  {
    path: "/notifications",
    name: "notifications",
    component: () => import("./views/Notifications.vue"),
    meta: { requiresAuth: true, load: loadNotifications },
  },
  {
    path: "/settings",
    name: "settings",
    component: () => import("./views/AccountSettings.vue"),
    meta: { requiresAuth: true, load: loadAccountSettings },
  },
  {
    path: "/modlog/:communityId?",
    name: "modlog",
    component: () => import("./views/Modlog.vue"),
    meta: { load: loadModlog },
  },
  {
    path: "/setup",
    name: "setup",
    component: () => import("./views/Setup.vue"),
    meta: { load: loadSetupOptions },
  },
  {
    path: "/admin",
    name: "admin",
    component: () => import("./views/AdminSettings.vue"),
    meta: { requiresAuth: true, load: loadAdminSettings },
  },
  {
    path: "/admin/users/:person_id",
    name: "admin-user",
    component: () => import("./views/AdminUserDetail.vue"),
    meta: { requiresAuth: true, load: loadAdminUser },
  },
  {
    path: "/reports",
    name: "reports",
    component: () => import("./views/Reports.vue"),
    meta: { requiresAuth: true, load: loadReports },
  },
  {
    path: "/registration_applications",
    name: "registration-applications",
    component: () => import("./views/RegistrationApplications.vue"),
    meta: { requiresAuth: true, load: loadRegistrationApplications },
  },
  {
    path: "/pending_follows",
    name: "pending-follows",
    component: () => import("./views/PendingFollows.vue"),
    meta: { requiresAuth: true, load: loadPendingFollows },
  },
  {
    path: "/community_invitations",
    name: "community-invitations",
    component: () => import("./views/CommunityInvitations.vue"),
    meta: { requiresAuth: true, load: loadCommunityInvitations },
  },
  {
    path: "/search",
    name: "search",
    component: () => import("./views/Search.vue"),
    meta: { load: loadSearch },
  },
  {
    path: "/password_change/:token",
    name: "password-change",
    component: () => import("./views/PasswordChange.vue"),
    meta: { anonymousOnly: true, load: loadAuthSite },
  },
  {
    path: "/verify_email/:token",
    name: "verify-email",
    component: () => import("./views/VerifyEmail.vue"),
    meta: { anonymousOnly: true },
  },
  {
    path: "/oauth/callback",
    name: "oauth-callback",
    component: () => import("./views/OAuthCallback.vue"),
    meta: { load: loadAuthSite },
  },
  {
    path: "/instances",
    name: "instances",
    component: () => import("./views/Instances.vue"),
    meta: { load: loadInstances },
  },
  {
    path: "/site",
    name: "site-information",
    component: () => import("./views/SiteInformationPage.vue"),
    meta: { load: loadSiteInformation },
  },
  {
    path: "/legal",
    name: "legal",
    component: () => import("./views/LegalInformation.vue"),
    meta: { load: loadLegalInformation },
  },
  {
    path: "/installation/login",
    name: "installation-login",
    component: () => import("./views/InstallationLogin.vue"),
    meta: {
      installationAdmin: true,
      installationAnonymousOnly: true,
    },
  },
  {
    path: "/installation",
    name: "installation-admin",
    component: () => import("./views/InstallationAdmin.vue"),
    meta: {
      installationAdmin: true,
      installationRequiresSession: true,
    },
  },
  {
    path: "/activitypub/externalInteraction",
    name: "external-interaction",
    component: () => import("./views/ExternalInteraction.vue"),
    meta: { requiresAuth: true, load: loadExternalInteraction },
  },
  {
    path: "/:pathMatch(.*)*",
    name: "not-found",
    component: () => import("./views/NotFound.vue"),
  },
];

export const navigationPending = shallowRef(false);
export const initialNavigationReady = shallowRef(false);
let pendingOperation = 0;
let navigationGeneration = 0;

function beginRouteLoadCycle() {
  const generation = ++navigationGeneration;
  beginSiteNavigation(generation);
  beginSessionNavigation(generation);
  return generation;
}

export type RouteData = {
  params: Record<string, string | string[]>;
  query: Record<string, unknown>;
  data?: unknown;
};

export type RouteState = RouteData & {
  fullPath: string;
  loadError?: string;
  cursorError?: { message: string; cursor?: string };
};

export const currentRouteState = shallowRef<RouteState>();

const routeHistoryCache = new RouteHistoryCache(20);
let historyPopPending = false;

if (typeof window !== "undefined") {
  window.addEventListener(
    "popstate",
    () => {
      historyPopPending = true;
    },
    { capture: true },
  );
}

export function clearRouteHistoryCache() {
  routeHistoryCache.clear();
  historyPopPending = false;
}

watch(
  () => currentUser.value?.local_user_view?.person?.id,
  () => clearRouteHistoryCache(),
);

type RecordValue = Record<string, unknown>;

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function currentAccountId() {
  return currentUser.value?.local_user_view?.person?.id;
}

function currentScrollY() {
  return typeof window !== "undefined" && typeof window.scrollY === "number"
    ? window.scrollY
    : 0;
}

function historyPosition(appRouter: Router) {
  const state = appRouter.options.history.state as
    { position?: unknown } | undefined;
  return typeof state?.position === "number" ? state.position : undefined;
}

function hasPagedData(value: unknown, depth = 0): boolean {
  if (!isRecord(value) || depth > 4) return false;
  if ("next_page" in value || "prev_page" in value) return true;
  return Object.values(value).some(
    child =>
      !Array.isArray(child) &&
      isRecord(child) &&
      hasPagedData(child, depth + 1),
  );
}

function rememberRouteSnapshot(
  appRouter: Router,
  state: RouteState,
  scrollY = currentScrollY(),
) {
  if (state.loadError || !hasPagedData(state.data)) return;
  const accountId = currentAccountId();
  const key = routeHistoryKey(
    historyPosition(appRouter),
    state.fullPath,
    accountId,
  );
  routeHistoryCache.set({
    key,
    fullPath: state.fullPath,
    accountId,
    params: { ...state.params },
    query: { ...state.query },
    data: state.data,
    scrollY,
    savedAt: Date.now(),
  });
}

function findRouteSnapshot(
  appRouter: Router,
  fullPath: string,
): RouteHistorySnapshot | undefined {
  const accountId = currentAccountId();
  const snapshot = routeHistoryCache.get(
    routeHistoryKey(historyPosition(appRouter), fullPath, accountId),
  );
  if (
    !snapshot ||
    snapshot.fullPath !== fullPath ||
    snapshot.accountId !== accountId
  ) {
    return undefined;
  }
  return snapshot;
}

function nextCursor(value: unknown): string | undefined {
  if (!isRecord(value)) return undefined;
  if (typeof value.next_page === "string") return value.next_page;
  for (const child of Object.values(value)) {
    const cursor = nextCursor(child);
    if (cursor) return cursor;
  }
  return undefined;
}

function mergeCursorPages(previous: unknown, next: unknown): unknown {
  if (!isRecord(previous) || !isRecord(next)) return next;

  const isPagedResponse =
    ("next_page" in previous || "prev_page" in previous) &&
    ("next_page" in next || "prev_page" in next);
  const merged: RecordValue = { ...next };
  for (const [key, nextValue] of Object.entries(next)) {
    const previousValue = previous[key];
    if (
      isPagedResponse &&
      Array.isArray(previousValue) &&
      Array.isArray(nextValue)
    ) {
      merged[key] = [...previousValue, ...nextValue];
    } else if (isRecord(previousValue) && isRecord(nextValue)) {
      merged[key] = mergeCursorPages(previousValue, nextValue);
    }
  }

  if (isPagedResponse && previous.prev_page !== undefined) {
    merged.prev_page = previous.prev_page;
  }
  return merged;
}

export async function loadCursorPage(
  appRouter: Router,
  route: RouteLocationNormalizedLoaded,
  cursor: string,
) {
  const previousState = currentRouteState.value;
  if (
    navigationPending.value ||
    !route.meta.load ||
    previousState?.fullPath !== route.fullPath ||
    nextCursor(previousState.data) !== cursor
  ) {
    return;
  }

  const operation = ++pendingOperation;
  navigationPending.value = true;
  try {
    const cursorRoute = appRouter.resolve({
      path: route.path,
      query: { ...route.query, cursor },
      hash: route.hash,
    });
    const nextPage = await route.meta.load(
      cursorRoute as RouteLocationNormalized,
    );
    if (
      currentRouteState.value !== previousState ||
      appRouter.currentRoute.value.fullPath !== route.fullPath
    )
      return;
    currentRouteState.value = {
      ...previousState,
      data: mergeCursorPages(previousState.data, nextPage),
      cursorError: undefined,
    };
    rememberRouteSnapshot(appRouter, currentRouteState.value);
  } catch (error) {
    if (
      currentRouteState.value === previousState &&
      appRouter.currentRoute.value.fullPath === route.fullPath
    ) {
      currentRouteState.value = {
        ...previousState,
        cursorError: {
          message:
            error instanceof Error
              ? error.message
              : "Unable to load more items.",
          cursor,
        },
      };
    }
  } finally {
    if (operation === pendingOperation) navigationPending.value = false;
  }
}

function sameRouteFilters(
  from: RouteLocationNormalized,
  to: RouteLocationNormalized,
) {
  if (from.path !== to.path) return false;
  const withoutCursor = (query: RouteLocationNormalized["query"]) =>
    Object.fromEntries(
      Object.entries(query)
        .filter(([key]) => key !== "cursor")
        .sort(([left], [right]) => left.localeCompare(right)),
    );
  return (
    JSON.stringify(withoutCursor(from.query)) ===
    JSON.stringify(withoutCursor(to.query))
  );
}

declare module "vue-router" {
  interface RouteMeta {
    requiresAuth?: boolean;
    anonymousOnly?: boolean;
    installationAdmin?: boolean;
    installationRequiresSession?: boolean;
    installationAnonymousOnly?: boolean;
    load?: (route: RouteLocationNormalized) => Promise<unknown>;
    embed?: boolean;
  }
}

export function installationReturnPath(value: unknown): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/installation") ||
    value.startsWith("//")
  ) {
    return "/installation";
  }
  const boundary = value["/installation".length];
  if (boundary && boundary !== "/" && boundary !== "?" && boundary !== "#") {
    return "/installation";
  }
  try {
    const url = new URL(value, "http://installation.local");
    if (url.origin !== "http://installation.local") return "/installation";
    if (url.pathname === "/installation/login") return "/installation";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/installation";
  }
}

let activeRouter: Router | undefined;

onInstallationSessionEnded(() => {
  if (!activeRouter) return;
  const current = activeRouter.currentRoute.value;
  if (
    !current.meta.installationAdmin ||
    current.name === "installation-login"
  ) {
    return;
  }
  void activeRouter
    .replace({
      name: "installation-login",
      query: { prev: current.fullPath },
    })
    .catch(() => undefined);
});

export function createAppRouter(history: RouterHistory = createWebHistory()) {
  initialNavigationReady.value = false;
  clearRouteHistoryCache();
  let pendingHistoryScroll: number | undefined;
  const appRouter = createRouter({
    history,
    routes: routeRecords,
    scrollBehavior: (to, from, savedPosition) => {
      const restoredScroll = pendingHistoryScroll;
      pendingHistoryScroll = undefined;
      if (savedPosition) return savedPosition;
      if (restoredScroll !== undefined) return { left: 0, top: restoredScroll };
      if (sameRouteFilters(from, to) && from.query.cursor !== to.query.cursor) {
        return false;
      }
      if (
        (to.name === "post" || to.name === "comment") &&
        /^#comment-\d+$/.test(to.hash)
      )
        return false;
      return { top: 0 };
    },
  });
  activeRouter = appRouter;
  const pendingRouteStates = new WeakMap<RouteLocationNormalized, RouteState>();
  const navigationOperations = new WeakMap<RouteLocationNormalized, number>();

  appRouter.beforeEach(async (to, from) => {
    navigationOperations.set(to, ++pendingOperation);
    navigationPending.value = true;
    pendingHistoryScroll = undefined;
    const historyNavigation = historyPopPending;
    historyPopPending = false;
    if (!historyNavigation && from.matched.length > 0) {
      const previousState = currentRouteState.value;
      if (previousState?.fullPath === from.fullPath) {
        rememberRouteSnapshot(appRouter, previousState);
      }
    }
    const restoredSnapshot = historyNavigation
      ? findRouteSnapshot(appRouter, to.fullPath)
      : undefined;
    if (restoredSnapshot) pendingHistoryScroll = restoredSnapshot.scrollY;
    const generation = beginRouteLoadCycle();
    const routeInput = { params: { ...to.params }, query: { ...to.query } };
    const incrementalCursorNavigation =
      from.matched.length > 0 &&
      sameRouteFilters(from, to) &&
      from.query.cursor !== to.query.cursor &&
      currentRouteState.value?.fullPath === from.fullPath;
    try {
      if (to.meta.installationAdmin) {
        if (to.meta.installationRequiresSession) {
          const admin = await loadInstallationSession().catch(() => undefined);
          if (!admin) {
            return {
              name: "installation-login",
              query: { prev: to.fullPath },
            };
          }
        } else if (to.meta.installationAnonymousOnly) {
          const admin = await loadInstallationSession().catch(() => undefined);
          if (admin) return { name: "installation-admin" };
        }
        pendingRouteStates.set(to, {
          ...routeInput,
          fullPath: to.fullPath,
        });
        return;
      }

      let authenticated: boolean | undefined;
      if (to.meta.requiresAuth || to.meta.anonymousOnly) {
        authenticated = await validateSession();
      }

      if (to.meta.requiresAuth && !authenticated) {
        return { name: "login", query: { prev: to.fullPath } };
      }
      if (to.meta.anonymousOnly && authenticated) return { name: "home" };

      if (!to.meta.embed) {
        const site = await loadSharedSite(generation).catch(() => undefined);
        if (site) {
          const localSite = site.site_view.local_site;
          if (to.name !== "setup" && localSite.site_setup === false)
            return { name: "setup" };
          if (to.name === "setup" && site.admins?.length > 0)
            return { name: "home" };
          if (to.name === "signup" && localSite.registration_mode === "closed")
            return { name: "home" };
        }
      }

      if (
        typeof to.query.cursor === "string" &&
        currentUserStatus.value !== "authenticated" &&
        currentUserStatus.value !== "anonymous" &&
        currentUserStatus.value !== "error"
      ) {
        await loadNavigationCurrentUser(generation).catch(() => undefined);
      }

      if (
        typeof to.query.cursor === "string" &&
        currentUser.value?.local_user_view.local_user
          .infinite_scroll_enabled === true
      ) {
        const query = { ...to.query };
        delete query.cursor;
        return { path: to.path, query, hash: to.hash, replace: true };
      }

      let data: unknown;
      if (restoredSnapshot) {
        data = restoredSnapshot.data;
      } else {
        try {
          data = to.meta.load ? await to.meta.load(to) : undefined;
        } catch (error) {
          if (
            incrementalCursorNavigation &&
            currentRouteState.value?.fullPath === from.fullPath
          ) {
            currentRouteState.value = {
              ...currentRouteState.value,
              cursorError: {
                message:
                  error instanceof Error
                    ? error.message
                    : "Unable to load this page.",
                cursor:
                  typeof to.query.cursor === "string"
                    ? to.query.cursor
                    : undefined,
              },
            };
            return false;
          }
          throw error;
        }
      }
      pendingRouteStates.set(to, {
        ...routeInput,
        fullPath: to.fullPath,
        data,
      });
    } catch (error) {
      pendingRouteStates.set(to, {
        ...routeInput,
        fullPath: to.fullPath,
        loadError:
          error instanceof Error ? error.message : "Unable to load this page.",
      });
    }
  });

  appRouter.afterEach((to, _from, failure) => {
    if (!failure) {
      initialNavigationReady.value = true;
      const routeState = pendingRouteStates.get(to);
      currentRouteState.value =
        routeState?.fullPath === to.fullPath
          ? routeState
          : {
              fullPath: to.fullPath,
              params: { ...to.params },
              query: { ...to.query },
            };
    }
    pendingRouteStates.delete(to);
    if (navigationOperations.get(to) === pendingOperation) {
      navigationPending.value = false;
    }
    navigationOperations.delete(to);
  });

  appRouter.onError((_error, to) => {
    initialNavigationReady.value = true;
    if (navigationOperations.get(to) === pendingOperation) {
      navigationPending.value = false;
    }
    navigationOperations.delete(to);
  });

  return appRouter;
}

export function setRouteLoadError(fullPath: string, loadError: string) {
  const current = currentRouteState.value;
  currentRouteState.value = {
    ...(current?.fullPath === fullPath
      ? current
      : { fullPath, params: {}, query: {} }),
    loadError,
  };
}

/**
 * Re-runs the current route loader without changing the URL. This keeps the
 * page's route data aligned after mutations or when the active account changes
 * in another tab.
 */
export async function reloadCurrentRoute(
  appRouter: Router = router,
): Promise<boolean> {
  const route = appRouter.currentRoute.value;
  const load = route.meta.load;
  if (!load) return false;

  const operation = ++pendingOperation;
  navigationPending.value = true;
  const routeInput = { params: { ...route.params }, query: { ...route.query } };
  try {
    const data = await load(route as RouteLocationNormalized);
    if (
      operation !== pendingOperation ||
      appRouter.currentRoute.value.fullPath !== route.fullPath
    )
      return false;
    currentRouteState.value = {
      ...routeInput,
      fullPath: route.fullPath,
      data,
    };
    rememberRouteSnapshot(appRouter, currentRouteState.value);
    return true;
  } catch {
    return false;
  } finally {
    if (operation === pendingOperation) navigationPending.value = false;
  }
}

export const router = createAppRouter();
