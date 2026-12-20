import { computed, shallowRef } from "vue";

import { ApiError } from "./api";
import {
  changeInstallationAdminPassword,
  getInstallationAdminMe,
  installationAdminLogin,
  installationAdminLogout,
  setInstallationAuthAdapter,
  type InstallationAdminLogin,
  type InstallationAdminPasswordChange,
  type InstallationAdminView,
} from "./installationAdmin";

export const INSTALLATION_ADMIN_TOKEN_KEY = "lemmyms.installationAdminToken";

export type InstallationSessionStatus =
  "unknown" | "anonymous" | "authenticated";

const token = shallowRef<string>();
const admin = shallowRef<InstallationAdminView>();
const status = shallowRef<InstallationSessionStatus>("unknown");
let hydrated = false;
let validationRequest: Promise<InstallationAdminView | undefined> | undefined;
const sessionEndedListeners = new Set<() => void>();

export const installationAdmin = computed(() => admin.value);
export const installationSessionStatus = computed(() => status.value);

function storage(): Storage | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}

function readStoredToken() {
  try {
    return storage()?.getItem(INSTALLATION_ADMIN_TOKEN_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

function writeStoredToken(value?: string) {
  try {
    const store = storage();
    if (!store) return;
    if (value) store.setItem(INSTALLATION_ADMIN_TOKEN_KEY, value);
    else store.removeItem(INSTALLATION_ADMIN_TOKEN_KEY);
  } catch {
    /* The in-memory session remains usable when tab storage is restricted. */
  }
}

function hydrate() {
  if (hydrated) return;
  hydrated = true;
  const stored = readStoredToken();
  if (stored) {
    token.value = stored;
    status.value = "unknown";
  } else {
    token.value = undefined;
    status.value = "anonymous";
  }
}

function notifySessionEnded() {
  for (const listener of sessionEndedListeners) listener();
}

function clearLocalSession() {
  hydrated = false;
  token.value = undefined;
  admin.value = undefined;
  status.value = "anonymous";
  writeStoredToken();
}

function expireSession() {
  hydrate();
  const hadSession = Boolean(token.value || admin.value);
  clearLocalSession();
  if (hadSession) notifySessionEnded();
}

setInstallationAuthAdapter({
  getToken: () => {
    hydrate();
    return token.value;
  },
  onUnauthorized: expireSession,
});

export function onInstallationSessionEnded(listener: () => void) {
  sessionEndedListeners.add(listener);
  return () => sessionEndedListeners.delete(listener);
}

export function clearInstallationSession() {
  clearLocalSession();
}

export async function loadInstallationSession(): Promise<
  InstallationAdminView | undefined
> {
  hydrate();
  if (!token.value) {
    admin.value = undefined;
    status.value = "anonymous";
    return undefined;
  }
  if (status.value === "authenticated" && admin.value) return admin.value;
  if (validationRequest) return validationRequest;

  validationRequest = (async () => {
    try {
      const current = await getInstallationAdminMe();
      if (!token.value) return undefined;
      admin.value = current;
      status.value = "authenticated";
      return current;
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.status === 401 || error.status === 403)
      ) {
        expireSession();
        return undefined;
      }
      throw error;
    } finally {
      validationRequest = undefined;
    }
  })();
  return validationRequest;
}

export async function loginInstallationAdminSession(
  request: InstallationAdminLogin,
): Promise<InstallationAdminView> {
  let result;
  try {
    result = await installationAdminLogin(request);
  } catch (error) {
    clearLocalSession();
    throw error;
  }
  hydrated = true;
  token.value = result.jwt;
  admin.value = undefined;
  status.value = "unknown";
  writeStoredToken(result.jwt);
  try {
    const current = await getInstallationAdminMe();
    admin.value = current;
    status.value = "authenticated";
    return current;
  } catch (error) {
    clearLocalSession();
    throw error;
  }
}

export async function logoutInstallationAdminSession(): Promise<void> {
  await installationAdminLogout();
  clearLocalSession();
}

export async function changeInstallationAdminPasswordSession(
  request: InstallationAdminPasswordChange,
): Promise<void> {
  await changeInstallationAdminPassword(request);
  clearLocalSession();
}
