<template>
  <section class="form-page" aria-labelledby="page-title">
    <p class="eyebrow">
      <RouterLink
        v-if="community"
        :to="objectPath('community', community.community)"
        >{{ community?.community.title }}</RouterLink
      >
    </p>
    <h1 id="page-title" tabindex="-1">
      {{ t("community_settings", { defaultValue: "Community settings" }) }}
    </h1>
    <p v-if="community && !community.can_mod" role="alert">
      {{
        t("no_permission", {
          defaultValue: "You do not have permission to edit this community.",
        })
      }}
    </p>
    <SpacedVarCard v-else-if="community" class="form-card"
      ><form class="form-content" @submit.prevent="save">
        <LocalizedTextField v-model="title" label-key="title" />
        <LocalizedTextField v-model="summary" label-key="summary" />
        <ImageUploadPicker
          v-model="iconFiles"
          :label="t('icon')"
          :current-url="iconRemoved ? undefined : community.community.icon"
          :disabled="!community.can_mod"
          @remove="iconRemoved = true"
        />
        <ImageUploadPicker
          v-model="bannerFiles"
          :label="t('banner')"
          :current-url="bannerRemoved ? undefined : community.community.banner"
          :disabled="!community.can_mod"
          @remove="bannerRemoved = true"
        />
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
            t("posting_restricted_to_mods", {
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
        <p v-if="message" :class="{ error: failed }" role="status">
          {{ message }}
        </p>
        <LocalizedButton
          native-type="submit"
          :disabled="busy"
          :label-key="busy ? 'loading' : 'save'"
        /></form
    ></SpacedVarCard>
    <var-button
      v-if="community?.can_mod"
      class="delete-button"
      :type="community.community.deleted ? 'primary' : 'danger'"
      :disabled="busy"
      @click="toggleDeleted"
      >{{
        community.community.deleted ? t("restore") : t("delete")
      }}</var-button
    >
    <CommunityModeratorManagement
      v-if="community?.can_mod && data?.community"
      :community="data.community"
    />
    <CommunityTagManagement
      v-if="community?.can_mod && data?.community"
      :community="data.community"
    />
    <SpacedVarCard v-if="community?.can_mod" class="followers-card">
      <template #title>{{
        t("followers", { defaultValue: "Followers" })
      }}</template>
      <p v-if="data?.followersError" class="error" role="alert">
        {{ data.followersError }}
      </p>
      <p v-else-if="!data?.followers?.items.length" class="hint">
        {{ t("no_followers", { defaultValue: "No followers found." }) }}
      </p>
      <ul v-else>
        <li v-for="follower in data.followers.items" :key="follower.person.id">
          <RouterLink :to="objectPath('person', follower.person)">{{
            follower.person.display_name || follower.person.name
          }}</RouterLink>
        </li>
      </ul>
      <CursorPagination
        v-if="data?.followers"
        :previous="data.followers.prev_page"
        :next="data.followers.next_page"
        @change="updateCursor"
      />
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { computed, ref, watch } from "vue";
import type {
  CommunityVisibility,
  GetCommunityResponse,
  GetSiteResponse,
  PagedResponse,
  PersonView,
  VoteSettings,
} from "lemmy-js-client";
import { RouterLink } from "vue-router";
import ImageUploadPicker from "../components/ImageUploadPicker.vue";
import CursorPagination from "../components/CursorPagination.vue";
import CommunityModeratorManagement from "../components/CommunityModeratorManagement.vue";
import CommunityTagManagement from "../components/CommunityTagManagement.vue";
import type { ImageUploadFile } from "../components/image-upload";
import LocalizedButton from "../components/LocalizedButton.vue";
import LocalizedTextField from "../components/LocalizedTextField.vue";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import DiscussionLanguageSelect from "../components/DiscussionLanguageSelect.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { lemmyApi, requestError } from "../services/api";
import { COMMUNITY_VISIBILITY_OPTIONS } from "../../../src/shared/utils/community-visibility";
import { confirmWithVarlet } from "../services/confirmation";

