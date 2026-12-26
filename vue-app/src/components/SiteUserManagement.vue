<template>
  <section class="site-user-management" aria-labelledby="user-management-title">
    <SpacedVarCard class="settings-card">
      <template #title>
        {{ t("users", { defaultValue: "Site users" }) }}
      </template>
      <template #extra>
        <var-button
          type="default"
          size="small"
          :aria-pressed="showEmails"
          @click="showEmails = !showEmails"
        >
          {{
            showEmails
              ? t("hide_emails", { defaultValue: "Hide emails" })
              : t("show_emails", { defaultValue: "Show emails" })
          }}
        </var-button>
      </template>
      <div class="user-controls">
        <label>
          {{
            t("search_all_site_users", {
              defaultValue: "Search all site users",
            })
          }}
          <var-input
            v-model="search"
            :aria-label="t('search_users', { defaultValue: 'Search users' })"
            @keydown.enter.prevent="runSearch"
          />
        </label>
        <label>
          {{ t("login_ip_filter", { defaultValue: "Login IP or CIDR" }) }}
          <var-input
            v-model="loginIp"
            class="user-login-ip"
            :aria-label="
              t('login_ip_filter', { defaultValue: 'Login IP or CIDR' })
            "
            @keydown.enter.prevent="runSearch"
          />
        </label>
        <label>
          {{
            t("registration_ip_filter", {
              defaultValue: "Registration IP or CIDR",
            })
          }}
          <var-input
            v-model="registrationIp"
            class="user-registration-ip"
            :aria-label="
              t('registration_ip_filter', {
                defaultValue: 'Registration IP or CIDR',
              })
            "
            @keydown.enter.prevent="runSearch"
          />
        </label>
        <label>
          {{ t("filter", { defaultValue: "User status" }) }}
          <var-select v-model="filter" class="user-status-select">
            <template #selected>{{ t(filter) }}</template>
            <var-option value="all" :label="t('all', { defaultValue: 'All' })">
              {{ t("all", { defaultValue: "All" }) }}
            </var-option>
            <var-option
              value="banned"
              :label="t('banned', { defaultValue: 'Banned' })"
            >
              {{ t("banned", { defaultValue: "Banned" }) }}
            </var-option>
          </var-select>
        </label>
        <label>
          {{ t("sort", { defaultValue: "Sort order" }) }}
          <var-select v-model="sort" class="user-sort-select">
            <template #selected>{{ sortLabel }}</template>
            <var-option
              value="new"
              :label="t('newest', { defaultValue: 'Newest' })"
            >
              {{ t("newest", { defaultValue: "Newest" }) }}
            </var-option>
            <var-option
              value="old"
              :label="t('oldest', { defaultValue: 'Oldest' })"
            >
              {{ t("oldest", { defaultValue: "Oldest" }) }}
            </var-option>
          </var-select>
        </label>
      </div>
      <p class="hint">
        {{
          t("user_search_site_hint", {
            defaultValue:
              "Search matches usernames and email addresses across the whole site.",
          })
        }}
      </p>
      <div v-if="sameIpPersonId" class="active-filter">
        <span>
          {{
            t("same_ip_filter_active", {
              name: sameIpName,
              defaultValue: `Accounts sharing a login address with ${sameIpName}`,
            })
          }}
        </span>
        <var-button type="default" size="small" @click="clearSameIpFilter">
          {{ t("clear", { defaultValue: "Clear" }) }}
        </var-button>
      </div>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-if="notice" role="status">{{ notice }}</p>
      <p v-if="loading && !page" role="status">
        {{ t("loading", { defaultValue: "Loading users…" }) }}
      </p>
      <table v-else class="user-table">
        <thead>
          <tr>
            <th scope="col">
              {{ t("username", { defaultValue: "Username" }) }}
            </th>
            <th scope="col">{{ t("email", { defaultValue: "Email" }) }}</th>
            <th scope="col">
              {{ t("registered_date_title", { defaultValue: "Joined" }) }}
            </th>
            <th scope="col">{{ t("posts", { defaultValue: "Posts" }) }}</th>
            <th scope="col">
              {{ t("comments", { defaultValue: "Comments" }) }}
            </th>
            <th scope="col">
              {{ t("admin", { defaultValue: "Administrator" }) }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.person.id">
            <td>
              <RouterLink
                :to="{
                  name: 'admin-user',
                  params: { person_id: user.person.id },
                }"
              >
                {{ user.person.name }}
              </RouterLink>
              <span v-if="user.banned" class="status-badge">
                {{ t("banned", { defaultValue: "Banned" }) }}
              </span>
            </td>
            <td>{{ showEmails ? (user.local_user.email ?? "") : "" }}</td>
            <td>{{ formatDateTime(user.person.published_at) }}</td>
            <td>{{ user.person.post_count }}</td>
            <td>{{ user.person.comment_count }}</td>
            <td>
              <var-button
                type="default"
                :disabled="pendingUserId !== undefined || user.banned"
                @click="setAdministrator(user)"
              >
                {{
                  user.local_user.admin
                    ? t("remove_admin", { defaultValue: "Remove admin" })
                    : t("make_admin", { defaultValue: "Make admin" })
                }}
              </var-button>
            </td>
          </tr>
          <tr v-if="!users.length">
            <td colspan="6">
              {{ t("no_users_found", { defaultValue: "No users found." }) }}
            </td>
          </tr>
        </tbody>
      </table>
      <CursorPagination
        :previous="page?.prev_page"
        :next="page?.next_page"
        @change="changePage"
      />
    </SpacedVarCard>

    <SpacedVarCard class="settings-card">
      <template #title>
        {{ t("admins", { defaultValue: "Administrators" }) }}
      </template>
      <div v-if="isCurrentAdmin" class="leave-admin">
        <var-button
          type="danger"
          :disabled="leavingAdmin"
          @click="leaveAdminTeam"
        >
          {{ t("leave_admin_team", { defaultValue: "Leave admin team" }) }}
        </var-button>
      </div>
      <ul class="admin-list">
        <li v-for="admin in admins" :key="admin.person.id">
          <RouterLink :to="objectPath('person', admin.person)">
            {{ admin.person.display_name || admin.person.name }}
          </RouterLink>
        </li>
      </ul>
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type {
  LocalUserSortType,
  LocalUserView,
  PagedResponse,
  PersonView,
} from "lemmy-js-client";
import { RouterLink, useRoute, useRouter } from "vue-router";

