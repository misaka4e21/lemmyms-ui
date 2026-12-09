<template>
  <section
    class="form-page page-stack page-shell page-shell--form"
    aria-labelledby="page-title"
  >
    <PageHeader
      :title="t('create_community')"
      :intro="
        t('community_creation_description', {
          defaultValue: 'Create a community on this instance.',
        })
      "
    />
    <SpacedVarCard class="form-card">
      <form class="form-content" @submit.prevent="submit">
        <LocalizedTextField
          v-model="name"
          label-key="name"
          autocomplete="off"
        />
        <LocalizedTextField v-model="title" label-key="title" />
        <LocalizedTextField v-model="summary" label-key="summary" />
        <ImageUploadPicker v-model="iconFiles" :label="t('icon')" />
        <ImageUploadPicker v-model="bannerFiles" :label="t('banner')" />
        <label class="field"
          ><span>{{ t("sidebar") }}</span
          ><var-input textarea v-model="sidebar" rows="8" />
        </label>
        <DiscussionLanguageSelect
          v-model="discussionLanguages"
          :label="
            t('language_plural', { defaultValue: 'Discussion languages' })
          "
          :options="languageOptions"
        />
        <label class="check"
          ><var-checkbox v-model="nsfw" />{{
            t("nsfw", { defaultValue: "Content warning" })
          }}</label
        >
        <CommunityPolicyFields
          :model-value="policy"
          :disable-federation="!federationEnabled"
        />
        <label class="check"
          ><var-checkbox v-model="restricted" />{{
            t("only_mods_can_post_in_community", {
              defaultValue: "Only moderators can post",
            })
          }}</label
        >
        <fieldset class="voting-settings">
          <legend>{{ t("voting", { defaultValue: "Voting" }) }}</legend>
          <LocalizedSelect
            v-for="choice in votes"
            :key="choice.key"
            v-model="voteSettings[choice.key]"
            :label="t(choice.key, { defaultValue: choice.label })"
            :options="
              voteOptions.map(option => ({
                value: option,
                label: t(option, { defaultValue: option }),
              }))
            "
          />
        </fieldset>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <LocalizedButton
          native-type="submit"
          :disabled="busy"
          :label-key="
            busy
              ? 'loading'
              : createdCommunityId
                ? 'continue'
                : 'create_community'
          "
        />
        <RouterLink
          v-if="createdCommunityName"
          :to="`/c/${createdCommunityName}`"
          >{{
            t("view", { defaultValue: "Open created community" })
          }}</RouterLink
        >
      </form>
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import type {
  CreateCommunity,
  GetSiteResponse,
  VoteSettings,
} from "lemmy-js-client";
import { RouterLink, useRouter } from "vue-router";
import ImageUploadPicker from "../components/ImageUploadPicker.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import type { ImageUploadFile } from "../components/image-upload";
import LocalizedButton from "../components/LocalizedButton.vue";
import LocalizedTextField from "../components/LocalizedTextField.vue";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import DiscussionLanguageSelect from "../components/DiscussionLanguageSelect.vue";
import CommunityPolicyFields from "../components/CommunityPolicyFields.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { lemmyApi, requestError } from "../services/api";
import {
  defaultCommunityPolicy,
  type CommunityMutationWithPolicy,
} from "../services/communityPolicy";

const router = useRouter();
const { t } = useLocalization();
const { data } = useRouteData<GetSiteResponse>();
const name = ref("");
const iconFiles = ref<ImageUploadFile[]>([]);
const bannerFiles = ref<ImageUploadFile[]>([]);
const createdCommunityId = ref<number>();
const createdCommunityName = ref("");
const iconUploaded = ref(false);
const bannerUploaded = ref(false);
const title = ref("");
const summary = ref("");
const sidebar = ref("");
const nsfw = ref(false);
const restricted = ref(false);
const discussionLanguages = ref<number[]>([]);
const voteSettings = reactive<
  Record<
    "post_upvotes" | "post_downvotes" | "comment_upvotes" | "comment_downvotes",
    VoteSettings
  >
>({
  post_upvotes: "all",
  post_downvotes: "all",
  comment_upvotes: "all",
  comment_downvotes: "all",
});
const votes = [
  { key: "post_upvotes", label: "Post upvotes" },
  { key: "post_downvotes", label: "Post downvotes" },
  { key: "comment_upvotes", label: "Comment upvotes" },
  { key: "comment_downvotes", label: "Comment downvotes" },
] as const;
const voteOptions: VoteSettings[] = ["all", "local", "subscribed", "disable"];
const localSite = computed(() => data.value?.site_view.local_site);
const federationEnabled = computed(
  () => localSite.value?.federation_enabled !== false,
);
const policy = reactive(defaultCommunityPolicy(federationEnabled.value));
const languageOptions = computed(
  () =>
    data.value?.all_languages.map(language => ({
      value: language.id,
      label: language.name,
    })) ?? [],
);
if (localSite.value) {
  voteSettings.post_upvotes = localSite.value.default_post_upvotes;
  voteSettings.post_downvotes = localSite.value.default_post_downvotes;
  voteSettings.comment_upvotes = localSite.value.default_comment_upvotes;
  voteSettings.comment_downvotes = localSite.value.default_comment_downvotes;
}
if (data.value?.discussion_languages)
  discussionLanguages.value = [...data.value.discussion_languages];
const busy = ref(false);
const error = ref("");

async function submit() {
  busy.value = true;
  error.value = "";
  try {
    if (!createdCommunityId.value) {
      const request = {
        name: name.value.trim(),
        title: title.value.trim() || undefined,
        summary: summary.value || undefined,
        sidebar: sidebar.value || undefined,
        nsfw: nsfw.value,
        posting_restricted_to_mods: restricted.value,
        policy: { ...policy },
        discussion_languages: discussionLanguages.value,
        ...voteSettings,
      } as CommunityMutationWithPolicy<CreateCommunity>;
      const response = await lemmyApi.createCommunity(request);
      if (response.state !== "success") throw requestError(response);
      createdCommunityId.value = response.data.community_view.community.id;
      createdCommunityName.value = response.data.community_view.community.name;
    }
    if (iconFiles.value[0] && !iconUploaded.value) {
      const response = await lemmyApi.uploadCommunityIcon(
        { id: createdCommunityId.value },
        { image: iconFiles.value[0].file },
      );
      if (response.state !== "success") throw requestError(response);
      iconUploaded.value = true;
      iconFiles.value = [];
    }
    if (bannerFiles.value[0] && !bannerUploaded.value) {
      const response = await lemmyApi.uploadCommunityBanner(
        { id: createdCommunityId.value },
        { image: bannerFiles.value[0].file },
      );
      if (response.state !== "success") throw requestError(response);
      bannerUploaded.value = true;
      bannerFiles.value = [];
    }
    await router.push(`/c/${createdCommunityName.value}`);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("community_create_failed", {
            defaultValue: "Unable to create community.",
          });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.form-card {
  --card-padding: var(--space-5);
  --card-border-radius: var(--radius-sm);
  --card-content-padding: 0;
  --card-content-margin: 0;
}

.form-content {
  display: grid;
  gap: var(--space-5);
}

.field {
  display: grid;
  gap: var(--space-2);
  font-weight: var(--weight-medium);
}

.check {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.voting-settings {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: var(--space-4);
  padding: var(--space-4);
  border: 1px solid var(--color-outline);
  border-radius: var(--radius-sm);
}

.error {
  color: var(--color-danger, #b00020);
}
</style>
