import { computed, shallowRef } from "vue";
import type { MyUserInfo } from "lemmy-js-client";

import { sharedSiteSettings } from "./site";
import { clearUnreadCounts } from "./unread";
import {
  ApiError,
  apiFetch,
  lemmyApi,
  loginWithCookie,
  requestError,
} from "./api";

export type SessionState = "unknown" | "anonymous" | "authenticated";
export type CurrentUserStatus =
  "unknown" | "loading" | "anonymous" | "authenticated" | "error";

const state = shallowRef<SessionState>("unknown");
const user = shallowRef<MyUserInfo>();
const userStatus = shallowRef<CurrentUserStatus>("unknown");
let userRequest: Promise<MyUserInfo | undefined> | undefined;
let activeNavigationGeneration: number | undefined;
let navigationUserRequest:
  { generation: number; promise: Promise<MyUserInfo | undefined> } | undefined;

export function beginSessionNavigation(generation: number) {
  activeNavigationGeneration = generation;
  navigationUserRequest = undefined;
}

export function clearNavigationUserCache() {
  navigationUserRequest = undefined;
}

export const sessionState = computed(() => state.value);
export const isAuthenticated = computed(() => state.value === "authenticated");
export const currentUser = computed(() => user.value);
export const currentUserStatus = computed(() => userStatus.value);

/**
 * Effective account preferences are derived from the current session instead
 * of being copied into a second cache. Replacing or clearing the session user
 * therefore immediately replaces the preferences too.
 */
export const effectiveUserPreferences = computed(() => {
  const localUser = user.value?.local_user_view.local_user;
  return {
    show_avatars: localUser?.show_avatars ?? true,
    show_media: localUser?.show_media ?? true,
    show_nsfw: localUser?.show_nsfw ?? false,
    blur_nsfw: localUser?.blur_nsfw ?? false,
    low_bandwidth_mode: localUser?.low_bandwidth_mode ?? "auto",
    animated_images_enabled: localUser?.animated_images_enabled ?? false,
    show_bot_accounts: localUser?.show_bot_accounts ?? false,
    collapse_bot_comments: localUser?.collapse_bot_comments ?? false,
    show_scores: localUser?.show_score ?? true,
    show_upvotes: localUser?.show_upvotes ?? true,
    show_downvotes: localUser?.show_downvotes ?? "show",
    show_upvote_percentage: localUser?.show_upvote_percentage ?? true,
    auto_mark_fetched_posts_as_read:
      localUser?.auto_mark_fetched_posts_as_read ?? false,
    open_links_in_new_tab: localUser?.open_links_in_new_tab ?? false,
    default_listing_type:
      localUser?.default_listing_type ??
      sharedSiteSettings.value?.default_post_listing_type ??
      "local",
    post_listing_mode:
      localUser?.post_listing_mode ??
      sharedSiteSettings.value?.default_post_listing_mode ??
      "list",
  };
});

export function shouldShowDownvotes(creatorId: number) {
  const preference = effectiveUserPreferences.value.show_downvotes;
  return (
    preference === "show" ||
    (preference === "show_for_others" &&
      user.value?.local_user_view.person.id !== creatorId)
  );
}

export function updateCurrentUserSettings(
  settings: Partial<MyUserInfo["local_user_view"]["local_user"]>,
) {
  if (!user.value) return;
  user.value = {
    ...user.value,
    local_user_view: {
      ...user.value.local_user_view,
      local_user: {
        ...user.value.local_user_view.local_user,
        ...settings,
      },
    },
  };
  syncNavigationUserCache();
}

export function updateCurrentUserPerson(
  profile: Partial<MyUserInfo["local_user_view"]["person"]>,
) {
  if (!user.value) return;
  user.value = {
    ...user.value,
    local_user_view: {
      ...user.value.local_user_view,
      person: {
        ...user.value.local_user_view.person,
        ...profile,
      },
    },
  };
  syncNavigationUserCache();
}

export function updateCurrentUserCollections(
  collections: Partial<
    Pick<MyUserInfo, "discussion_languages" | "keyword_blocks">
  >,
) {
  if (!user.value) return;
  user.value = {
    ...user.value,
    ...collections,
  };
  syncNavigationUserCache();
}