import CursorPagination from "./CursorPagination.vue";
import SpacedVarCard from "./SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { objectPath } from "../services/objectPath";
import { lemmyApi, requestError } from "../services/api";
import type { AdminListUsersRequest } from "../services/adminSecurity";
import { confirmWithVarlet } from "../services/confirmation";
import { updateCurrentUserSettings, currentUser } from "../services/session";

const props = defineProps<{ initialAdmins: PersonView[] }>();
const emit = defineEmits<{ adminsUpdated: [admins: PersonView[]] }>();
const { formatDateTime, t } = useLocalization();
const route = useRoute();
const router = useRouter();
const admins = ref(props.initialAdmins);
const page = ref<PagedResponse<LocalUserView>>();
const filter = ref<"all" | "banned">("all");
const sort = ref<LocalUserSortType>("new");
const search = ref("");
const loginIp = ref("");
const registrationIp = ref("");
const sameIpPersonId = ref<number>();
const sameIpName = ref("");
const loading = ref(false);
const pendingUserId = ref<number>();
const leavingAdmin = ref(false);
const error = ref("");
const notice = ref("");
const showEmails = ref(false);
let searchTimer: ReturnType<typeof setTimeout> | undefined;
let requestSequence = 0;

const users = computed(() => page.value?.items ?? []);
const isCurrentAdmin = computed(
  () => currentUser.value?.local_user_view.local_user.admin === true,
);
const sortLabel = computed(() =>
  sort.value === "old"
    ? t("oldest", { defaultValue: "Oldest" })
    : t("newest", { defaultValue: "Newest" }),
);

function clearSearchTimer() {
  if (searchTimer !== undefined) {
    clearTimeout(searchTimer);
    searchTimer = undefined;
  }
}

function scheduleSearch() {
  clearSearchTimer();
  searchTimer = setTimeout(() => {
    void fetchUsers();
  }, 300);
}

function runSearch() {
  clearSearchTimer();
  void fetchUsers();
}

function applySameIpQuery() {
  const value = route.query.same_ip_person_id;
  const personId = typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(personId) || personId <= 0) {
    sameIpPersonId.value = undefined;
    sameIpName.value = "";
    return;
  }
  sameIpPersonId.value = personId;
  sameIpName.value =
    typeof route.query.same_ip_name === "string" &&
    route.query.same_ip_name.trim()
      ? route.query.same_ip_name
      : `#${personId}`;
}

async function clearSameIpFilter() {
  const query = { ...route.query };
  delete query.same_ip_person_id;
  delete query.same_ip_name;
  delete query.cursor;
  await router.replace({ path: route.path, query });
}

