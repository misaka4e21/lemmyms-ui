<template>
  <section class="form-page" aria-labelledby="page-title">
    <p class="eyebrow">
      {{ t("create_post", { defaultValue: "Create post" }) }}
    </p>
    <h1 id="page-title" tabindex="-1">{{ t("create_post") }}</h1>
    <SpacedVarCard v-if="crossPost" class="cross-post-source">
      <template #title>{{
        t("cross_post", { defaultValue: "Cross-post" })
      }}</template>
      <p>
        {{
          t("cross_post_prefill", {
            defaultValue:
              "Review the copied post details and choose a community before publishing.",
          })
        }}
      </p>
      <RouterLink :to="`/post/${crossPost.post.id}`">{{
        crossPost.post.name
      }}</RouterLink>
    </SpacedVarCard>
    <SpacedVarCard class="form-card"
      ><form class="form-content" @submit.prevent="submit">
        <label class="community-search">
          <span>{{ t("community", { defaultValue: "Community" }) }}</span>
          <var-auto-complete
            :model-value="communityQuery"
            :options="communityOptions"
            label-key="label"
            value-key="value"
            :placeholder="
              t('search_communities', { defaultValue: 'Search communities' })
            "
            :clearable="true"
            :get-show="shouldShowCommunities"
            :aria-label="
              t('search_communities', { defaultValue: 'Search communities' })
            "
            @update:model-value="updateCommunityQuery"
          />
          <small v-if="searching" role="status">{{
            t("loading", { defaultValue: "Searching…" })
          }}</small>
        </label>
        <LocalizedTextField v-model="title" label-key="title" />
        <LocalizedTextField v-model="url" label-key="url" />
        <div v-if="validPostUrl" class="post-link-tools">
          <a
            :href="`https://web.archive.org/save/${encodeURIComponent(url.trim())}`"
            target="_blank"
            rel="noopener noreferrer"
            >archive.org
            {{ t("archive_link", { defaultValue: "archive link" }) }}</a
          >
          <a
            :href="`https://ghostarchive.org/search?term=${encodeURIComponent(url.trim())}`"
            target="_blank"
            rel="noopener noreferrer"
            >ghostarchive.org
            {{ t("archive_link", { defaultValue: "archive link" }) }}</a
          >
          <a
            :href="`https://archive.today/?run=1&url=${encodeURIComponent(url.trim())}`"
            target="_blank"
            rel="noopener noreferrer"
            >archive.today
            {{ t("archive_link", { defaultValue: "archive link" }) }}</a
          >
        </div>
        <p v-if="metadataLoading" role="status">
          {{ t("loading", { defaultValue: "Loading…" }) }}
        </p>
        <button
          v-if="suggestedTitle && suggestedTitle !== title.trim()"
          type="button"
          class="suggestion"
          @click="title = suggestedTitle"
        >
          {{
            t("copy_suggested_title", { defaultValue: "Use suggested title" })
          }}: {{ suggestedTitle }}
        </button>
        <p v-if="metadataError" class="muted">{{ metadataError }}</p>
        <SpacedVarCard v-if="relatedPosts.length" class="related-posts">
          <template #title>{{
            t("related_posts", { defaultValue: "Related posts" })
          }}</template>
          <ul>
            <li v-for="post in relatedPosts" :key="post.post.id">
              <RouterLink :to="`/post/${post.post.id}`">{{
                post.post.name
              }}</RouterLink>
            </li>
          </ul>
        </SpacedVarCard>
        <MarkdownEditor
          v-model="body"
          :label="t('body', { defaultValue: 'Body' })"
          context-key="post:create"
          emoji-enabled
          uploads-enabled
          :upload-disabled="
            data?.site?.site_view?.local_site?.image_upload_disabled ?? false
          "
        />
        <ImageUploadPicker
          v-if="!data?.site?.site_view?.local_site?.image_upload_disabled"
          v-model="imageFiles"
          accept="image/*,video/*"
          :label="t('upload_image', { defaultValue: 'Upload image or video' })"
        />
        <LocalizedTextField v-model="altText" label-key="alt_text" />
        <LocalizedTextField
          v-model="customThumbnail"
          label-key="custom_thumbnail_url"
        />
        <LocalizedSelect
          v-if="tagOptions.length"
          v-model="selectedTags"
          multiple
          :label="t('tags', { defaultValue: 'Tags' })"
          :options="tagOptions"
        />
        <LocalizedSelect
          v-if="languageOptions.length"
          :label="t('language', { defaultValue: 'Language' })"
          :model-value="languageId"
          :options="languageOptions"
          @update:model-value="selectLanguage"
        />
        <label class="check"
          ><var-checkbox
            v-model="nsfw"
            :disabled="selectedCommunity?.community.nsfw"
          />{{ t("nsfw", { defaultValue: "Adult content" }) }}</label
        >
        <label class="field"
          >{{
            t("scheduled_publish_time", {
              defaultValue: "Schedule publication",
            })
          }}<var-date-picker
            v-model="scheduleDate"
            type="date"
            :min="minimumSchedule.slice(0, 10)"
            hint="Date" /><var-time-picker v-model="scheduleTime" hint="Time"
        /></label>
        <p v-if="selectedCommunity" class="community-preview">
          {{ selectedCommunity.community.title }} ·
          {{ selectedCommunity.community.name }}
          <span v-if="selectedCommunity.community.nsfw">
            · {{ t("nsfw", { defaultValue: "Adult content" }) }}</span
          >
        </p>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <var-button
          native-type="submit"
          type="primary"
          :disabled="busy || !selectedCommunityId || !title.trim()"
          >{{ busy ? t("loading") : t("create_post") }}</var-button
        >
      </form></SpacedVarCard
    >
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import type {
  CommunityView,
  GetCommunityResponse,
  GetPostResponse,
  GetSiteResponse,
  MyUserInfo,
  SearchResponse,
} from "lemmy-js-client";
import { RouterLink, useRouter } from "vue-router";
import ImageUploadPicker from "../components/ImageUploadPicker.vue";
import MarkdownEditor from "../components/MarkdownEditor.vue";
import type { ImageUploadFile } from "../components/image-upload";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import LocalizedTextField from "../components/LocalizedTextField.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { lemmyApi, requestError } from "../services/api";
import { uploadImage } from "../services/media";

