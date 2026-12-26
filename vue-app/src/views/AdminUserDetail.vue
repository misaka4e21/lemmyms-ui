<template>
  <section
    class="admin-user-detail page-shell page-shell--standard"
    aria-labelledby="page-title"
  >
    <SpacedVarCard v-if="accountLookupError">
      <p role="alert">
        {{
          t("account_unavailable", {
            defaultValue: "Unable to verify your administrator access.",
          })
        }}
      </p>
    </SpacedVarCard>
    <SpacedVarCard v-else-if="!accountResolved">
      <p role="status">
        {{ t("loading", { defaultValue: "Loading account status…" }) }}
      </p>
    </SpacedVarCard>
    <SpacedVarCard v-else-if="!isAdmin">
      <p role="alert">
        {{
          t("not_an_admin", {
            defaultValue: "Administrator access is required.",
          })
        }}
      </p>
    </SpacedVarCard>
    <template v-else-if="account">
      <PageHeader
        tone="primary"
        :eyebrow="account.person.name"
        :title="account.person.display_name || account.person.name"
      >
        <template #meta>
          <p class="badges">
            <span v-if="account.local_user.admin" class="status-badge">
              {{ t("admin", { defaultValue: "Administrator" }) }}
            </span>
            <span v-if="account.banned" class="status-badge banned">
              {{ t("banned", { defaultValue: "Banned" }) }}
            </span>
          </p>
        </template>
      </PageHeader>

      <SpacedVarCard class="settings-card">
        <template #title>
          {{ t("account_details", { defaultValue: "Account details" }) }}
        </template>
        <dl class="detail-grid">
          <div>
            <dt>{{ t("username", { defaultValue: "Username" }) }}</dt>
            <dd>{{ account.person.name }}</dd>
          </div>
          <div>
            <dt>{{ t("display_name", { defaultValue: "Display name" }) }}</dt>
            <dd>{{ account.person.display_name || account.person.name }}</dd>
          </div>
          <div>
            <dt>{{ t("email", { defaultValue: "Email" }) }}</dt>
            <dd>{{ account.local_user.email ?? "" }}</dd>
          </div>
          <div>
            <dt>
              {{ t("registered_date_title", { defaultValue: "Joined" }) }}
            </dt>
            <dd>{{ formatDateTime(account.person.published_at) }}</dd>
          </div>
          <div>
            <dt>{{ t("posts", { defaultValue: "Posts" }) }}</dt>
            <dd>{{ account.person.post_count }}</dd>
          </div>
          <div>
            <dt>{{ t("comments", { defaultValue: "Comments" }) }}</dt>
            <dd>{{ account.person.comment_count }}</dd>
          </div>
          <div>
            <dt>{{ t("admin", { defaultValue: "Administrator" }) }}</dt>
            <dd>
              {{
                account.local_user.admin
                  ? t("yes", { defaultValue: "Yes" })
                  : t("no", { defaultValue: "No" })
              }}
            </dd>
          </div>
          <div>
            <dt>{{ t("banned", { defaultValue: "Banned" }) }}</dt>
            <dd>
              {{
                account.banned
                  ? t("yes", { defaultValue: "Yes" })
                  : t("no", { defaultValue: "No" })
              }}
            </dd>
          </div>
          <div v-if="account.ban_expires_at">
            <dt>
              {{ t("ban_expires", { defaultValue: "Ban expires" }) }}
            </dt>
            <dd>{{ formatDateTime(account.ban_expires_at) }}</dd>
          </div>
        </dl>
        <RouterLink :to="objectPath('person', account.person)">
          {{ t("open_profile", { defaultValue: "Open profile" }) }}
        </RouterLink>
      </SpacedVarCard>

      <SpacedVarCard id="account-security" class="settings-card">
        <template #title>
          {{ t("account_security", { defaultValue: "Account security" }) }}
        </template>
        <p v-if="securityLoading" role="status">
          {{ t("loading", { defaultValue: "Loading security details…" }) }}
        </p>
        <p v-else-if="securityLoadError" role="alert">
          {{ securityLoadError }}
        </p>
        <template v-else-if="security">
          <dl class="detail-grid">
            <div>
              <dt>
                {{ t("two_factor_enabled", { defaultValue: "Two-factor" }) }}
              </dt>
              <dd>{{ yesNo(security.totp_2fa_enabled) }}</dd>
            </div>
            <div>
              <dt>
                {{
                  t("security_email_verified", {
                    defaultValue: "Email verified",
                  })
                }}
              </dt>
              <dd>{{ yesNo(security.email_verified) }}</dd>
            </div>
            <div>
              <dt>
                {{
                  t("application_accepted", {
                    defaultValue: "Application accepted",
                  })
                }}
              </dt>
              <dd>{{ yesNo(security.accepted_application) }}</dd>
            </div>
            <div>
              <dt>
                {{ t("registration_ip", { defaultValue: "Registration IP" }) }}
              </dt>
              <dd>{{ security.registration_ip || unavailable }}</dd>
            </div>
            <div>
              <dt>
                {{ t("last_login_ip", { defaultValue: "Last login IP" }) }}
              </dt>
              <dd>{{ security.last_ip || unavailable }}</dd>
            </div>
          </dl>

          <section class="security-section">
            <h3>{{ t("ip_history", { defaultValue: "IP history" }) }}</h3>
            <p v-if="!security.ip_history.length">
              {{ t("no_ip_history", { defaultValue: "No IP history." }) }}
            </p>
            <table v-else class="security-table">
              <thead>
                <tr>
                  <th scope="col">
                    {{ t("ip_address", { defaultValue: "IP address" }) }}
                  </th>
                  <th scope="col">
                    {{ t("first_seen", { defaultValue: "First seen" }) }}
                  </th>
                  <th scope="col">
                    {{ t("last_seen", { defaultValue: "Last seen" }) }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in security.ip_history" :key="item.ip_address">
                  <td>{{ item.ip_address }}</td>
                  <td>{{ formatDateTime(item.first_seen_at) }}</td>
                  <td>{{ formatDateTime(item.last_seen_at) }}</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section class="security-section">
            <h3>
              {{ t("login_sessions", { defaultValue: "Login sessions" }) }}
            </h3>
            <p v-if="!security.sessions.length">
              {{ t("no_login_sessions", { defaultValue: "No sessions." }) }}
            </p>
            <table v-else class="security-table">
              <thead>
                <tr>
                  <th scope="col">
                    {{ t("login_time", { defaultValue: "Login time" }) }}
                  </th>
                  <th scope="col">
                    {{ t("ip_address", { defaultValue: "IP address" }) }}
                  </th>
                  <th scope="col">
                    {{ t("user_agent", { defaultValue: "User agent" }) }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(session, index) in security.sessions"
                  :key="`${session.published_at}-${index}`"
                >
                  <td>{{ formatDateTime(session.published_at) }}</td>
                  <td>{{ session.ip || unavailable }}</td>
                  <td class="wrap-text">
                    {{ session.user_agent || unavailable }}
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <div class="actions">
            <var-button
              type="danger"
              :disabled="securityBusy"
              @click="revokeSessions"
            >
              {{
                t("revoke_all_sessions", {
                  defaultValue: "Revoke all sessions",
                })
              }}
            </var-button>
            <var-button
              v-if="security.totp_2fa_enabled"
              type="danger"
              :disabled="securityBusy"
              @click="disableTotp"
            >
              {{
                t("disable_account_totp", {
                  defaultValue: "Disable two-factor authentication",
                })
              }}
            </var-button>
          </div>
          <p v-if="securityError" role="alert">{{ securityError }}</p>
          <p v-if="securityNotice" role="status">{{ securityNotice }}</p>
        </template>
      </SpacedVarCard>

      <SpacedVarCard id="same-ip-accounts" class="settings-card">
        <template #title>
          {{
            t("accounts_sharing_address", {
              defaultValue: "Accounts sharing an address",
            })
          }}
        </template>
        <p v-if="sameIpLoading" role="status">
          {{ t("loading", { defaultValue: "Loading accounts…" }) }}
        </p>
        <p v-if="sameIpPage && !sameIpPage.users.length">
          {{
            t("no_shared_accounts", {
              total: sameIpPage?.total ?? 0,
              defaultValue: "No other accounts share this address.",
            })
          }}
        </p>
        <ul v-else-if="sameIpPage?.users.length" class="security-list">
          <li v-for="user in sameIpPage.users" :key="user.person.id">
            <RouterLink
              :to="{
                name: 'admin-user',
                params: { person_id: user.person.id },
              }"
            >
              {{ user.person.display_name || user.person.name }}
            </RouterLink>
          </li>
        </ul>
        <p v-if="sameIpPage" class="hint">
          {{
            t("accounts_sharing_total", {
              total: sameIpPage.total,
              defaultValue: `Total accounts: ${sameIpPage.total}`,
            })
          }}
        </p>
        <RouterLink
          :to="{
            path: '/admin',
            query: {
              tab: 'users',
              same_ip_person_id: account.person.id,
              same_ip_name: account.person.name,
            },
          }"
        >
          {{
            t("view_same_ip_in_user_list", {
              defaultValue: "View in user list",
            })
          }}
        </RouterLink>
        <CursorPagination
          :previous="sameIpPage?.prev_page"
          :next="sameIpPage?.next_page"
          :loading="sameIpLoading"
          :error="sameIpError"
          @change="changeSameIpPage"
          @retry="retrySameIpAccounts"
        />
      </SpacedVarCard>

      <SpacedVarCard class="settings-card">
        <template #title>
          {{
            t("administration_actions", {
              defaultValue: "Administration actions",
            })
          }}
        </template>
        <div class="actions">
          <var-button
            type="primary"
            :disabled="busy || account.banned"
            @click="toggleAdministrator"
          >
            {{
              account.local_user.admin
                ? t("remove_as_admin", {
                    defaultValue: "Remove administrator",
                  })
                : t("appoint_as_admin", {
                    defaultValue: "Make administrator",
                  })
            }}
          </var-button>
          <var-button type="default" @click="backToUsers">
            {{ t("back_to_users", { defaultValue: "Back to users" }) }}
          </var-button>
        </div>

        <form
          v-if="!isSelf && !account.local_user.admin"
          class="action-form"
          @submit.prevent="updateBan"
        >
          <template v-if="!account.banned">
            <label>
              {{ t("reason", { defaultValue: "Reason" }) }}
              <var-input
                v-model="banReason"
                :aria-label="t('reason', { defaultValue: 'Reason' })"
              />
            </label>
            <label>
              {{ t("number_of_days", { defaultValue: "Number of days" }) }}
              <var-input
                v-model="banDays"
                type="number"
                :aria-label="
                  t('number_of_days', { defaultValue: 'Number of days' })
                "
              />
            </label>
            <var-checkbox v-model="removeBanContent">
              {{ t("remove_content", { defaultValue: "Remove content" }) }}
            </var-checkbox>
          </template>
          <var-button
            type="danger"
            native-type="submit"
            :disabled="busy || (!account.banned && !banReason.trim())"
          >
            {{
              account.banned
                ? t("unban", { defaultValue: "Unban" })
                : t("ban", { defaultValue: "Ban" })
            }}
          </var-button>
        </form>

        <form
          v-if="!isSelf && !account.local_user.admin"
          class="action-form"
          @submit.prevent="purgeUser"
        >
          <label>
            {{
              t("purge_user_reason", {
                defaultValue: "Purge reason",
              })
            }}
            <var-input
              v-model="purgeReason"
              :aria-label="
                t('purge_user_reason', {
                  defaultValue: 'Purge reason',
                })
              "
            />
          </label>
          <var-button
            type="danger"
            native-type="submit"
            :disabled="busy || !purgeReason.trim()"
          >
            {{ t("purge_user", { defaultValue: "Purge user" }) }}
          </var-button>
        </form>

        <p v-if="error" role="alert">{{ error }}</p>
        <p v-if="notice" role="status">{{ notice }}</p>
      </SpacedVarCard>
    </template>
    <SpacedVarCard v-else>
      <p role="alert">
        {{ t("load_failed", { defaultValue: "Unable to load this account." }) }}
      </p>
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import type {
  AdminSameIpResponse,
  LocalUserView,
  MyUserInfo,
} from "lemmy-js-client";
import { RouterLink, useRouter } from "vue-router";

