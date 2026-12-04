<template>
  <section class="external-page" aria-labelledby="page-title">
    <p class="eyebrow">
      {{ t("remote_follow", { defaultValue: "Remote interaction" }) }}
    </p>
    <h1 id="page-title" tabindex="-1">
      {{
        t("community_federated", {
          defaultValue: "Community opened on this instance",
        })
      }}
    </h1>
    <template v-if="community">
      <SpacedVarCard class="community-card">
        <VarletImage
          v-if="community.community.banner"
          class="banner"
          :src="community.community.banner"
          :alt="community.community.title"
          width="100%"
          fit="cover"
        />
        <template #title
          ><RouterLink :to="objectPath('community', community.community)">{{
            community.community.title
          }}</RouterLink></template
        >
        <template #subtitle
          >{{ community.community.name }} ·
          {{ community.community.subscribers }}
          {{ t("subscribers", { defaultValue: "subscribers" }) }}</template
        >
        <MarkdownContent
          v-if="community.community.sidebar"
          class="markdown"
          :source="community.community.sidebar"
        />
        <template #extra
          ><CommunityFollowButton :community="community"
        /></template>
      </SpacedVarCard>
    </template>
    <SpacedVarCard v-else-if="resolved">
      <template #title>{{
        t("resolved_object", { defaultValue: "Resolved object" })
      }}</template>
      <template #subtitle>{{ resolved.type_ }}</template>
      <RouterLink :to="resolvedPath">{{ title }}</RouterLink>
      <p>
        {{
          t("remote_object_not_community", {
            defaultValue:
              "This address resolved successfully, but it is not a community that can be followed here.",
          })
        }}
      </p>
    </SpacedVarCard>
    <SpacedVarCard v-else>
      <template #title>{{
        t("could_not_fetch_community", {
          defaultValue: "Could not fetch community",
        })
      }}</template>
      <p>
        {{
          uri ||
          t("remote_uri_missing", {
            defaultValue: "No remote community address was provided.",
          })
        }}
      </p>
    </SpacedVarCard>
    <RouterLink to="/communities">{{
      t("back_to_communities", { defaultValue: "Browse communities" })
    }}</RouterLink>
  </section>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { computed } from "vue";
import type { ResolveObjectView } from "lemmy-js-client";
import { RouterLink } from "vue-router";
import CommunityFollowButton from "../components/CommunityFollowButton.vue";
import MarkdownContent from "../components/MarkdownContent.vue";
import VarletImage from "../components/VarletImage.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";

const { data } = useRouteData<{ uri: string; resolved?: ResolveObjectView }>();
const { t } = useLocalization();
const uri = computed(() => data.value?.uri ?? "");
const resolved = computed(() => data.value?.resolved);
const community = computed(() =>
  resolved.value?.type_ === "community" ? resolved.value : undefined,
);
const title = computed(() => {
  const value = resolved.value;
  if (!value) return "";
  if (value.type_ === "post") return value.post.name;
  if (value.type_ === "comment") return value.comment.content;
  if (value.type_ === "person")
    return value.person.display_name || value.person.name;
  if (value.type_ === "community") return value.community.title;
  return value.multi.title || value.multi.name;
});
const resolvedPath = computed(() => {
  const value = resolved.value;
  if (!value) return "/search";
  if (value.type_ === "post") return `/post/${value.post.id}`;
  if (value.type_ === "comment")
    return `/post/${value.post.id}/${value.comment.id}`;
  if (value.type_ === "person") return objectPath('person', value.person);
  if (value.type_ === "community") return objectPath('community', value.community);
  return objectPath('multi', value.multi);
});
</script>

<style scoped>
.external-page {
  display: grid;
  gap: 1rem;
  max-width: 48rem;
  margin: 0 auto;
}
.eyebrow {
  margin: 0;
  color: var(--color-on-surface-variant);
}
h1 {
  margin: 0;
}
.community-card {
  overflow: hidden;
}
.banner {
  width: 100%;
  max-height: 18rem;
  object-fit: cover;
}
.markdown :deep(img),
.markdown :deep(video) {
  max-width: 100%;
}
</style>
