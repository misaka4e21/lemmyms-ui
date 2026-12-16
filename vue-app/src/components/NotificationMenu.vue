<template>
  <var-menu
    ref="menu"
    class="notification-menu"
    trigger="click"
    placement="bottom-end"
    :offset-y="8"
    popover-class="notification-menu-popover"
    @open="loadPreview"
  >
    <TopbarIconButton :label="t('notifications')">
      <var-badge
        class="unread-count"
        :value="unreadCount"
        :hidden="unreadCount === 0"
        max-value="99"
      >
        <var-icon aria-hidden="true" name="bell-outline" />
      </var-badge>
    </TopbarIconButton>

    <template #menu>
      <section
        class="notification-preview"
        :aria-label="t('notifications')"
        aria-live="polite"
      >
        <header class="notification-preview-header">
          <strong>{{ t("notifications") }}</strong>
          <var-button type="primary" text @click="viewAll">
            {{ t("view_all_notifications", { defaultValue: "View all" }) }}
          </var-button>
        </header>

        <div v-if="loading" class="notification-preview-state">
          <var-loading type="circle" />
        </div>
        <p v-else-if="error" class="notification-preview-state" role="alert">
          {{ error }}
        </p>
        <p v-else-if="!notifications.length" class="notification-preview-state">
          {{
            t("no_notifications", { defaultValue: "No notifications found." })
          }}
        </p>
        <var-list v-else class="notification-preview-list">
          <RouterLink
            v-for="item in notifications"
            :key="item.notification.id"
            class="notification-preview-link"
            :to="itemPath(item)"
            @click="closeMenu"
          >
            <var-cell
              class="notification-preview-cell"
              :title="title(item)"
              :description="context(item)"
              border
            >
              <template #extra>
                <var-badge
                  v-if="!item.notification.read"
                  class="notification-preview-unread"
                  dot
                  type="primary"
                />
                <time :datetime="item.notification.published_at">
                  {{ formatDateTime(item.notification.published_at) }}
                </time>
              </template>
            </var-cell>
          </RouterLink>
        </var-list>
      </section>
    </template>
  </var-menu>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { ref, watch } from "vue";
import type { NotificationView } from "lemmy-js-client";
import { RouterLink, useRouter } from "vue-router";
import { useLocalization } from "../composables/useLocalization";
import TopbarIconButton from "./layout/TopbarIconButton.vue";
import { lemmyApi, requestError } from "../services/api";
import { currentUser } from "../services/session";

defineProps<{ unreadCount: number }>();

const { t, formatDateTime } = useLocalization();
const router = useRouter();
const menu = ref<{ close: () => void }>();
const notifications = ref<NotificationView[]>([]);
const loading = ref(false);
const error = ref("");

watch(
  () => currentUser.value?.local_user_view.person.id,
  () => {
    notifications.value = [];
    error.value = "";
  },
);

async function loadPreview() {
  loading.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.listNotifications({
      type_: "all",
      unread_only: false,
      limit: 5,
    });
    if (result.state !== "success") throw requestError(result);
    notifications.value = result.data.items;
  } catch (cause) {
    notifications.value = [];
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to load notifications." });
  } finally {
    loading.value = false;
  }
}

function title(item: NotificationView) {
  const data = item.data;
  if (data.type_ === "post") return data.post.name;
  if (data.type_ === "comment") return t("reply", { defaultValue: "Reply" });
  if (data.type_ === "private_message")
    return t("private_message", { defaultValue: "Private message" });
  return t("mod_action", { defaultValue: "Moderation activity" });
}

function context(item: NotificationView) {
  const data = item.data;
  if (data.type_ === "post")
    return `${data.creator.name} · ${data.community.title}`;
  if (data.type_ === "comment")
    return `${data.creator.name} · ${data.post.name}`;
  if (data.type_ === "private_message") return data.creator.name;
  return (
    data.moderator?.name ??
    t("mod_action", { defaultValue: "Moderation activity" })
  );
}

function itemPath(item: NotificationView) {
  const data = item.data;
  if (data.type_ === "post") return `/post/${data.post.id}`;
  if (data.type_ === "comment")
    return `/post/${data.post.id}/${data.comment.id}`;
  if (data.type_ === "private_message")
    return `/create_private_message/${data.creator.id}`;
  if (data.target_post) return `/post/${data.target_post.id}`;
  if (data.target_comment) return `/comment/${data.target_comment.id}`;
  if (data.target_community)
    return objectPath("community", data.target_community);
  return "/modlog";
}

function closeMenu() {
  menu.value?.close();
}

function viewAll() {
  closeMenu();
  void router.push("/notifications");
}
</script>

<style>
.notification-menu-popover {
  width: min(24rem, calc(100vw - 1.5rem));
  max-height: min(32rem, calc(100vh - 5rem));
  overflow: auto;
}

.notification-preview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.5rem 0.75rem;
}

.notification-preview-state {
  margin: 0;
  padding: 1.25rem 1rem;
  color: var(--color-on-surface-variant, #666);
  text-align: center;
}

.notification-preview-list {
  max-height: min(24rem, calc(100vh - 10rem));
  overflow: auto;
}

.notification-preview-link {
  display: block;
  color: inherit;
  text-decoration: none;
}

.notification-preview-cell {
  min-width: 0;
}

.notification-preview-cell .var-cell__extra {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-on-surface-variant, #666);
  font-size: 0.75rem;
}

.notification-preview-cell .var-cell__description {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