import PageHeader from "../components/layout/PageHeader.vue";
import CursorPagination from "../components/CursorPagination.vue";
import SpacedVarCard from "../components/SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { reloadCurrentRoute } from "../router";
import { objectPath } from "../services/objectPath";
import { lemmyApi, requestError } from "../services/api";
import {
  disableAccountTotp,
  getAccountSecurity,
  listSameIpAccounts,
  revokeAccountSessions,
  type AdminUserSecurity,
} from "../services/adminSecurity";
import { confirmWithVarlet } from "../services/confirmation";
import {
  clearSession,
  currentUser,
  currentUserStatus,
  updateCurrentUserSettings,
} from "../services/session";

const { data } = useRouteData<{
  myUser?: MyUserInfo;
  user?: LocalUserView;
}>();
const router = useRouter();
const { formatDateTime, t } = useLocalization();
const account = ref<LocalUserView | undefined>(data.value?.user);
const busy = ref(false);
const error = ref("");
const notice = ref("");
const banReason = ref("");
const banDays = ref("");
const removeBanContent = ref(false);
const purgeReason = ref("");
const security = ref<AdminUserSecurity>();
const securityLoading = ref(false);
const securityLoadError = ref("");
const securityError = ref("");
const securityNotice = ref("");
const securityBusy = ref(false);
const sameIpPage = ref<AdminSameIpResponse>();
const sameIpLoading = ref(false);
const sameIpError = ref("");
let securityRequestSequence = 0;
let sameIpRequestSequence = 0;
let loadedPersonId: number | undefined;
let sameIpCursor: string | undefined;
let sameIpAppend = false;

