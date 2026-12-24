<template>
  <SpacedVarCard class="site-information">
    <template #title>{{ site.site_view.site.name }}</template>
    <img
      v-if="site.site_view.site.banner"
      :src="site.site_view.site.banner"
      alt=""
    />
    <p v-if="site.site_view.site.summary">{{ site.site_view.site.summary }}</p>
    <MarkdownContent
      v-if="site.site_view.site.sidebar"
      :source="site.site_view.site.sidebar"
    />
    <p v-if="languages.length">
      {{ t("languages", { defaultValue: "Languages" }) }}:
      {{ languages.join(", ") }}
    </p>
    <div class="site-actions">
      <var-button :disabled="!canCreate" @click="openPostComposer(router)">{{
        t("create_post")
      }}</var-button>
      <var-button
        :disabled="!canCreateCommunity"
        @click="router.push('/create_community')"
        >{{ t("create_community") }}</var-button
      >
      <var-button
        :disabled="!canCreate"
        @click="router.push('/create_multi_community')"
        >{{ t("create_multi_community") }}</var-button
      >
      <var-button @click="router.push('/modlog')">{{ t("modlog") }}</var-button>
      <var-button v-if="isAdmin" @click="router.push('/admin')">{{
        t("settings")
      }}</var-button>
    </div>
    <var-space wrap size="mini">
      <var-chip v-for="stat in statistics" :key="stat.id" size="small">
        {{ t(stat.key, { count: stat.value, formattedCount: stat.value })
        }}<template v-if="stat.period"> / {{ stat.period }}</template>
      </var-chip>
    </var-space>
    <p v-if="site.admins?.length">
      {{ t("admins") }}:
      <template v-for="admin in site.admins" :key="admin.person.id">
        <var-link :to="objectPath('person', admin.person)">{{
          admin.person.display_name || admin.person.name
        }}</var-link
        >{{ " " }}
      </template>
    </p>
    <p v-if="site.active_plugins?.length">
      {{ t("active_plugins") }}:
      <template v-for="plugin in site.active_plugins" :key="plugin.name">
        <var-link
          v-if="safeExternalUrl(plugin.url)"
          :href="safeExternalUrl(plugin.url)"
          :title="plugin.description"
          >{{ plugin.name }}</var-link
        >
        <span v-else :title="plugin.description">{{ plugin.name }}</span
        >{{ " " }}
      </template>
    </p>
  </SpacedVarCard>
  <SpacedVarCard v-if="myUser?.follows?.length">
    <template #title>{{
      t("subscribed_to_communities").replace(/<\/?\d+>/g, "")
    }}</template>
    <ul>
      <li v-for="item in myUser.follows" :key="item.community.id">
        <var-link :to="objectPath('community', item.community)">{{
          item.community.title || item.community.name
        }}</var-link>
      </li>
    </ul>
  </SpacedVarCard>
  <SpacedVarCard v-if="myUser?.multi_community_follows?.length">
    <template #title>{{ t("multi_communities") }}</template>
    <ul>
      <li v-for="item in myUser.multi_community_follows" :key="item.multi.id">
        <var-link :to="objectPath('multi', item.multi)">{{
          item.multi.title || item.multi.name
        }}</var-link>
      </li>
    </ul>
  </SpacedVarCard>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { openPostComposer } from "../services/postComposer";
import { safeExternalUrl } from "../services/url";
import { computed } from "vue";
import { useRouter } from "vue-router";
import type { GetSiteResponse, MyUserInfo } from "lemmy-js-client";
import MarkdownContent from "./MarkdownContent.vue";
import SpacedVarCard from "./SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";

const props = defineProps<{ site: GetSiteResponse; myUser?: MyUserInfo }>();
const router = useRouter();
const { t } = useLocalization();
const isAdmin = computed(() =>
  Boolean(props.myUser?.local_user_view.local_user.admin),
);
const canCreate = computed(() =>
  Boolean(props.myUser && !props.myUser.local_user_view.banned),
);
const canCreateCommunity = computed(
  () =>
    canCreate.value &&
    (isAdmin.value ||
      !props.site.site_view.local_site.community_creation_admin_only),
);
const languages = computed(() =>
  (props.site.all_languages ?? [])
    .filter(language =>
      (props.site.discussion_languages ?? []).includes(language.id),
    )
    .map(language =>
      language.id === 0 ? t("unknown_language") : language.name,
    ),
);
const statistics = computed(() => {
  const local = props.site.site_view.local_site;
  return [
    { key: "number_of_users", value: local.users_active_day, period: t("day") },
    {
      key: "number_of_users",
      value: local.users_active_week,
      period: t("week"),
    },
    {
      key: "number_of_users",
      value: local.users_active_month,
      period: t("month"),
    },
    {
      key: "number_of_users",
      value: local.users_active_half_year,
      period: t("number_of_months", { count: 6, formattedCount: 6 }),
    },
    { key: "number_of_posts", value: local.local_posts },
    { key: "number_of_comments", value: local.local_comments },
    { key: "number_of_users", value: local.local_users },
    { key: "number_of_communities", value: local.local_communities },
  ]
    .filter(item => item.value != null)
    .map((item, index) => ({ ...item, key: item.key, id: index }));
});
</script>

<style scoped>
.site-information img {
  max-width: 100%;
}
.site-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
</style>