async function fetchUsers(pageCursor?: string) {
  const sequence = ++requestSequence;
  loading.value = true;
  error.value = "";
  try {
    const request: AdminListUsersRequest = {
      search_term: search.value.trim() || undefined,
      banned_only: filter.value === "banned",
      ...(loginIp.value.trim() ? { ip: loginIp.value.trim() } : {}),
      ...(registrationIp.value.trim()
        ? { registration_ip: registrationIp.value.trim() }
        : {}),
      ...(sameIpPersonId.value
        ? { same_ip_person_id: sameIpPersonId.value }
        : {}),
      sort: sort.value,
      page_cursor: pageCursor,
      limit: 20,
    };
    const result = await lemmyApi.adminListUsers(request);
    if (sequence !== requestSequence) return;
    if (result.state !== "success") throw requestError(result);
    page.value = result.data;
  } catch (cause) {
    if (sequence !== requestSequence) return;
    error.value =
      cause instanceof Error
        ? cause.message
        : t("load_failed", { defaultValue: "Unable to load site users." });
  } finally {
    if (sequence === requestSequence) loading.value = false;
  }
}

async function changePage(nextCursor?: string) {
  clearSearchTimer();
  await fetchUsers(nextCursor);
}

async function setAdministrator(user: LocalUserView) {
  pendingUserId.value = user.person.id;
  error.value = "";
  notice.value = "";
  try {
    const added = !user.local_user.admin;
    const result = await lemmyApi.addAdmin({
      person_id: user.person.id,
      added,
    });
    if (result.state !== "success") throw requestError(result);
    admins.value = result.data.admins;
    emit("adminsUpdated", admins.value);
    page.value = page.value
      ? {
          ...page.value,
          items: page.value.items.map(item =>
            item.person.id === user.person.id
              ? {
                  ...item,
                  local_user: { ...item.local_user, admin: added },
                }
              : item,
          ),
        }
      : page.value;
    if (currentUser.value?.local_user_view.person.id === user.person.id)
      updateCurrentUserSettings({ admin: added });
    notice.value = t("saved", {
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
    pendingUserId.value = undefined;
  }
}

async function leaveAdminTeam() {
  const personId = currentUser.value?.local_user_view.person.id;
  if (!personId || leavingAdmin.value) return;
  const confirmed = await confirmWithVarlet(
    t("leave_admin_team_confirmation", {
      defaultValue: "Leave the site administrator team?",
    }),
    t("leave_admin_team", { defaultValue: "Leave admin team" }),
    t("cancel"),
  );
  if (!confirmed) return;
  leavingAdmin.value = true;
  error.value = "";
  notice.value = "";
  try {
    const result = await lemmyApi.addAdmin({ person_id: personId, added: false });
    if (result.state !== "success") throw requestError(result);
    updateCurrentUserSettings({ admin: false });
    admins.value = result.data.admins;
    emit("adminsUpdated", admins.value);
    notice.value = t("left_admin_team", {
      defaultValue: "You left the administrator team.",
    });
    await router.replace("/");
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to leave the administrator team.",
          });
  } finally {
    leavingAdmin.value = false;
  }
}

watch([search, loginIp, registrationIp], scheduleSearch);
watch([filter, sort], () => {
  clearSearchTimer();
  void fetchUsers();
});
watch(
  () => [route.query.same_ip_person_id, route.query.same_ip_name],
  () => {
    applySameIpQuery();
    clearSearchTimer();
    void fetchUsers();
  },
);

onMounted(() => {
  applySameIpQuery();
  void fetchUsers();
});
onBeforeUnmount(() => {
  clearSearchTimer();
  requestSequence += 1;
});
</script>

<style scoped>
.site-user-management {
  display: grid;
  gap: 1rem;
}
.settings-card {
  display: grid;
  gap: 1rem;
  overflow: auto;
}
.user-controls {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: 1rem;
}
.user-controls label {
  display: grid;
  gap: 0.35rem;
}
.hint {
  margin: 0;
  color: var(--color-on-surface-variant);
  font-size: 0.9rem;
}
.active-filter {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius-sm);
  background: var(--surface-panel);
}
.user-table {
  width: 100%;
  border-collapse: collapse;
}
.user-table th,
.user-table td {
  padding: 0.65rem;
  border-bottom: 1px solid var(--color-outline);
  text-align: left;
  vertical-align: middle;
}
.status-badge {
  display: inline-block;
  margin-left: 0.4rem;
  padding: 0.1rem 0.4rem;
  border-radius: var(--radius-md);
  background: var(--status-danger-surface);
  color: var(--status-on-danger-surface);
  font-size: 0.75rem;
}
.admin-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
  margin: 0;
  padding-left: 1.25rem;
}
.leave-admin {
  display: flex;
  justify-content: flex-end;
}
</style>
