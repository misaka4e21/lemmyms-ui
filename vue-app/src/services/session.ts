import { computed, shallowRef } from "vue";
import type { MyUserInfo } from "lemmy-js-client";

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

export const sessionState = computed(() => state.value);
export const isAuthenticated = computed(() => state.value === "authenticated");
export const currentUser = computed(() => user.value);
export const currentUserStatus = computed(() => userStatus.value);

export async function loadCurrentUser(): Promise<MyUserInfo | undefined> {
  if (userStatus.value === "authenticated") return user.value;
  if (userStatus.value === "anonymous") return undefined;
  if (userRequest) return userRequest;

  userStatus.value = "loading";
  userRequest = (async () => {
    try {
      const result = await lemmyApi.getMyUser();
      if (result.state !== "success") {
        const error = requestError(result) as Error & { status?: number };
        if (error?.status === 401 || error?.status === 403) {
          user.value = undefined;
          userStatus.value = "anonymous";
          state.value = "anonymous";
          return undefined;
        }
        throw requestError(result);
      }
      user.value = result.data;
      userStatus.value = "authenticated";
      state.value = "authenticated";
      return result.data;
    } catch (error) {
      user.value = undefined;
      userStatus.value = "error";
      throw error;
    } finally {
      userRequest = undefined;
    }
  })();

  return userRequest;
}

export async function validateSession(): Promise<boolean> {
  try {
    await apiFetch<{ success: boolean }>("/api/v4/account/validate_auth");
    state.value = "authenticated";
    if (userStatus.value === "anonymous") userStatus.value = "unknown";
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401 || error.status === 403) {
        state.value = "anonymous";
        user.value = undefined;
        userStatus.value = "anonymous";
        return false;
      }
    }
    state.value = "unknown";
    throw error;
  }
  return true;
}

export function clearSession() {
  state.value = "anonymous";
  user.value = undefined;
  userStatus.value = "anonymous";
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