const accountResolved = computed(
  () =>
    currentUserStatus.value === "authenticated" ||
    currentUserStatus.value === "anonymous" ||
    Boolean(data.value?.myUser),
);
const accountLookupError = computed(
  () => currentUserStatus.value === "error" && !data.value?.myUser,
);
const isAdmin = computed(
  () =>
    currentUser.value?.local_user_view?.local_user?.admin === true ||
    data.value?.myUser?.local_user_view?.local_user?.admin === true,
);
const isSelf = computed(() => {
  const personId = account.value?.person.id;
  if (personId === undefined) return false;
  const currentId =
    currentUser.value?.local_user_view?.person?.id ??
    data.value?.myUser?.local_user_view?.person?.id;
  return currentId === personId;
});
const unavailable = computed(() =>
  t("unavailable", { defaultValue: "Unavailable" }),
);

function yesNo(value: boolean) {
  return value
    ? t("yes", { defaultValue: "Yes" })
    : t("no", { defaultValue: "No" });
}

watch(
  () => data.value?.user,
  value => {
    if (value) account.value = value;
  },
  { immediate: true },
);

async function loadSecurity() {
  const personId = account.value?.person.id;
  if (!personId || !isAdmin.value) return;
  const sequence = ++securityRequestSequence;
  securityLoading.value = true;
  securityLoadError.value = "";
  try {
    const result = await getAccountSecurity(personId);
    if (sequence !== securityRequestSequence) return;
    security.value = result;
  } catch (cause) {
    if (sequence !== securityRequestSequence) return;
    securityLoadError.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to load account security.",
          });
  } finally {
    if (sequence === securityRequestSequence) securityLoading.value = false;
  }
}