type CommunitySettingsData = {
  community: GetCommunityResponse;
  site: GetSiteResponse;
  followers?: PagedResponse<PersonView>;
  followersError?: string;
};
const { data, updateCursor } = useRouteData<CommunitySettingsData>();
const { t } = useLocalization();
const community = computed(() => data.value?.community.community_view);
const title = ref("");
const summary = ref("");
const sidebar = ref("");
const nsfw = ref(false);
const restricted = ref(false);
const discussionLanguages = ref<number[]>([]);
const iconFiles = ref<ImageUploadFile[]>([]);
const bannerFiles = ref<ImageUploadFile[]>([]);
const iconRemoved = ref(false);
const bannerRemoved = ref(false);
const visibility = ref<CommunityVisibility>("public");
const voteSettings = ref({
  post_upvotes: "all",
  post_downvotes: "all",
  comment_upvotes: "all",
  comment_downvotes: "all",
} as Record<
  "post_upvotes" | "post_downvotes" | "comment_upvotes" | "comment_downvotes",
  VoteSettings
>);
const votes = [
  { key: "post_upvotes", label: "Post upvotes" },
  { key: "post_downvotes", label: "Post downvotes" },
  { key: "comment_upvotes", label: "Comment upvotes" },
  { key: "comment_downvotes", label: "Comment downvotes" },
] as const;
const voteOptions: VoteSettings[] = ["all", "local", "subscribed", "disable"];
const languageOptions = computed(
  () =>
    data.value?.site.all_languages.map(language => ({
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
const busy = ref(false);
const failed = ref(false);
const message = ref("");

watch(
  community,
  current => {
    if (!current) return;
    title.value = current.community.title ?? current.community.name;
    summary.value = current.community.summary ?? "";
    sidebar.value = current.community.sidebar ?? "";
    nsfw.value = current.community.nsfw;
    restricted.value = current.community.posting_restricted_to_mods;
    visibility.value = current.community.visibility;
    voteSettings.value = {
      post_upvotes: current.community.post_upvotes,
      post_downvotes: current.community.post_downvotes,
      comment_upvotes: current.community.comment_upvotes,
      comment_downvotes: current.community.comment_downvotes,
    };
    discussionLanguages.value = [
      ...(data.value?.community.discussion_languages ?? []),
    ];
  },
  { immediate: true },
);

async function save() {
  if (!community.value) return;
  busy.value = true;
  failed.value = false;
  message.value = "";
  try {
    const response = await lemmyApi.editCommunity({
      community_id: community.value.community.id,
      title: title.value,
      summary: summary.value,
      sidebar: sidebar.value,
      nsfw: nsfw.value,
      posting_restricted_to_mods: restricted.value,
      visibility: visibility.value,
      discussion_languages: discussionLanguages.value,
      ...voteSettings.value,
    });
    if (response.state !== "success") throw requestError(response);
    if (iconRemoved.value) {
      const removed = await lemmyApi.deleteCommunityIcon({
        id: community.value.community.id,
      });
      if (removed.state !== "success") throw requestError(removed);
      community.value.community.icon = undefined;
      iconRemoved.value = false;
    }
    if (iconFiles.value[0]) {
      const uploaded = await lemmyApi.uploadCommunityIcon(
        { id: community.value.community.id },
        { image: iconFiles.value[0].file },
      );
      if (uploaded.state !== "success") throw requestError(uploaded);
      community.value.community.icon = uploaded.data.image_url;
      iconFiles.value = [];
    }
    if (bannerRemoved.value) {
      const removed = await lemmyApi.deleteCommunityBanner({
        id: community.value.community.id,
      });
      if (removed.state !== "success") throw requestError(removed);
      community.value.community.banner = undefined;
      bannerRemoved.value = false;
    }
    if (bannerFiles.value[0]) {
      const uploaded = await lemmyApi.uploadCommunityBanner(
        { id: community.value.community.id },
        { image: bannerFiles.value[0].file },
      );
      if (uploaded.state !== "success") throw requestError(uploaded);
      community.value.community.banner = uploaded.data.image_url;
      bannerFiles.value = [];
    }
    community.value.community.title =
      response.data.community_view.community.title;
    community.value.community.summary =
      response.data.community_view.community.summary;
    community.value.community.sidebar =
      response.data.community_view.community.sidebar;
    community.value.community.visibility =
      response.data.community_view.community.visibility;
    community.value.community.posting_restricted_to_mods =
      response.data.community_view.community.posting_restricted_to_mods;
    discussionLanguages.value = [...discussionLanguages.value];
    voteSettings.value = {
      post_upvotes: response.data.community_view.community.post_upvotes,
      post_downvotes: response.data.community_view.community.post_downvotes,
      comment_upvotes: response.data.community_view.community.comment_upvotes,
      comment_downvotes:
        response.data.community_view.community.comment_downvotes,
    };
    message.value = t("saved", { defaultValue: "Changes saved." });
  } catch (cause) {
    failed.value = true;
    message.value =
      cause instanceof Error
        ? cause.message
        : t("save_failed", { defaultValue: "Unable to save changes." });
  } finally {
    busy.value = false;
  }
}

async function toggleDeleted() {
  if (!community.value) return;
  const deleted = !community.value.community.deleted;
  if (
    deleted &&
    !(await confirmWithVarlet(
      t("delete_community_confirm", { defaultValue: "Delete this community?" }),
      t("confirm", { defaultValue: "Confirm" }),
      t("cancel", { defaultValue: "Cancel" }),
    ))
  )
    return;
  busy.value = true;
  failed.value = false;
  message.value = "";
  try {
    const response = await lemmyApi.deleteCommunity({
      community_id: community.value.community.id,
      deleted,
    });
    if (response.state !== "success") throw requestError(response);
    community.value.community.deleted =
      response.data.community_view.community.deleted;
    message.value = t(deleted ? "deleted" : "restored", {
      defaultValue: deleted ? "Community deleted." : "Community restored.",
    });
  } catch (cause) {
    failed.value = true;
    message.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to update this community.",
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
.eyebrow {
  color: var(--color-on-surface-variant);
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
.delete-button {
  justify-self: start;
}
.error {
  color: var(--color-danger, #b00020);
}
</style>
