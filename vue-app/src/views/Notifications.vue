<template>
  <DirectoryPage rail-label="Notification settings">
    <template #header>
      <PageHeader
        :eyebrow="t('account', { defaultValue: 'Account' })"
        :title="t('notifications')"
      >
        <template #actions>
          <a
            v-if="rssUrl"
            class="rss-link"
            :href="rssUrl"
            title="RSS"
            rel="alternate"
            >RSS</a
          >
          <var-button
            v-if="hasUnread"
            type="default"
            :disabled="busy"
            @click="markAllRead"
          >
            {{ t("mark_all_as_read", { defaultValue: "Mark all as read" }) }}
          </var-button>
        </template>
      </PageHeader>
    </template>

    <template #toolbar>
      <var-segmented-buttons
        :model-value="value('type', 'all')"
        :options="types"
        :checkmark="false"
        size="small"
        @update:model-value="setQuery('type', String($event))"
      />
      <label class="unread-filter">
        <var-checkbox
          :model-value="value('unreadOnly', 'false') === 'true'"
          @update:model-value="setUnread"
        />
        {{ t("show_unread_only", { defaultValue: "Unread only" }) }}
      </label>
    </template>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="notice" class="success" role="status">{{ notice }}</p>
    <CursorPagination
      :previous="page?.prev_page"
      :next="page?.next_page"
      :loading="navigationPending"
      :error="cursorError"
      @change="updateCursor"
      @retry="retryCursor"
    >
      <SpacedVarCard v-if="!notifications.length">
        <p>
          {{
            t("no_notifications", { defaultValue: "No notifications found." })
          }}
        </p>
      </SpacedVarCard>
      <template v-else>
        <section
          v-for="group in groupedNotifications"
          :key="group.key"
          class="notification-group"
        >
          <h2>{{ group.label }}</h2>
          <var-list class="notification-list">
            <var-cell
              v-for="item in group.items"
              :key="item.notification.id"
              class="notification-row"
              :class="{ unread: !isRead(item) }"
              border
            >
              <div class="notification-content">
                <div class="notification-meta">
                  <span>{{ typeLabel(item.data.type_) }}</span>
                  <time :datetime="item.notification.published_at">
                    {{ formatDateTime(item.notification.published_at) }}
                  </time>
                  <span
                    v-if="!isRead(item)"
                    class="unread-dot"
                    aria-label="Unread"
                  />
                </div>
                <h3>
                  <RouterLink :to="itemPath(item)">{{
                    title(item)
                  }}</RouterLink>
                </h3>
                <p class="context">{{ context(item) }}</p>
                <p v-if="description(item)" class="description">
                  {{ description(item) }}
                </p>
                <div
                  v-if="item.data.type_ === 'private_message'"
                  class="message-actions"
                >
                  <template v-if="isMine(item)">
                    <var-button
                      type="default"
                      :disabled="busy"
                      @click="toggleEdit(item)"
                      >{{ t("edit", { defaultValue: "Edit" }) }}</var-button
                    >
                    <var-button
                      type="default"
                      :disabled="busy"
                      @click="deleteMessage(item)"
                      >{{ t("delete", { defaultValue: "Delete" }) }}</var-button
                    >
                    <div
                      v-if="editingId === item.data.private_message.id"
                      class="message-form"
                    >
                      <var-input
                        v-model="editDraft"
                        textarea
                        :autosize="{ minRows: 3, maxRows: 10 }"
                      />
                      <var-button
                        type="primary"
                        :disabled="busy || !editDraft.trim()"
                        @click="saveMessage(item)"
                      >
                        {{ t("save") }}
                      </var-button>
                    </div>
                  </template>
                  <template v-else>
                    <var-button
                      type="default"
                      :disabled="busy"
                      @click="reportId = item.data.private_message.id"
                      >{{ t("report", { defaultValue: "Report" }) }}</var-button
                    >
                    <div
                      v-if="reportId === item.data.private_message.id"
                      class="message-form"
                    >
                      <var-input
                        v-model="reportDraft"
                        :hint="false"
                        :placeholder="t('reason', { defaultValue: 'Reason' })"
                      />
                      <var-button
                        type="primary"
                        :disabled="busy || !reportDraft.trim()"
                        @click="reportMessage(item)"
                      >
                        {{ t("submit", { defaultValue: "Submit report" }) }}
                      </var-button>
                    </div>
                  </template>
                </div>
              </div>
              <var-button
                v-if="!isRead(item)"
                type="default"
                :disabled="busy"
                @click="markRead(item)"
              >
                {{ t("mark_as_read", { defaultValue: "Mark as read" }) }}
              </var-button>
            </var-cell>
          </var-list>
        </section>
      </template>
    </CursorPagination>

    <template #rail>
      <SpacedVarCard>
        <template #title>{{
          t("notification_settings", { defaultValue: "Notification settings" })
        }}</template>
        <p>
          {{
            t("notification_settings_hint", {
              defaultValue:
                "Choose which community and post notifications you receive.",
            })
          }}
        </p>
        <RouterLink to="/settings">{{ t("settings") }}</RouterLink>
      </SpacedVarCard>
      <SpacedVarCard v-if="unreadStats.length">
        <template #title>{{
          t("unread", { defaultValue: "Unread" })
        }}</template>
        <ul class="rail-stat-list">
          <li v-for="stat in unreadStats" :key="stat.label">
            <span>{{ stat.label }}</span>
            <var-badge :value="stat.value" max-value="99" />
          </li>
        </ul>
      </SpacedVarCard>
      <SpacedVarCard>
        <template #title>{{
          t("private_message", { defaultValue: "Private messages" })
        }}</template>
        <RouterLink
          :to="{ path: '/notifications', query: { type: 'private_message' } }"
          >{{
            t("view_all_notifications", { defaultValue: "View all" })
          }}</RouterLink
        >
      </SpacedVarCard>
    </template>
  </DirectoryPage>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import type {
  GetSiteResponse,
  MyUserInfo,
  NotificationView,
  NotificationTypeFilter,
} from "lemmy-js-client";
import { RouterLink, useRouter } from "vue-router";
import CursorPagination from "../components/CursorPagination.vue";
import DirectoryPage from "../components/layout/DirectoryPage.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import SpacedVarCard from "../components/SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { navigationPending } from "../router";
import { lemmyApi, requestError } from "../services/api";
import { objectPath } from "../services/objectPath";
import { notificationsFeedUrl } from "../services/feeds";
import { refreshUnreadCounts } from "../services/unread";

