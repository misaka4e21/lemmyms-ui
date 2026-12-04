<template>
  <section class="page-stack" aria-labelledby="page-title">
    <header>
      <p class="eyebrow">
        {{ t("moderation", { defaultValue: "Moderation" }) }}
      </p>
      <h1 id="page-title" tabindex="-1">{{ t("pending_follows") }}</h1>
    </header>
    <label class="filter"
      >{{ t("state", { defaultValue: "State" }) }}
      <var-select
        :model-value="viewState"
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
      @change="updateCursor"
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
import { computed, ref } from "vue";
import type { PagedResponse, PendingFollowerView } from "lemmy-js-client";
import { RouterLink } from "vue-router";
import CursorPagination from "../components/CursorPagination.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { lemmyApi, requestError } from "../services/api";

const { route, data, updateQuery, updateCursor } =
  useRouteData<PagedResponse<PendingFollowerView>>();
const { t } = useLocalization();
const busyKey = ref("");
const error = ref("");
const localStates = ref<Record<string, string>>({});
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
.page-stack {
  display: grid;
  gap: 1.25rem;
  max-width: 70rem;
  margin: 0 auto;
}
.eyebrow {
  margin: 0;
  color: var(--color-on-surface-variant);
}
h1 {
  margin: 0.25rem 0 0;
}
.filter {
  display: grid;
  gap: 0.35rem;
  max-width: 18rem;
}
.request-list {
  display: grid;
  gap: 1rem;
}
.actions {
  display: flex;
  gap: 0.75rem;
}
.error {
  color: var(--color-danger, #b00020);
}
</style>
