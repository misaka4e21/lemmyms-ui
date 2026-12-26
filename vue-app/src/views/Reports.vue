<template>
  <section
    class="reports-page page-shell page-shell--standard"
    aria-labelledby="page-title"
  >
    <PageHeader
      :eyebrow="t('moderation', { defaultValue: 'Moderation' })"
      :title="t('reports')"
    />

    <FilterPanel>
      <LocalizedSelect
        :label="t('type', { defaultValue: 'Report type' })"
        :model-value="value('type', 'all')"
        :options="reportTypes"
        @update:model-value="setQuery('type', $event)"
      />
      <label>
        <var-checkbox
          :model-value="value('unresolved', 'true') === 'true'"
          @update:model-value="setBoolean('unresolved', $event)"
        />
        {{ t("show_unresolved_only", { defaultValue: "Unresolved only" }) }}
      </label>
      <label v-if="myUser?.local_user_view.local_user.admin">
        <var-checkbox
          :model-value="value('showCommunityRules', 'false') === 'true'"
          @update:model-value="setBoolean('showCommunityRules', $event)"
        />
        {{
          t("show_community_reports", {
            defaultValue: "Include community rule reports",
          })
        }}
      </label>
    </FilterPanel>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <CursorPagination
      :previous="data?.prev_page"
      :next="data?.next_page"
      :loading="navigationPending"
      :error="cursorError"
      @change="updateCursor"
      @retry="retryCursor"
    >
      <SpacedVarCard v-if="!reports.length && !error">
        <p>{{ t("no_reports", { defaultValue: "No reports found." }) }}</p>
      </SpacedVarCard>
      <SpacedVarCard
        v-for="item in reports"
        :key="reportKey(item)"
        class="report-card"
      >
        <template #title>
          <RouterLink :to="targetPath(item)">{{
            reportTitle(item)
          }}</RouterLink>
        </template>
        <template #subtitle>
          {{ item.creator.name }} · {{ communityName(item) }} ·
          {{ formatDateTime(reportCreated(item)) }}
        </template>
        <p class="reason">{{ reportReason(item) }}</p>
        <p class="content">{{ reportContent(item) }}</p>
        <p v-if="reportResolved(item)" class="resolved">
          {{
            t("resolved_by", { defaultValue: "Resolved by" }).replace(
              /<\/?\d+>/g,
              "",
            )
          }}
          {{
            reportResolver(item) || t("unknown", { defaultValue: "unknown" })
          }}
        </p>
        <template #extra>
          <div v-if="canModerate(item)" class="moderation-actions">
            <var-input
              v-model="reasons[reportKey(item)]"
              :hint="false"
              :placeholder="t('reason', { defaultValue: 'Moderation reason' })"
              :disabled="busy.has(reportKey(item))"
            />
            <var-input
              v-model="banDays[reportKey(item)]"
              type="number"
              min="0"
              :hint="false"
              :placeholder="
                t('duration_days', {
                  defaultValue: 'Ban duration in days (optional)',
                })
              "
              :disabled="busy.has(reportKey(item))"
            />
            <template v-if="item.type_ === 'post' || item.type_ === 'comment'">
              <var-button
                type="danger"
                :disabled="busy.has(reportKey(item))"
                @click="toggleRemoval(item)"
              >
                {{
                  isRemoved(item)
                    ? t("restore", { defaultValue: "Restore" })
                    : t("remove")
                }}
              </var-button>
              <var-button
                type="default"
                :disabled="busy.has(reportKey(item))"
                @click="toggleCommunityBan(item)"
              >
                {{
                  isCommunityBanned(item)
                    ? t("unban_from_community", {
                        defaultValue: "Unban from community",
                      })
                    : t("ban_from_community", {
                        defaultValue: "Ban from community",
                      })
                }}
              </var-button>
            </template>
            <var-button
              v-else-if="item.type_ === 'community'"
              type="danger"
              :disabled="busy.has(reportKey(item))"
              @click="toggleCommunityRemoval(item)"
            >
              {{
                isRemoved(item)
                  ? t("restore", { defaultValue: "Restore" })
                  : t("remove")
              }}
            </var-button>
            <var-button
              v-if="myUser?.local_user_view.local_user.admin"
              type="default"
              :disabled="busy.has(reportKey(item))"
              @click="toggleSiteBan(item)"
            >
              {{
                isSiteBanned(item)
                  ? t("unban", { defaultValue: "Unban account" })
                  : t("ban", { defaultValue: "Ban account" })
              }}
            </var-button>
          </div>
          <var-button
            v-if="canModerate(item)"
            type="default"
            :disabled="busy.has(reportKey(item))"
            @click="toggleResolution(item)"
          >
            {{
              reportResolved(item)
                ? t("reopen_report", { defaultValue: "Reopen report" })
                : t("resolve_report", { defaultValue: "Resolve report" })
            }}
          </var-button>
        </template>
      </SpacedVarCard>
    </CursorPagination>
  </section>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { computed, reactive, ref, watch } from "vue";
