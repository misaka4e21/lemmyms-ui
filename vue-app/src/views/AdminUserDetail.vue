<template>
  <section class="admin-user-detail" aria-labelledby="page-title">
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
      <header class="page-header">
        <p class="eyebrow">{{ account.person.name }}</p>
        <h1 id="page-title" tabindex="-1">
          {{ account.person.display_name || account.person.name }}
        </h1>
        <p class="badges">
          <span v-if="account.local_user.admin" class="status-badge">
            {{ t("admin", { defaultValue: "Administrator" }) }}
          </span>
          <span v-if="account.banned" class="status-badge banned">
            {{ t("banned", { defaultValue: "Banned" }) }}
          </span>
        </p>
      </header>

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
import { computed, ref, watch } from "vue";
import type { LocalUserView, MyUserInfo } from "lemmy-js-client";
import { RouterLink, useRouter } from "vue-router";

import SpacedVarCard from "../components/SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { objectPath } from "../services/objectPath";
import { lemmyApi, requestError } from "../services/api";
import { confirmWithVarlet } from "../services/confirmation";
import {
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

watch(
  () => data.value?.user,
  value => {
    if (value) account.value = value;
  },
  { immediate: true },
);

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
  gap: 1rem;
  max-width: 60rem;
  margin: 0 auto;
}
.page-header {
  display: grid;
  gap: 0.35rem;
}
.eyebrow {
  margin: 0;
  color: var(--color-primary);
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
}
h1 {
  margin: 0;
}
.badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0;
}
.status-badge {
  padding: 0.1rem 0.5rem;
  border-radius: 0.5rem;
  background: var(--color-primary-container, #e3f2fd);
  color: var(--color-on-primary-container, #0d47a1);
  font-size: 0.75rem;
}
.status-badge.banned {
  background: var(--color-error-container, #fee);
  color: var(--color-on-error-container, #700);
}
.settings-card {
  display: grid;
  gap: 1rem;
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
  border-top: 1px solid var(--color-outline, #8884);
}
.action-form label {
  display: grid;
  gap: 0.35rem;
}
</style>
