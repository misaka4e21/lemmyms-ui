<template>
  <section class="site-user-management" aria-labelledby="user-management-title">
    <SpacedVarCard class="settings-card">
      <template #title>
        {{ t("users", { defaultValue: "Site users" }) }}
      </template>
      <div class="user-controls">
        <label>
          {{ t("search", { defaultValue: "Search users on this page" }) }}
          <var-input
            v-model="search"
            :aria-label="t('search_users', { defaultValue: 'Search users' })"
          />
        </label>
        <label>
          {{ t("filter", { defaultValue: "User status" }) }}
          <var-select v-model="filter">
            <template #selected>{{ t(filter) }}</template>
            <var-option value="all" :label="t('all', { defaultValue: 'All' })">
              {{ t("all", { defaultValue: "All" }) }}
            </var-option>
            <var-option
              value="active"
              :label="t('active', { defaultValue: 'Active' })"
            >
              {{ t("active", { defaultValue: "Active" }) }}
            </var-option>
            <var-option
              value="banned"
              :label="t('banned', { defaultValue: 'Banned' })"
            >
              {{ t("banned", { defaultValue: "Banned" }) }}
            </var-option>
          </var-select>
        </label>
      </div>
      <p class="hint">
        {{
          t("user_search_page_hint", {
            defaultValue: "Search matches users on the current page.",
          })
        }}
      </p>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-if="notice" role="status">{{ notice }}</p>
      <p v-if="loading" role="status">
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
          <tr v-for="user in visibleUsers" :key="user.person.id">
            <td>
              <RouterLink :to="objectPath('person', user.person)">
                {{ user.person.display_name || user.person.name }}
              </RouterLink>
              <span v-if="user.banned" class="status-badge">
                {{ t("banned", { defaultValue: "Banned" }) }}
              </span>
            </td>
            <td>{{ user.local_user.email ?? "" }}</td>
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
          <tr v-if="!visibleUsers.length">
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
import { objectPath } from "../services/objectPath";
import { computed, onMounted, ref, watch } from "vue";
import type { LocalUserView, PagedResponse, PersonView } from "lemmy-js-client";
import { RouterLink } from "vue-router";

import CursorPagination from "./CursorPagination.vue";
import SpacedVarCard from "./SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { lemmyApi, requestError } from "../services/api";
import { updateCurrentUserSettings, currentUser } from "../services/session";

const props = defineProps<{ initialAdmins: PersonView[] }>();
const emit = defineEmits<{ adminsUpdated: [admins: PersonView[]] }>();
const { formatDateTime, t } = useLocalization();
const admins = ref(props.initialAdmins);
const page = ref<PagedResponse<LocalUserView>>();
const filter = ref<"all" | "active" | "banned">("all");
const search = ref("");
const cursor = ref<string>();
const loading = ref(false);
const pendingUserId = ref<number>();
const error = ref("");
const notice = ref("");

const visibleUsers = computed(() => {
  const query = search.value.trim().toLocaleLowerCase();
  return (page.value?.items ?? []).filter(user => {
    if (filter.value === "active" && user.banned) return false;
    if (filter.value === "banned" && !user.banned) return false;
    if (!query) return true;
    return [
      user.person.name,
      user.person.display_name,
      user.local_user.email,
    ].some(value => value?.toLocaleLowerCase().includes(query));
  });
});

async function fetchUsers() {
  loading.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.adminListUsers({
      banned_only: filter.value === "banned",
      page_cursor: cursor.value,
      limit: 20,
    });
    if (result.state !== "success") throw requestError(result);
    page.value = result.data;
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("load_failed", { defaultValue: "Unable to load site users." });
  } finally {
    loading.value = false;
  }
}

async function changePage(nextCursor?: string) {
  cursor.value = nextCursor;
  await fetchUsers();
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

watch(filter, async () => {
  cursor.value = undefined;
  await fetchUsers();
});

onMounted(() => void fetchUsers());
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
.user-table {
  width: 100%;
  border-collapse: collapse;
}
.user-table th,
.user-table td {
  padding: 0.65rem;
  border-bottom: 1px solid var(--color-outline, #8884);
  text-align: left;
  vertical-align: middle;
}
.status-badge {
  display: inline-block;
  margin-left: 0.4rem;
  padding: 0.1rem 0.4rem;
  border-radius: 0.5rem;
  background: var(--color-error-container, #fee);
  color: var(--color-on-error-container, #700);
  font-size: 0.75rem;
}
.admin-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
  margin: 0;
  padding-left: 1.25rem;
}
</style>