import type { ReportCombinedView } from "lemmy-js-client";
import type { MyUserInfo } from "lemmy-js-client";
import { RouterLink } from "vue-router";
import CursorPagination from "../components/CursorPagination.vue";
import FilterPanel from "../components/layout/FilterPanel.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { navigationPending, reloadCurrentRoute } from "../router";
import { lemmyApi, requestError } from "../services/api";
import { refreshUnreadCounts } from "../services/unread";

type ReportPage = {
  items: ReportCombinedView[];
  prev_page?: string;
  next_page?: string;
  myUser?: MyUserInfo;
};
const {
  route,
  router,
  data,
  updateQuery,
  updateCursor,
  cursorError,
  retryCursor,
} = useRouteData<ReportPage>();
const { t, formatDateTime } = useLocalization();
const error = ref("");
const busy = reactive(new Set<string>());
const resolutionOverrides = reactive(new Map<string, boolean>());
const removalOverrides = reactive(new Map<string, boolean>());
const communityBanOverrides = reactive(new Map<string, boolean>());
const siteBanOverrides = reactive(new Map<string, boolean>());
const reasons = reactive<Record<string, string>>({});
const banDays = reactive<Record<string, string>>({});
const reports = computed(() => data.value?.items ?? []);
const myUser = computed(() => data.value?.myUser);
watch(data, () => {
  resolutionOverrides.clear();
  removalOverrides.clear();
  communityBanOverrides.clear();
  siteBanOverrides.clear();
});
const reportTypes = [
  ["all", "all"],
  ["posts", "posts"],
  ["comments", "comments"],
  ["private_messages", "messages"],
  ["communities", "communities"],
].map(([value, key]) => ({ label: t(key, { defaultValue: key }), value }));

