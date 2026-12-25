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

export type InstallationSessionStatus =
  "unknown" | "anonymous" | "authenticated";

const admin = shallowRef<InstallationAdminView>();
const status = shallowRef<InstallationSessionStatus>("unknown");
let validationRequest: Promise<InstallationAdminView | undefined> | undefined;
const sessionEndedListeners = new Set<() => void>();

export const installationAdmin = computed(() => admin.value);
export const installationSessionStatus = computed(() => status.value);

function notifySessionEnded() {
  for (const listener of sessionEndedListeners) listener();
}

function clearLocalSession() {
  admin.value = undefined;
  status.value = "anonymous";
}

function expireSession() {
  const hadSession =
    admin.value !== undefined || status.value === "authenticated";
  clearLocalSession();
  if (hadSession) notifySessionEnded();
}

setInstallationAuthAdapter({ onUnauthorized: expireSession });

export function onInstallationSessionEnded(listener: () => void) {
  sessionEndedListeners.add(listener);
  return () => sessionEndedListeners.delete(listener);
}

export function clearInstallationSession() {
  validationRequest = undefined;
  admin.value = undefined;
  status.value = "unknown";
}

export async function loadInstallationSession(): Promise<
  InstallationAdminView | undefined
> {
  if (status.value === "authenticated" && admin.value) return admin.value;
  if (status.value === "anonymous") return undefined;
  if (validationRequest) return validationRequest;

  validationRequest = (async () => {
    try {
      const current = await getInstallationAdminMe();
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
  try {
    await installationAdminLogin(request);
  } catch (error) {
    clearLocalSession();
    throw error;
  }
  admin.value = undefined;
  status.value = "unknown";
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