type PostCreateData = {
  site: GetSiteResponse;
  myUser: MyUserInfo;
  selectedCommunity?: GetCommunityResponse;
  crossPost?: GetPostResponse;
};
const { data } = useRouteData<PostCreateData>();
const { t } = useLocalization();
const router = useRouter();
const crossPost = computed(() => data.value?.crossPost?.post_view);
const options = ref<CommunityView[]>(
  data.value?.selectedCommunity
    ? [data.value.selectedCommunity.community_view]
    : [],
);
const communityQuery = ref(
  data.value?.selectedCommunity
    ? communityLabel(data.value.selectedCommunity.community_view)
    : "",
);
const selectedCommunityId = ref<number | undefined>(
  data.value?.selectedCommunity?.community_view.community.id,
);
const title = ref(crossPost.value?.post.name ?? "");
const url = ref(crossPost.value?.post.url ?? "");
const originalBody = crossPost.value?.post.body;
const body = ref(
  originalBody &&
    crossPost.value?.creator.id !== data.value?.myUser.local_user_view.person.id
    ? `${crossPost.value.post.ap_id}\n\n${originalBody.replace(/^/gm, "> ")}`
    : (originalBody ?? ""),
);
const altText = ref("");
const nsfw = ref(Boolean(crossPost.value?.post.nsfw));
const languageId = ref<number | string>(
  crossPost.value?.post.language_id ?? "",
);
const customThumbnail = ref(crossPost.value?.post.thumbnail_url ?? "");
const selectedTags = ref<number[]>([]);
const scheduleDate = ref("");
const scheduleTime = ref("");
const scheduleAt = computed(() =>
  scheduleDate.value && scheduleTime.value
    ? `${scheduleDate.value}T${scheduleTime.value}`
    : "",
);
const imageFiles = ref<ImageUploadFile[]>([]);
const searching = ref(false);
const busy = ref(false);
const error = ref("");
const suggestedTitle = ref("");
const relatedPosts = ref<NonNullable<SearchResponse["posts"]>>([]);
const metadataLoading = ref(false);
const metadataError = ref("");
const validPostUrl = computed(() => {
  try {
    const parsed = new URL(url.value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
});
let communitySearchTimer: ReturnType<typeof setTimeout> | undefined;
let communitySearchSequence = 0;
let compositionSequence = 0;
let compositionTimer: ReturnType<typeof setTimeout> | undefined;
const selectedCommunity = computed(() =>
  options.value.find(item => item.community.id === selectedCommunityId.value),
);
const communityOptions = computed(() =>
  options.value.map(item => ({
    label: communityLabel(item),
    value: `community:${item.community.id}`,
  })),
);
const languageOptions = computed(
  () =>
    data.value?.site.all_languages.map(item => ({
      label: item.name,
      value: item.id,
    })) ?? [],
);
const tagOptions = computed(() =>
  (selectedCommunity.value?.tags ?? [])
    .filter(tag => !tag.deleted)
    .map(tag => ({ label: tag.display_name || tag.name, value: tag.id })),
);
const minimumSchedule = new Date(Date.now() + 60_000)
  .toISOString()
  .slice(0, 16);
watch(
  () => selectedCommunity.value?.community.nsfw,
  isNsfw => {
    if (isNsfw) nsfw.value = true;
  },
);
watch([url, title, selectedCommunityId], () => {
  if (compositionTimer) clearTimeout(compositionTimer);
  const sequence = ++compositionSequence;
  suggestedTitle.value = "";
  relatedPosts.value = [];
  metadataError.value = "";
  if (!validPostUrl.value && !title.value.trim()) {
    metadataLoading.value = false;
    return;
  }
  compositionTimer = setTimeout(() => {
    void loadCompositionSuggestions(sequence);
  }, 350);
});
function communityLabel(item: CommunityView) {
  return `${item.community.title} · ${item.community.name}`;
}
function shouldShowCommunities(query: string) {
  return !selectedCommunityId.value && query.trim().length >= 2;
}
function updateCommunityQuery(value: string) {
  const selectedOption = value.match(/^community:(\d+)$/);
  if (selectedOption) {
    const selected = options.value.find(
      item => item.community.id === Number(selectedOption[1]),
    );
    if (selected) {
      if (communitySearchTimer) clearTimeout(communitySearchTimer);
      communitySearchSequence += 1;
      searching.value = false;
      error.value = "";
      selectedCommunityId.value = selected.community.id;
      communityQuery.value = communityLabel(selected);
      return;
    }
  }

  selectedCommunityId.value = undefined;
  communityQuery.value = value;
  error.value = "";
  if (communitySearchTimer) clearTimeout(communitySearchTimer);
  communitySearchSequence += 1;
  const sequence = communitySearchSequence;
  options.value = [];
  if (value.trim().length < 2) {
    searching.value = false;
    return;
  }
  communitySearchTimer = setTimeout(() => {
    void findCommunities(value.trim(), sequence);
  }, 300);
}
function selectLanguage(value: string | number | Array<string | number>) {
  if (typeof value === "string" || typeof value === "number")
    languageId.value = value;
}
async function findCommunities(query: string, sequence: number) {
  searching.value = true;
  try {
    const result = await lemmyApi.search({
      search_term: query,
      type_: "communities",
      listing_type: "all",
      limit: 20,
    });
    if (result.state !== "success") throw requestError(result);
    if (sequence !== communitySearchSequence) return;
    options.value = result.data.communities;
    if (!options.value.length)
      error.value = t("no_communities", {
        defaultValue: "No communities found.",
      });
  } catch (cause) {
    if (sequence !== communitySearchSequence) return;
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Community search failed." });
  } finally {
    if (sequence === communitySearchSequence) searching.value = false;
  }
}
onBeforeUnmount(() => {
  if (communitySearchTimer) clearTimeout(communitySearchTimer);
  if (compositionTimer) clearTimeout(compositionTimer);
  compositionSequence += 1;
});
async function loadCompositionSuggestions(sequence: number) {
  metadataLoading.value = validPostUrl.value;
  const pending: Promise<void>[] = [];
  if (validPostUrl.value) {
    pending.push(
      lemmyApi
        .getSiteMetadata({ url: url.value.trim() })
        .then(result => {
          if (sequence !== compositionSequence) return;
          if (result.state === "success")
            suggestedTitle.value =
              result.data.metadata.title?.trim().replace(/\s+/g, " ") ?? "";
          else metadataError.value = requestError(result).message;
        })
        .catch(cause => {
          if (sequence === compositionSequence)
            metadataError.value =
              cause instanceof Error
                ? cause.message
                : "Metadata lookup failed.";
        }),
    );
  }
  if (title.value.trim()) {
    pending.push(
      lemmyApi
        .getPosts({
          search_term: title.value.trim(),
          search_title_only: true,
          limit: 5,
          sort: "top",
          type_: "all",
          community_id: selectedCommunityId.value,
        })
        .then(result => {
          if (sequence !== compositionSequence) return;
          if (result.state === "success")
            relatedPosts.value = result.data.items;
        })
        .catch(() => undefined),
    );
  }
  await Promise.all(pending);
  if (sequence === compositionSequence) metadataLoading.value = false;
}
async function submit() {
  if (!selectedCommunityId.value) return;
  busy.value = true;
  error.value = "";
  try {
    let postUrl = url.value.trim() || undefined;
    if (imageFiles.value[0])
      postUrl = await uploadImage(imageFiles.value[0].file);
    const result = await lemmyApi.createPost({
      community_id: selectedCommunityId.value,
      name: title.value.trim(),
      url: postUrl,
      body: body.value.trim() || undefined,
      alt_text: altText.value.trim() || undefined,
      custom_thumbnail: customThumbnail.value.trim() || undefined,
      tags: selectedTags.value.length ? selectedTags.value : undefined,
      scheduled_publish_time_at: scheduleAt.value
        ? Math.floor(new Date(scheduleAt.value).getTime() / 1000)
        : undefined,
      nsfw: nsfw.value || Boolean(selectedCommunity.value?.community.nsfw),
      language_id:
        languageId.value === "" ? undefined : Number(languageId.value),
    });
    if (result.state !== "success") throw requestError(result);
    body.value = "";
    await router.push(`/post/${result.data.post_view.post.id}`);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("post_create_failed", { defaultValue: "Unable to create post." });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.form-page {
  max-width: 54rem;
  margin: 0 auto;
}
.eyebrow {
  margin: 0;
  color: var(--color-on-surface-variant);
}
h1 {
  margin: 0.25rem 0 1rem;
}
.form-card {
  --card-padding: clamp(1rem, 3vw, 2rem);
  --card-border-radius: 0.75rem;
  --card-content-padding: 0;
  --card-content-margin: 0;
}
.form-content {
  display: grid;
  gap: 1.1rem;
}
.community-search {
  display: grid;
  gap: 0.45rem;
  font-weight: 600;
}
.community-search :deep(.var-auto-complete) {
  font-weight: 400;
}
.community-search small {
  color: var(--color-on-surface-variant);
  font-weight: 400;
}
.field {
  display: grid;
  gap: 0.45rem;
}
.check {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.community-preview {
  margin: 0;
  color: var(--color-on-surface-variant);
}
.error {
  color: var(--color-danger);
}
</style>