function syncNavigationUserCache() {
  if (activeNavigationGeneration === undefined) return;
  if (!user.value) {
    navigationUserRequest = undefined;
    return;
  }
  navigationUserRequest = {
    generation: activeNavigationGeneration,
    promise: Promise.resolve(user.value),
  };
}

function applyCurrentUser(value: MyUserInfo) {
  user.value = value;
  userStatus.value = "authenticated";
  state.value = "authenticated";
}

function applyAnonymousSession() {
  state.value = "anonymous";
  user.value = undefined;
  userStatus.value = "anonymous";
  clearUnreadCounts();
}

function fetchCurrentUser(preserveOnError: boolean) {
  if (userRequest) return userRequest;

  const previousUser = user.value;
  const previousStatus = userStatus.value;
  const previousState = state.value;
  if (previousStatus !== "authenticated" && previousStatus !== "anonymous")
    userStatus.value = "loading";

  userRequest = (async () => {
    try {
      const result = await lemmyApi.getMyUser();
      if (result.state !== "success") {
        const error = requestError(result) as Error & { status?: number };
        if (error?.status === 401 || error?.status === 403) {
          applyAnonymousSession();
          return undefined;
        }
        throw requestError(result);
      }
      applyCurrentUser(result.data);
      return result.data;
    } catch (error) {
      if (
        preserveOnError &&
        (previousStatus === "authenticated" || previousStatus === "anonymous")
      ) {
        user.value = previousUser;
        userStatus.value = previousStatus;
        state.value = previousState;
      } else {
        user.value = undefined;
        userStatus.value = "error";
      }
      throw error;
    } finally {
      userRequest = undefined;
    }
  })();

  return userRequest;
}

export async function loadCurrentUser(
  options: {
    refresh?: boolean;
  } = {},
): Promise<MyUserInfo | undefined> {
  if (!options.refresh) {
    if (userStatus.value === "authenticated") return user.value;
    if (userStatus.value === "anonymous") return undefined;
    if (
      activeNavigationGeneration !== undefined &&
      navigationUserRequest?.generation === activeNavigationGeneration
    ) {
      return navigationUserRequest.promise;
    }
  }
  const request = fetchCurrentUser(options.refresh === true);
  if (activeNavigationGeneration !== undefined) {
    navigationUserRequest = {
      generation: activeNavigationGeneration,
      promise: request,
    };
  }
  return request;
}

export function loadNavigationCurrentUser(
  generation = activeNavigationGeneration,
): Promise<MyUserInfo | undefined> {
  if (generation === undefined) return fetchCurrentUser(false);
  if (navigationUserRequest?.generation === generation) {
    return navigationUserRequest.promise;
  }
  const request = fetchCurrentUser(false);
  navigationUserRequest = { generation, promise: request };
  return request;
}

/** Re-reads the cookie-backed session even when a cached account exists. */
export async function refreshCurrentUser(): Promise<MyUserInfo | undefined> {
  navigationUserRequest = undefined;
  return loadCurrentUser({ refresh: true });
}

export async function validateSession(): Promise<boolean> {
  try {
    await apiFetch<{ success: boolean }>("/api/v4/account/validate_auth");
    state.value = "authenticated";
    if (userStatus.value === "anonymous") userStatus.value = "unknown";
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401 || error.status === 403) {
        applyAnonymousSession();
        if (activeNavigationGeneration !== undefined) {
          navigationUserRequest = {
            generation: activeNavigationGeneration,
            promise: Promise.resolve(undefined),
          };
        }
        return false;
      }
    }
    state.value = "unknown";
    throw error;
  }
  return true;
}

export function clearSession() {
  applyAnonymousSession();
  clearNavigationUserCache();
}

export function setInfiniteScrollEnabled(enabled: boolean) {
  if (!user.value) return;
  user.value = {
    ...user.value,
    local_user_view: {
      ...user.value.local_user_view,
      local_user: {
        ...user.value.local_user_view.local_user,
        infinite_scroll_enabled: enabled,
      },
    },
  };
  syncNavigationUserCache();
}

export async function login(request: object) {
  await loginWithCookie(request);
  if (!(await validateSession()))
    throw new Error("The backend did not establish a session.");
}

export async function logout() {
  const result = await lemmyApi.logout();
  if (result.state !== "success") throw requestError(result);
  clearSession();
}
