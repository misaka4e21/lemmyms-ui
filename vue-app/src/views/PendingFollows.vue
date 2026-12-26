<template>
  <section
    class="page-stack page-shell page-shell--standard"
    aria-labelledby="page-title"
  >
    <PageHeader
      :eyebrow="t('moderation', { defaultValue: 'Moderation' })"
      :title="t('pending_follows')"
    />
    <label class="filter"
      >{{ t("state", { defaultValue: "State" }) }}
      <var-select
        :model-value="viewState"
        :hint="false"
        @update:model-value="updateQuery({ viewState: $event })"
      >
        <template #selected>{{ t(viewState) }}</template>
        <var-option value="unread" :label="t('unread')">{{
          t("unread")
        }}</var-option>
        <var-option value="all" :label="t('all')">{{ t("all") }}</var-option>
        <var-option value="denied" :label="t('denied')">{{
          t("denied")
        }}</var-option>
      </var-select>
    </label>
    <CursorPagination
      :previous="data?.prev_page"
      :next="data?.next_page"
      :loading="navigationPending"
      :error="cursorError"
      @change="updateCursor"
      @retry="retryCursor"
    >
      <div v-if="visibleItems.length" class="request-list">
        <SpacedVarCard
          v-for="item in visibleItems"
          :key="`${item.community.id}-${item.person.id}`"
        >
          <template #title
            ><RouterLink :to="objectPath('community', item.community)">{{
              item.community.title
            }}</RouterLink></template
          >
          <template #subtitle
            ><RouterLink :to="objectPath('person', item.person)">{{
              item.person.display_name || item.person.name
            }}</RouterLink
            ><span> · {{ item.person.ap_id }}</span></template
          >
          <p v-if="item.is_new_instance">
            {{
              t("new_instance_follower", {
                defaultValue: "This follower is from a new instance.",
              })
            }}
          </p>
          <template #extra>
            <span v-if="item.follow_state === 'denied'">{{ t("denied") }}</span>
            <div v-else class="actions">
              <var-button
                type="primary"
                :disabled="busyKey === keyFor(item)"
                @click="decide(item, true)"
                >{{ t("approve") }}</var-button
              ><var-button
                type="default"
                :disabled="busyKey === keyFor(item)"
                @click="decide(item, false)"
                >{{ t("deny") }}</var-button
              >
            </div>
          </template>
        </SpacedVarCard>
      </div>
      <SpacedVarCard v-else
        ><p>
          {{
            t("no_pending_follows", {
              defaultValue: "No pending follow requests.",
            })
          }}
        </p></SpacedVarCard
      >
      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </CursorPagination>
  </section>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { computed, ref, watch } from "vue";
import type { PagedResponse, PendingFollowerView } from "lemmy-js-client";
import { RouterLink } from "vue-router";
import CursorPagination from "../components/CursorPagination.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { navigationPending, reloadCurrentRoute } from "../router";
import { lemmyApi, requestError } from "../services/api";
import { refreshUnreadCounts } from "../services/unread";

const {
  route,
  router,
  data,
  updateQuery,
  updateCursor,
  cursorError,
  retryCursor,
} = useRouteData<PagedResponse<PendingFollowerView>>();
const { t } = useLocalization();
const busyKey = ref("");
const error = ref("");
const localStates = ref<Record<string, string>>({});
watch(data, () => {
  localStates.value = {};
});
const viewState = computed(() => value("viewState", "unread"));
const visibleItems = computed(() =>
  (data.value?.items ?? []).filter(item => {
    const state = localStates.value[keyFor(item)] ?? item.follow_state;
    if (viewState.value === "denied") return state === "denied";
    if (viewState.value === "unread")
      return state !== "denied" && state !== "accepted";
    return true;
  }),
);
function value(key: string, fallback: string) {
  const current = route.query[key];
  return typeof current === "string" ? current : fallback;
}
function keyFor(item: PendingFollowerView) {
  return `${item.community.id}-${item.person.id}`;
}

async function decide(item: PendingFollowerView, approve: boolean) {
  busyKey.value = keyFor(item);
  error.value = "";
  try {
    const response = await lemmyApi.approveCommunityPendingFollow({
      community_id: item.community.id,
      follower_id: item.person.id,
      approve,
    });
    if (response.state !== "success") throw requestError(response);
    localStates.value = {
      ...localStates.value,
      [keyFor(item)]: approve ? "accepted" : "denied",
    };
    void reloadCurrentRoute(router);
    void refreshUnreadCounts().catch(() => undefined);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to update this follow request.",
          });
  } finally {
    busyKey.value = "";
  }
}
</script>

<style scoped>
.filter {
  display: grid;
  gap: var(--space-2);
  max-width: 18rem;
}
.request-list {
  display: grid;
  gap: var(--space-4);
}
.actions {
  display: flex;
  gap: var(--space-3);
}
.error {
  color: var(--color-danger);
}
</style>