function changeSameIpPage(cursor?: string, options?: { append: boolean }) {
  void loadSameIpAccounts(cursor, options?.append === true);
}

function retrySameIpAccounts() {
  return loadSameIpAccounts(sameIpCursor, sameIpAppend);
}

async function loadSameIpAccounts(cursor?: string, append = false) {
  const personId = account.value?.person.id;
  if (!personId || !isAdmin.value) return;
  sameIpCursor = cursor;
  sameIpAppend = append;
  const sequence = ++sameIpRequestSequence;
  sameIpLoading.value = true;
  sameIpError.value = "";
  try {
    const result = await listSameIpAccounts(personId, {
      page_cursor: cursor,
      limit: 20,
    });
    if (sequence !== sameIpRequestSequence) return;
    if (append && sameIpPage.value) {
      const seen = new Set(sameIpPage.value.users.map(user => user.person.id));
      sameIpPage.value = {
        ...result,
        users: [
          ...sameIpPage.value.users,
          ...result.users.filter(user => {
            if (seen.has(user.person.id)) return false;
            seen.add(user.person.id);
            return true;
          }),
        ],
        prev_page: result.prev_page ?? sameIpPage.value.prev_page,
      };
    } else {
      sameIpPage.value = result;
    }
  } catch (cause) {
    if (sequence !== sameIpRequestSequence) return;
    sameIpError.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to load accounts sharing this address.",
          });
  } finally {
    if (sequence === sameIpRequestSequence) sameIpLoading.value = false;
  }
}