type NotificationsPage = {
  items: NotificationView[];
  prev_page?: string;
  next_page?: string;
  myUser: MyUserInfo;
  site?: GetSiteResponse;
};
const { data, route, updateQuery, updateCursor, cursorError, retryCursor } =
  useRouteData<NotificationsPage>();
const { t, formatDateTime } = useLocalization();
const router = useRouter();
const busy = ref(false);
const error = ref("");
const notice = ref("");
const readOverrides = reactive(new Map<number, boolean>());
const editingId = ref<number>();
const editDraft = ref("");
const reportId = ref<number>();
const reportDraft = ref("");
const page = computed(() => data.value);
const notifications = computed(() => page.value?.items ?? []);
watch(data, () => {
  readOverrides.clear();
  editingId.value = undefined;
  editDraft.value = "";
  reportId.value = undefined;
  reportDraft.value = "";
});
const rssUrl = computed(() =>
  notificationsFeedUrl(data.value?.myUser?.my_feed_token),
);
const hasUnread = computed(() =>
  notifications.value.some(item => !isMine(item) && !isRead(item)),
);
const types = (
  [
    "all",
    "mention",
    "reply",
    "subscribed",
    "private_message",
    "mod_action",
  ] as NotificationTypeFilter[]
).map(value => ({
  label: t(value, { defaultValue: value.replaceAll("_", " ") }),
  value,
}));
const groupedNotifications = computed(() => {
  const groups: Array<{
    key: string;
    label: string;
    items: NotificationView[];
  }> = [
    {
      key: "today",
      label: t("today", { defaultValue: "Today" }),
      items: [],
    },
    {
      key: "yesterday",
      label: t("yesterday", { defaultValue: "Yesterday" }),
      items: [],
    },
    {
      key: "earlier",
      label: t("earlier", { defaultValue: "Earlier" }),
      items: [],
    },
  ];
  const now = new Date();
  const startToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const startYesterday = startToday - 24 * 60 * 60 * 1000;
  for (const item of notifications.value) {
    const published = new Date(item.notification.published_at).getTime();
    if (published >= startToday) groups[0].items.push(item);
    else if (published >= startYesterday) groups[1].items.push(item);
    else groups[2].items.push(item);
  }
  return groups.filter(group => group.items.length);
});
const unreadStats = computed(() => {
  type NotificationDataType = NotificationView["data"]["type_"];
  const count = (type: NotificationDataType) =>
    notifications.value.filter(
      item => item.data.type_ === type && !isRead(item),
    ).length;
  return [
    { label: t("posts"), value: count("post") },
    { label: t("comments"), value: count("comment") },
    {
      label: t("private_message", { defaultValue: "Private messages" }),
      value: count("private_message"),
    },
    {
      label: t("mod_action", { defaultValue: "Moderation" }),
      value: count("mod_action"),
    },
  ].filter(stat => stat.value > 0);
});

