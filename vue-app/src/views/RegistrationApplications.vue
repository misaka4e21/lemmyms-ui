<template>
  <section
    class="applications-page page-stack page-shell page-shell--standard"
    aria-labelledby="page-title"
  >
    <PageHeader
      :eyebrow="t('admin', { defaultValue: 'Administration' })"
      :title="t('registration_applications')"
    />
    <p v-if="!isAdmin" class="error" role="alert">
      {{
        t("not_a_site_admin", {
          defaultValue: "Administrator access is required.",
        })
      }}
    </p>
    <template v-else>
      <LocalizedSelect
        :label="t('view', { defaultValue: 'Applications' })"
        :model-value="view"
        :options="viewOptions"
        @update:model-value="setView"
      />
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <CursorPagination
        :previous="data?.prev_page"
        :next="data?.next_page"
        :loading="navigationPending"
        :error="cursorError"
        @change="updateCursor"
        @retry="retryCursor"
      >
        <SpacedVarCard v-if="!applications.length && !error">
          <p>
            {{
              t("no_applications", { defaultValue: "No applications found." })
            }}
          </p>
        </SpacedVarCard>
        <SpacedVarCard
          v-for="application in applications"
          :key="application.registration_application.id"
          class="application-card"
        >
          <template #title>
            <RouterLink :to="objectPath('person', application.creator)">
              {{ application.creator.display_name || application.creator.name }}
            </RouterLink>
          </template>
          <template #subtitle>
            <time :datetime="application.registration_application.published_at">
              {{
                formatDateTime(
                  application.registration_application.published_at,
                )
              }}
            </time>
            <span v-if="application.admin">
              · {{ application.admin.name }}</span
            >
          </template>
          <p class="answer">
            {{ application.registration_application.answer }}
          </p>
          <p
            v-if="application.registration_application.deny_reason"
            class="muted"
          >
            {{ application.registration_application.deny_reason }}
          </p>
          <template
            v-if="!application.creator_local_user.accepted_application"
            #extra
          >
            <var-input
              v-model="denyReasons[application.registration_application.id]"
              :hint="false"
              :placeholder="
                t('deny_reason', { defaultValue: 'Reason for denial' })
              "
              :disabled="busy.has(application.registration_application.id)"
            />
            <div class="actions">
              <var-button
                type="primary"
                :disabled="busy.has(application.registration_application.id)"
                @click="decide(application, true)"
                >{{ t("approve", { defaultValue: "Approve" }) }}</var-button
              >
              <var-button
                type="danger"
                :disabled="busy.has(application.registration_application.id)"
                @click="decide(application, false)"
                >{{ t("deny", { defaultValue: "Deny" }) }}</var-button
              >
            </div>
          </template>
        </SpacedVarCard>
      </CursorPagination>
    </template>
  </section>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { computed, reactive, ref, watch } from "vue";
import type { MyUserInfo, RegistrationApplicationView } from "lemmy-js-client";
import { RouterLink } from "vue-router";
import CursorPagination from "../components/CursorPagination.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { navigationPending, reloadCurrentRoute } from "../router";
import { lemmyApi, requestError } from "../services/api";
import { refreshUnreadCounts } from "../services/unread";

type ApplicationsPage = {
  items: RegistrationApplicationView[];
  prev_page?: string;
  next_page?: string;
  myUser?: MyUserInfo;
  view: string;
};
const {
  route,
  router,
  data,
  updateQuery,
  updateCursor,
  cursorError,
  retryCursor,
} = useRouteData<ApplicationsPage>();
const { t, formatDateTime } = useLocalization();
const error = ref("");
const busy = reactive(new Set<number>());
const removed = reactive(new Set<number>());
watch(data, () => {
  removed.clear();
});
const denyReasons = reactive<Record<number, string>>({});
const isAdmin = computed(
  () => data.value?.myUser?.local_user_view.local_user.admin ?? false,
);
const view = computed(() => {
  const value = route.query.view;
  return typeof value === "string" ? value : "unread";
});
const viewOptions = ["unread", "all", "denied"].map(value => ({
  label: t(value, { defaultValue: value }),
  value,
}));
const applications = computed(() => {
  const items = data.value?.items ?? [];
  return items.filter(application => {
    const id = application.registration_application.id;
    if (removed.has(id)) return false;
    return (
      view.value !== "denied" ||
      !application.creator_local_user.accepted_application
    );
  });
});
function value(key: string, fallback: string) {
  const current = route.query[key];
  return typeof current === "string" ? current : fallback;
}
function setView(next: string | number | Array<string | number>) {
  if (typeof next === "string") void updateQuery({ view: next });
}
async function decide(
  application: RegistrationApplicationView,
  approve: boolean,
) {
  const id = application.registration_application.id;
  busy.add(id);
  error.value = "";
  try {
    const result = await lemmyApi.approveRegistrationApplication({
      id,
      approve,
      deny_reason: approve ? undefined : denyReasons[id]?.trim() || undefined,
    });
    if (result.state !== "success") throw requestError(result);
    removed.add(id);
    void reloadCurrentRoute(router);
    void refreshUnreadCounts().catch(() => undefined);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to update the application.",
          });
  } finally {
    busy.delete(id);
  }
}
</script>

<style scoped>
.applications-page {
  gap: var(--space-4);
}
.muted {
  color: var(--text-secondary);
}
.application-card {
  overflow-wrap: anywhere;
}
.answer {
  white-space: pre-wrap;
}
.actions {
  display: flex;
  gap: var(--space-3);
  flex-wrap: wrap;
  margin-top: var(--space-3);
}
.error {
  color: var(--color-danger);
}
</style>