async function revokeSessions() {
  const user = account.value;
  if (!user || securityBusy.value) return;
  const confirmed = await confirmWithVarlet(
    t("revoke_all_sessions_confirm", {
      name: user.person.name,
      defaultValue: `Revoke all sessions for ${user.person.name}?`,
    }),
    t("revoke_all_sessions", { defaultValue: "Revoke all sessions" }),
    t("cancel", { defaultValue: "Cancel" }),
  );
  if (!confirmed) return;
  securityBusy.value = true;
  securityError.value = "";
  securityNotice.value = "";
  try {
    await revokeAccountSessions(user.person.id);
    securityNotice.value = t("sessions_revoked", {
      defaultValue: "All sessions revoked.",
    });
    if (isSelf.value) {
      clearSession();
      await router.replace("/login");
      return;
    }
    await loadSecurity();
  } catch (cause) {
    securityError.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to revoke sessions.",
          });
  } finally {
    securityBusy.value = false;
  }
}

async function disableTotp() {
  const user = account.value;
  if (!user || securityBusy.value) return;
  const confirmed = await confirmWithVarlet(
    t("disable_account_totp_confirm", {
      name: user.person.name,
      defaultValue: `Disable two-factor authentication for ${user.person.name}?`,
    }),
    t("disable_account_totp", {
      defaultValue: "Disable two-factor authentication",
    }),
    t("cancel", { defaultValue: "Cancel" }),
  );
  if (!confirmed) return;
  securityBusy.value = true;
  securityError.value = "";
  securityNotice.value = "";
  try {
    await disableAccountTotp(user.person.id);
    if (security.value) {
      security.value = { ...security.value, totp_2fa_enabled: false };
    }
    securityNotice.value = t("account_totp_disabled", {
      defaultValue: "Two-factor authentication disabled.",
    });
  } catch (cause) {
    securityError.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to disable two-factor authentication.",
          });
  } finally {
    securityBusy.value = false;
  }
}

watch(
  () =>
    [account.value?.person.id, isAdmin.value, accountResolved.value] as const,
  ([personId, admin, resolved]) => {
    if (!personId || !admin || !resolved) return;
    if (personId === loadedPersonId) return;
    loadedPersonId = personId;
    void loadSecurity();
    void loadSameIpAccounts();
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  securityRequestSequence += 1;
  sameIpRequestSequence += 1;
});

async function toggleAdministrator() {
  const user = account.value;
  if (!user) return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const added = !user.local_user.admin;
    const result = await lemmyApi.addAdmin({
      person_id: user.person.id,
      added,
    });
    if (result.state !== "success") throw requestError(result);
    account.value = {
      ...user,
      local_user: { ...user.local_user, admin: added },
    };
    if (isSelf.value) updateCurrentUserSettings({ admin: added });
    void reloadCurrentRoute(router);
    notice.value = t("admin_membership_updated", {
      defaultValue: "Administrator membership updated.",
    });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to update administrator membership.",
          });
  } finally {
    busy.value = false;
  }
}

