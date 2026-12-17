<template>
  <section
    class="admin-settings page-shell page-shell--standard"
    aria-labelledby="page-title"
  >
    <PageHeader
      tone="primary"
      :eyebrow="t('admin', { defaultValue: 'Administration' })"
      :title="t('site_config', { defaultValue: 'Site configuration' })"
      :intro="
        t('site_config_description', {
          defaultValue: 'Manage instance-wide settings and request limits.',
        })
      "
    />

    <SpacedVarCard v-if="!accountResolved">
      <p v-if="currentUserStatus === 'error'" role="alert">
        {{
          t("account_unavailable", {
            defaultValue: "Unable to verify your administrator access.",
          })
        }}
      </p>
      <p v-else role="status">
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
    <template v-else>
      <var-tabs
        v-model:active="activeTab"
        scrollable="auto"
        :aria-label="
          t('admin_settings_sections', { defaultValue: 'Settings sections' })
        "
      >
        <var-tab name="site">{{ t("site", { defaultValue: "Site" }) }}</var-tab>
        <var-tab name="users">{{
          t("users", { defaultValue: "Users" })
        }}</var-tab>
        <var-tab name="communities">{{
          t("communities", { defaultValue: "Communities" })
        }}</var-tab>
        <var-tab name="media">{{
          t("uploads", { defaultValue: "Media" })
        }}</var-tab>
        <var-tab name="taglines">{{
          t("taglines", { defaultValue: "Taglines" })
        }}</var-tab>
        <var-tab name="rate-limits">{{
          t("rate_limiting", { defaultValue: "Rate limits" })
        }}</var-tab>
        <var-tab name="instances">{{
          t("instances", { defaultValue: "Instances" })
        }}</var-tab>
        <var-tab name="emojis">{{
          t("emojis", { defaultValue: "Emojis" })
        }}</var-tab>
        <var-tab name="authentication">{{
          t("authentication", { defaultValue: "Authentication" })
        }}</var-tab>
        <var-tab name="security">{{
          t("security", { defaultValue: "Security" })
        }}</var-tab>
      </var-tabs>

      <div v-show="activeTab === 'site'" class="settings-tab-panel">
        <AdminSiteSettingsPanel :settings="settings" :api="api" />
      </div>

      <div v-show="activeTab === 'users'" class="settings-tab-panel">
        <SiteUserManagement
          :initial-admins="admins"
          @admins-updated="admins = $event"
        />
      </div>

      <div v-show="activeTab === 'communities'" class="settings-tab-panel">
        <AdminCommunitiesPanel />
      </div>

      <div v-show="activeTab === 'media'" class="settings-tab-panel">
        <SiteMediaManagement />
      </div>

      <div v-show="activeTab === 'taglines'" class="settings-tab-panel">
        <SiteTaglineManagement />
      </div>

      <div v-show="activeTab === 'rate-limits'" class="settings-tab-panel">
        <AdminRateLimitsPanel :settings="settings" :api="api" />
      </div>

      <div v-show="activeTab === 'instances'" class="settings-tab-panel">
        <AdminInstancesPanel :settings="settings" :api="api" />
      </div>

      <div v-show="activeTab === 'emojis'" class="settings-tab-panel">
        <AdminEmojisPanel :settings="settings" :api="api" />
      </div>

      <div v-show="activeTab === 'authentication'" class="settings-tab-panel">
        <AdminAuthenticationPanel :settings="settings" :api="api" />
      </div>

      <div v-show="activeTab === 'security'" class="settings-tab-panel">
        <AdminSecurityPanel :settings="settings" :api="api" />
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { PersonView } from "lemmy-js-client";

import SpacedVarCard from "../components/SpacedVarCard.vue";
import SiteMediaManagement from "../components/SiteMediaManagement.vue";
import SiteTaglineManagement from "../components/SiteTaglineManagement.vue";
import SiteUserManagement from "../components/SiteUserManagement.vue";
import AdminCommunitiesPanel from "../components/admin/AdminCommunitiesPanel.vue";
import AdminAuthenticationPanel from "../components/admin/AdminAuthenticationPanel.vue";
import AdminEmojisPanel from "../components/admin/AdminEmojisPanel.vue";
import AdminInstancesPanel from "../components/admin/AdminInstancesPanel.vue";
import AdminRateLimitsPanel from "../components/admin/AdminRateLimitsPanel.vue";
import AdminSecurityPanel from "../components/admin/AdminSecurityPanel.vue";
import AdminSiteSettingsPanel from "../components/admin/AdminSiteSettingsPanel.vue";
import type { AdminData } from "../components/admin/types";
import { useAdminSettings } from "../components/admin/useAdminSettings";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { currentUser, currentUserStatus } from "../services/session";
import "../components/admin/admin-settings.css";
import PageHeader from "../components/layout/PageHeader.vue";

const { data, route } = useRouteData<AdminData>();
const { t } = useLocalization();
const admins = ref<PersonView[]>(data.value?.site.admins ?? []);
const accountResolved = computed(
  () =>
    currentUserStatus.value === "authenticated" ||
    currentUserStatus.value === "anonymous" ||
    (currentUserStatus.value === "unknown" && Boolean(data.value?.myUser)),
);
const isAdmin = computed(() => {
  if (currentUserStatus.value === "authenticated")
    return currentUser.value?.local_user_view.local_user.admin === true;
  if (currentUserStatus.value === "unknown")
    return data.value?.myUser?.local_user_view.local_user.admin === true;
  return false;
});
const adminTabs = new Set([
  "site",
  "users",
  "communities",
  "media",
  "taglines",
  "rate-limits",
  "instances",
  "emojis",
  "authentication",
  "security",
]);
function tabFromQuery() {
  const tab = route.query.tab;
  return typeof tab === "string" && adminTabs.has(tab) ? tab : "site";
}
const activeTab = ref(tabFromQuery());
watch(
  () => route.query.tab,
  tab => {
    if (typeof tab === "string" && adminTabs.has(tab)) activeTab.value = tab;
  },
);
const { state: settings, api } = useAdminSettings(data);
</script>
