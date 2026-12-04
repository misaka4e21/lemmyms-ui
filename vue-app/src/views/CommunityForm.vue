<template>
  <section class="form-page" aria-labelledby="page-title">
    <h1 id="page-title" tabindex="-1">{{ t("create_community") }}</h1>
    <p>
      {{
        t("community_creation_description", {
          defaultValue: "Create a community on this instance.",
        })
      }}
    </p>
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
        <LocalizedSelect
          v-model="visibility"
          :label="t('community_visibility', { defaultValue: 'Visibility' })"
          :options="visibilityOptions"
        />
        <p class="visibility-description">{{ visibilityDescription }}</p>
        <p
          v-if="requiresApprovedFollow"
          class="visibility-warning"
          role="status"
        >
          {{ t("private_community_sidebar_warning") }}
        </p>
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
  CommunityVisibility,
  GetSiteResponse,
  VoteSettings,
} from "lemmy-js-client";
import { RouterLink, useRouter } from "vue-router";
import ImageUploadPicker from "../components/ImageUploadPicker.vue";
import type { ImageUploadFile } from "../components/image-upload";
import LocalizedButton from "../components/LocalizedButton.vue";
import LocalizedTextField from "../components/LocalizedTextField.vue";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import DiscussionLanguageSelect from "../components/DiscussionLanguageSelect.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { lemmyApi, requestError } from "../services/api";
import { COMMUNITY_VISIBILITY_OPTIONS } from "../../../src/shared/utils/community-visibility";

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
const visibility = ref<CommunityVisibility>("public");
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
const languageOptions = computed(
  () =>
    data.value?.all_languages.map(language => ({
      value: language.id,
      label: language.name,
    })) ?? [],
);
const visibilityOptions = computed(() =>
  COMMUNITY_VISIBILITY_OPTIONS.map(option => ({
    value: option.value,
    label: t(option.i18n),
  })),
);
const visibilityDescription = computed(() => {
  const option = COMMUNITY_VISIBILITY_OPTIONS.find(
    choice => choice.value === visibility.value,
  );
  return option ? t(option.descriptionI18n) : "";
});
const requiresApprovedFollow = computed(
  () =>
    visibility.value === "private" ||
    visibility.value === "home_hidden_followers",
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
      const response = await lemmyApi.createCommunity({
        name: name.value.trim(),
        title: title.value.trim() || undefined,
        summary: summary.value || undefined,
        sidebar: sidebar.value || undefined,
        nsfw: nsfw.value,
        posting_restricted_to_mods: restricted.value,
        visibility: visibility.value,
        discussion_languages: discussionLanguages.value,
        ...voteSettings,
      });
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
.form-page {
  max-width: 52rem;
  margin: 0 auto;
}

.form-card {
  --card-padding: clamp(1rem, 3vw, 2rem);
  --card-border-radius: 0.75rem;
  --card-content-padding: 0;
  --card-content-margin: 0;
}

.form-content {
  display: grid;
  gap: 1.25rem;
}

.visibility-description {
  margin: -0.5rem 0 0;
  color: var(--color-on-surface-variant);
  font-size: 0.875rem;
}

.visibility-warning {
  margin: -0.5rem 0 0;
  color: var(--color-danger, #b00020);
  font-size: 0.875rem;
}

.field {
  display: grid;
  gap: 0.5rem;
  font-weight: 600;
}

.check {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.voting-settings {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: 1rem;
  padding: 1rem;
  border: 1px solid var(--color-outline, #777);
  border-radius: 4px;
}

.error {
  color: var(--color-danger, #b00020);
}
</style>