function value(key: string, fallback: string) {
  const current = route.query[key];
  return typeof current === "string" ? current : fallback;
}
function setQuery(key: string, next: string | number | Array<string | number>) {
  if (typeof next === "string" || typeof next === "number")
    void updateQuery({ [key]: String(next) });
}
function setBoolean(key: string, checked: boolean) {
  void updateQuery({
    [key]: checked ? "true" : "false",
  });
}
function reportKey(item: ReportCombinedView) {
  switch (item.type_) {
    case "post":
      return `${item.type_}-${item.post_report.id}`;
    case "comment":
      return `${item.type_}-${item.comment_report.id}`;
    case "private_message":
      return `${item.type_}-${item.private_message_report.id}`;
    case "community":
      return `${item.type_}-${item.community_report.id}`;
  }
}
function reportResolved(item: ReportCombinedView) {
  const override = resolutionOverrides.get(reportKey(item));
  if (override !== undefined) return override;
  switch (item.type_) {
    case "post":
      return item.post_report.resolved;
    case "comment":
      return item.comment_report.resolved;
    case "private_message":
      return item.private_message_report.resolved;
    case "community":
      return item.community_report.resolved;
  }
}
function isRemoved(item: ReportCombinedView) {
  const override = removalOverrides.get(reportKey(item));
  if (override !== undefined) return override;
  if (item.type_ === "post") return item.post.removed;
  if (item.type_ === "comment") return item.comment.removed;
  if (item.type_ === "community")
    return item.community.local_removed || item.community.removed;
  return false;
}
function canModerate(item: ReportCombinedView) {
  if (myUser.value?.local_user_view.local_user.admin) return true;
  if (item.type_ === "private_message") return false;
  return Boolean(
    myUser.value?.moderates.some(
      moderator => moderator.community.id === item.community.id,
    ),
  );
}
function isCommunityBanned(item: ReportCombinedView) {
  if (item.type_ !== "post" && item.type_ !== "comment") return false;
  return (
    communityBanOverrides.get(reportKey(item)) ??
    item.creator_banned_from_community
  );
}
function isSiteBanned(item: ReportCombinedView) {
  if (item.type_ === "community") return false;
  return siteBanOverrides.get(reportKey(item)) ?? item.creator_banned;
}
function reportedAccount(item: ReportCombinedView) {
  switch (item.type_) {
    case "post":
      return item.post_creator;
    case "comment":
      return item.comment_creator;
    case "private_message":
      return item.private_message_creator;
    case "community":
      return undefined;
  }
}
function banExpiry(key: string) {
  const days = Number(banDays[key]);
  return Number.isFinite(days) && days > 0
    ? Math.floor(Date.now() / 1000) + Math.floor(days * 86400)
    : undefined;
}
function reportTitle(item: ReportCombinedView) {
  switch (item.type_) {
    case "post":
      return item.post.name;
    case "comment":
      return item.post.name;
    case "private_message":
      return t("private_message", { defaultValue: "Private message" });
    case "community":
      return item.community.title;
  }
}
function targetPath(item: ReportCombinedView) {
  switch (item.type_) {
    case "post":
      return `/post/${item.post.id}`;
    case "comment":
      return `/post/${item.post.id}/${item.comment.id}`;
    case "private_message":
      return `/create_private_message/${item.creator.id}`;
    case "community":
      return objectPath("community", item.community);
  }
}
function communityName(item: ReportCombinedView) {
  return item.type_ === "private_message" ? "" : item.community.name;
}
function reportReason(item: ReportCombinedView) {
  switch (item.type_) {
    case "post":
      return item.post_report.reason;
    case "comment":
      return item.comment_report.reason;
    case "private_message":
      return item.private_message_report.reason;
    case "community":
      return item.community_report.reason;
  }
}
function reportContent(item: ReportCombinedView) {
  switch (item.type_) {
    case "post":
      return item.post.body ?? item.post.url ?? "";
    case "comment":
      return item.comment.content;
    case "private_message":
      return item.private_message.content;
    case "community":
      return item.community_report.original_community_summary ?? "";
  }
}
function reportCreated(item: ReportCombinedView) {
  switch (item.type_) {
    case "post":
      return item.post_report.published_at;
    case "comment":
      return item.comment_report.published_at;
    case "private_message":
      return item.private_message_report.published_at;
    case "community":
      return item.community_report.published_at;
  }
}
function reportResolver(item: ReportCombinedView) {
  switch (item.type_) {
    case "post":
      return item.resolver?.name;
    case "comment":
      return item.resolver?.name;
    case "private_message":
      return item.resolver?.name;
    case "community":
      return item.resolver?.name;
  }
}
async function toggleResolution(item: ReportCombinedView) {
  const key = reportKey(item);
  const resolved = !reportResolved(item);
  busy.add(key);
  error.value = "";
  try {
    let result;
    switch (item.type_) {
      case "post":
        result = await lemmyApi.resolvePostReport({
          report_id: item.post_report.id,
          resolved,
          conclusion: reasons[reportKey(item)]?.trim() || undefined,
        });
        break;
      case "comment":
        result = await lemmyApi.resolveCommentReport({
          report_id: item.comment_report.id,
          resolved,
          conclusion: reasons[reportKey(item)]?.trim() || undefined,
        });
        break;
      case "private_message":
        result = await lemmyApi.resolvePrivateMessageReport({
          report_id: item.private_message_report.id,
          resolved,
          conclusion: reasons[reportKey(item)]?.trim() || undefined,
        });
        break;
      case "community":
        result = await lemmyApi.resolveCommunityReport({
          report_id: item.community_report.id,
          resolved,
          conclusion: reasons[reportKey(item)]?.trim() || undefined,
        });
        break;
    }
    if (result.state !== "success") throw requestError(result);
    resolutionOverrides.set(key, resolved);
    void reloadCurrentRoute(router);
    void refreshUnreadCounts().catch(() => undefined);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to update the report." });
  } finally {
    busy.delete(key);
  }
}
async function toggleRemoval(
  item:
    | Extract<ReportCombinedView, { type_: "post" }>
    | Extract<ReportCombinedView, { type_: "comment" }>,
) {
  const key = reportKey(item);
  const removed = !isRemoved(item);
  busy.add(key);
  error.value = "";
  try {
    const reason =
      reasons[key]?.trim() ||
      t("removed_by_moderator", { defaultValue: "Moderation action" });
    const result =
      item.type_ === "post"
        ? await lemmyApi.removePost({ post_id: item.post.id, removed, reason })
        : await lemmyApi.removeComment({
            comment_id: item.comment.id,
            removed,
            reason,
          });
    if (result.state !== "success") throw requestError(result);
    removalOverrides.set(key, removed);
    void reloadCurrentRoute(router);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to update the reported content.",
          });
  } finally {
    busy.delete(key);
  }
}
async function toggleCommunityRemoval(
  item: Extract<ReportCombinedView, { type_: "community" }>,
) {
  const key = reportKey(item);
  const removed = !isRemoved(item);
  busy.add(key);
  error.value = "";
  try {
    const result = await lemmyApi.removeCommunity({
      community_id: item.community.id,
      removed,
      reason:
        reasons[key]?.trim() ||
        t("removed_by_moderator", { defaultValue: "Moderation action" }),
    });
    if (result.state !== "success") throw requestError(result);
    removalOverrides.set(key, removed);
    void reloadCurrentRoute(router);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to update the community.",
          });
  } finally {
    busy.delete(key);
  }
}
async function toggleCommunityBan(
  item:
    | Extract<ReportCombinedView, { type_: "post" }>
    | Extract<ReportCombinedView, { type_: "comment" }>,
) {
  const key = reportKey(item);
  const reason = reasons[key]?.trim();
  if (!reason) {
    error.value = t("reason_required", {
      defaultValue: "Enter a reason for this moderation action.",
    });
    return;
  }
  busy.add(key);
  error.value = "";
  const ban = !isCommunityBanned(item);
  try {
    const result = await lemmyApi.banFromCommunity({
      community_id: item.community.id,
      person_id:
        item.type_ === "post" ? item.post_creator.id : item.comment_creator.id,
      ban,
      reason,
      expires_at: ban ? banExpiry(key) : undefined,
    });
    if (result.state !== "success") throw requestError(result);
    communityBanOverrides.set(key, ban);
    void reloadCurrentRoute(router);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to update the community ban.",
          });
  } finally {
    busy.delete(key);
  }
}
async function toggleSiteBan(item: ReportCombinedView) {
  const key = reportKey(item);
  const person = reportedAccount(item);
  const reason = reasons[key]?.trim();
  if (!person) return;
  if (!reason) {
    error.value = t("reason_required", {
      defaultValue: "Enter a reason for this moderation action.",
    });
    return;
  }
  busy.add(key);
  error.value = "";
  const ban = !isSiteBanned(item);
  try {
    const result = await lemmyApi.banPerson({
      person_id: person.id,
      ban,
      reason,
      expires_at: ban ? banExpiry(key) : undefined,
    });
    if (result.state !== "success") throw requestError(result);
    siteBanOverrides.set(key, ban);
    void reloadCurrentRoute(router);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to update the account ban.",
          });
  } finally {
    busy.delete(key);
  }
}
</script>

<style scoped>
.reports-page {
  display: grid;
  gap: var(--space-5);
}
.resolved {
  color: var(--text-secondary);
}
.filter-panel__content label {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.report-card {
  overflow-wrap: anywhere;
}
.moderation-actions {
  display: flex;
  gap: var(--space-3);
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 0.75rem;
}
.moderation-actions :deep(.var-input) {
  flex: 1 1 15rem;
}
.reason {
  font-weight: var(--weight-emphasis);
}
.content {
  white-space: pre-wrap;
}
.error {
  color: var(--color-danger);
}
</style>