async function updateBan() {
  const user = account.value;
  if (!user || isSelf.value || user.local_user.admin) return;
  const ban = !user.banned;
  if (ban && !banReason.value.trim()) return;
  const days = Number(banDays.value);
  if (banDays.value && (!Number.isFinite(days) || days < 0)) {
    error.value = t("invalid", { defaultValue: "Invalid value" });
    return;
  }
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const result = await lemmyApi.banPerson({
      person_id: user.person.id,
      ban,
      reason: banReason.value.trim(),
      remove_or_restore_data: ban ? removeBanContent.value : true,
      expires_at:
        ban && days > 0
          ? Math.floor(Date.now() / 1000 + days * 86400)
          : undefined,
    });
    if (result.state !== "success") throw requestError(result);
    const view = result.data.person_view;
    account.value = {
      ...user,
      person: view.person,
      banned: view.banned,
      ban_expires_at: view.ban_expires_at,
    };
    banReason.value = "";
    banDays.value = "";
    removeBanContent.value = false;
    notice.value = t("saved", { defaultValue: "Saved" });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to update ban." });
  } finally {
    busy.value = false;
  }
}

async function purgeUser() {
  const user = account.value;
  if (
    !user ||
    isSelf.value ||
    user.local_user.admin ||
    !purgeReason.value.trim()
  )
    return;
  const confirmed = await confirmWithVarlet(
    t("purge_person_confirm", {
      defaultValue: `Permanently purge ${user.person.name} and their content?`,
      name: user.person.name,
    }),
    t("purge", { defaultValue: "Purge" }),
    t("cancel", { defaultValue: "Cancel" }),
  );
  if (!confirmed) return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const result = await lemmyApi.purgePerson({
      person_id: user.person.id,
      reason: purgeReason.value.trim(),
    });
    if (result.state !== "success") throw requestError(result);
    await router.replace({ path: "/admin", query: { tab: "users" } });
  } catch (cause) {
    error.value =
      cause instanceof Error ? cause.message : "Unable to purge user.";
  } finally {
    busy.value = false;
  }
}

function backToUsers() {
  void router.push({ path: "/admin", query: { tab: "users" } });
}
</script>

<style scoped>
.admin-user-detail {
  display: grid;
  gap: var(--space-4);
}
.badges {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
}
.status-badge {
  padding: 0.1rem 0.5rem;
  border-radius: var(--radius-md);
  background: var(--color-primary-container);
  color: var(--color-on-primary-container);
  font-size: var(--font-size-caption);
}
.status-badge.banned {
  background: var(--status-danger-surface);
  color: var(--status-on-danger-surface);
}
.settings-card {
  display: grid;
  gap: var(--space-4);
}
.detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: 1rem;
  margin: 0;
}
.detail-grid div {
  display: grid;
  gap: 0.2rem;
}
.detail-grid dt {
  color: var(--color-on-surface-variant);
  font-size: 0.8rem;
}
.detail-grid dd {
  margin: 0;
  overflow-wrap: anywhere;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.action-form {
  display: grid;
  gap: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--color-outline);
}
.action-form label {
  display: grid;
  gap: 0.35rem;
}
.security-section {
  display: grid;
  gap: 0.5rem;
}
.security-section h3 {
  margin: 0;
  font-size: var(--font-size-subtitle);
}
.security-table {
  width: 100%;
  border-collapse: collapse;
}
.security-table th,
.security-table td {
  padding: 0.5rem;
  border-bottom: 1px solid var(--color-outline);
  text-align: left;
  vertical-align: top;
}
.wrap-text {
  overflow-wrap: anywhere;
}
.security-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
  margin: 0;
  padding-left: 1.25rem;
}
.hint {
  margin: 0;
  color: var(--color-on-surface-variant);
}
</style>