function value(key: string, fallback: string) {
  const current = route.query[key];
  return typeof current === "string" ? current : fallback;
}
function setQuery(key: string, next: string | number | Array<string | number>) {
  if (typeof next === "string" || typeof next === "number")
    void updateQuery({ [key]: String(next) });
}
function setUnread(checked: boolean) {
  void updateQuery({
    unreadOnly: checked ? "true" : undefined,
  });
}
function isRead(item: NotificationView) {
  if (isMine(item)) return true;
  return readOverrides.get(item.notification.id) ?? item.notification.read;
}
function isMine(item: NotificationView) {
  return (
    item.data.type_ === "private_message" &&
    item.data.creator.id === page.value?.myUser.local_user_view.person.id
  );
}
function typeLabel(type: NotificationView["data"]["type_"]) {
  return t(type, { defaultValue: type.replaceAll("_", " ") });
}
function title(item: NotificationView) {
  const data = item.data;
  if (data.type_ === "post") return data.post.name;
  if (data.type_ === "comment")
    return t("reply", { defaultValue: "Comment notification" });
  if (data.type_ === "private_message")
    return t("private_message", { defaultValue: "Private message" });
  return t("mod_action", { defaultValue: "Moderation activity" });
}
function context(item: NotificationView) {
  const data = item.data;
  if (data.type_ === "post")
    return data.creator.name + " · " + data.community.title;
  if (data.type_ === "comment")
    return (
      data.creator.name + " · " + data.post.name + " · " + data.community.title
    );
  if (data.type_ === "private_message") return data.creator.name;
  return (
    data.moderator?.name ??
    t("mod_action", { defaultValue: "Moderation activity" })
  );
}
function description(item: NotificationView) {
  const data = item.data;
  if (data.type_ === "post") return data.post.body ?? "";
  if (data.type_ === "comment") return data.comment.content;
  if (data.type_ === "private_message") return data.private_message.content;
  return data.modlog.reason ?? "";
}
function itemPath(item: NotificationView) {
  const data = item.data;
  if (data.type_ === "post") return "/post/" + data.post.id;
  if (data.type_ === "comment")
    return "/post/" + data.post.id + "/" + data.comment.id;
  if (data.type_ === "private_message")
    return "/create_private_message/" + data.creator.id;
  if (data.target_post) return "/post/" + data.target_post.id;
  if (data.target_comment) return "/comment/" + data.target_comment.id;
  if (data.target_community)
    return objectPath("community", data.target_community);
  return "/modlog";
}
async function refresh() {
  await router.replace({
    path: route.path,
    query: { ...route.query, refresh: String(Date.now()) },
  });
}
async function markRead(item: NotificationView) {
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.markNotificationAsRead({
      notification_id: item.notification.id,
      read: true,
    });
    if (result.state !== "success") throw requestError(result);
    readOverrides.set(item.notification.id, true);
    await refresh();
    void refreshUnreadCounts().catch(() => undefined);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to update notification.",
          });
  } finally {
    busy.value = false;
  }
}
async function markAllRead() {
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.markAllNotificationsAsRead();
    if (result.state !== "success") throw requestError(result);
    notifications.value.forEach(item =>
      readOverrides.set(item.notification.id, true),
    );
    await refresh();
    void refreshUnreadCounts().catch(() => undefined);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to update notifications.",
          });
  } finally {
    busy.value = false;
  }
}
function toggleEdit(item: NotificationView) {
  if (item.data.type_ !== "private_message") return;
  if (editingId.value === item.data.private_message.id) {
    editingId.value = undefined;
    editDraft.value = "";
  } else {
    editingId.value = item.data.private_message.id;
    editDraft.value = item.data.private_message.content;
  }
}
async function saveMessage(item: NotificationView) {
  if (item.data.type_ !== "private_message") return;
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.editPrivateMessage({
      private_message_id: item.data.private_message.id,
      content: editDraft.value.trim(),
    });
    if (result.state !== "success") throw requestError(result);
    editingId.value = undefined;
    await refresh();
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to edit message." });
  } finally {
    busy.value = false;
  }
}
async function deleteMessage(item: NotificationView) {
  if (item.data.type_ !== "private_message") return;
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.deletePrivateMessage({
      private_message_id: item.data.private_message.id,
      deleted: true,
    });
    if (result.state !== "success") throw requestError(result);
    await refresh();
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to delete message." });
  } finally {
    busy.value = false;
  }
}
async function reportMessage(item: NotificationView) {
  if (item.data.type_ !== "private_message") return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const result = await lemmyApi.createPrivateMessageReport({
      private_message_id: item.data.private_message.id,
      reason: reportDraft.value.trim(),
    });
    if (result.state !== "success") throw requestError(result);
    reportId.value = undefined;
    reportDraft.value = "";
    notice.value = t("report_created", { defaultValue: "Report submitted." });
    void refreshUnreadCounts().catch(() => undefined);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to report message." });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.notifications-page {
  display: grid;
  gap: var(--space-5);
}
.rss-link {
  display: inline-flex;
  min-height: 2.25rem;
  align-items: center;
  padding-inline: var(--space-3);
  border: 1px solid var(--divider);
  border-radius: var(--radius-pill);
  color: var(--text-secondary);
  font-size: var(--font-size-body-2);
  font-weight: var(--weight-emphasis);
  text-decoration: none;
}
.rss-link:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}
.unread-filter {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
}
.notification-list {
  display: grid;
  gap: var(--space-2);
}
.notification-group {
  display: grid;
  gap: var(--space-2);
}
.notification-group > h2 {
  margin: var(--space-2) 0 0;
  font-size: var(--font-size-title);
  line-height: var(--line-height-title);
  font-weight: var(--weight-medium);
}
.notification-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  border: 1px solid transparent;
  padding: var(--space-3) var(--space-4);
}
.notification-row.unread {
  border-color: var(--color-primary);
  background: var(--surface-selected);
}
.notification-content {
  min-width: 0;
}
.notification-meta {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  color: var(--text-secondary);
  font-size: var(--font-size-body-2);
  line-height: var(--line-height-body-2);
}
.notification-row h3 {
  margin: 0.45rem 0;
  font-size: var(--font-size-subtitle);
  line-height: var(--line-height-subtitle);
  font-weight: var(--weight-medium);
}
.rail-stat-list {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.rail-stat-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
.context,
.description {
  margin: 0.25rem 0;
  overflow-wrap: anywhere;
}
.context {
  color: var(--text-secondary);
}
.description {
  white-space: pre-wrap;
}
.unread-dot {
  width: var(--space-2);
  height: var(--space-2);
  background: var(--color-primary);
  border-radius: 50%;
}
.error {
  color: var(--color-danger);
}
@media (max-width: 40rem) {
  .notification-row {
    align-items: start;
    flex-direction: column;
  }
}
</style>
