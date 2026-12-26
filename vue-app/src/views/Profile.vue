<template>
  <section
    v-if="profile"
    class="profile-page page-shell"
    aria-labelledby="page-title"
  >
    <SocialLayout width="feed">
      <div class="profile-main page-stack">
        <var-paper
          class="profile-header surface-panel"
          variant="standard"
          :elevation="1"
          :radius="4"
        >
          <div
            v-if="profile.person_view.person.banner"
            class="entity-banner"
            :style="{
              backgroundImage: 'url(' + profile.person_view.person.banner + ')',
            }"
          />
          <VarletImage
            v-if="profile.person_view.person.avatar"
            class="avatar"
            :src="profile.person_view.person.avatar"
            :alt="
              profile.person_view.person.display_name ||
              profile.person_view.person.name
            "
            width="5rem"
            height="5rem"
            radius="50%"
            fit="cover"
          />
          <PageHeader
            class="profile-identity"
            :eyebrow="profile.person_view.person.name"
            :title="
              profile.person_view.person.display_name ||
              profile.person_view.person.name
            "
          >
            <template #meta>
              <p class="meta">
                {{ profile.person_view.person.ap_id }}
                <CakeDayBadge
                  :published-at="profile.person_view.person.published_at"
                  :name="
                    profile.person_view.person.display_name ||
                    profile.person_view.person.name
                  "
                />
              </p>
            </template>
            <template #actions>
              <div class="profile-actions">
                <var-button
                  v-if="myUser && !isMe"
                  type="primary"
                  @click="sendMessage"
                  >{{
                    t("send_message", { defaultValue: "Send message" })
                  }}</var-button
                >
                <RouterLink v-if="isMe" to="/settings"
                  ><var-button type="primary">{{
                    t("settings")
                  }}</var-button></RouterLink
                >
                <var-menu
                  v-if="hasProfileMenu"
                  trigger="click"
                  placement="bottom-end"
                  :offset-y="6"
                >
                  <var-button class="profile-more-button" type="default">{{
                    t("more", { defaultValue: "More" })
                  }}</var-button>
                  <template #menu>
                    <div class="profile-more-menu">
                      <RouterLink
                        v-if="myUser?.local_user_view.local_user.admin && !isMe"
                        :to="{
                          path: '/modlog',
                          query: { userId: profile.person_view.person.id },
                        }"
                        >{{
                          t("user_moderation_history", {
                            user: profile.person_view.person.name,
                          })
                        }}</RouterLink
                      >
                      <a
                        v-if="myUser && !isMe && matrixLink"
                        :href="matrixLink"
                        target="_blank"
                        rel="noopener noreferrer"
                        >{{ t("send_secure_message") }}</a
                      >
                      <var-button
                        v-if="myUser && !isMe"
                        type="default"
                        text
                        :disabled="busy"
                        @click="toggleBlock"
                        >{{
                          blocked
                            ? t("unblock", { defaultValue: "Unblock" })
                            : t("block", { defaultValue: "Block" })
                        }}</var-button
                      >
                      <var-button
                        v-if="
                          myUser?.local_user_view.local_user.admin &&
                          profile.person_view.person.local
                        "
                        type="default"
                        text
                        @click="viewRegistration"
                        >{{ t("view_registration") }}</var-button
                      >
                      <var-button
                        v-if="value('viewType', 'all') === 'all'"
                        type="default"
                        text
                        @click="openRssFeed"
                        >RSS</var-button
                      >
                    </div>
                  </template>
                </var-menu>
              </div>
            </template>
          </PageHeader>
          <div
            v-if="profile.person_view.person.bio"
            class="profile-bio-summary"
          >
            <MarkdownContent :source="profile.person_view.person.bio" />
          </div>
          <dl class="profile-stats">
            <div>
              <dt>{{ t("posts") }}</dt>
              <dd>{{ profile.person_view.person.post_count }}</dd>
            </div>
            <div>
              <dt>{{ t("comments") }}</dt>
              <dd>{{ profile.person_view.person.comment_count }}</dd>
            </div>
            <div>
              <dt>{{ t("joined", { defaultValue: "Joined" }) }}</dt>
              <dd>
                {{
                  formatDateTime(profile.person_view.person.published_at, {
                    dateStyle: "medium",
                  })
                }}
              </dd>
            </div>
          </dl>
        </var-paper>
        <var-popup v-model:show="registrationOpen">
          <SpacedVarCard
            class="registration-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="registration-title"
          >
            <template #title
              ><span id="registration-title">{{
                t("registration_for_user", {
                  name:
                    profile.person_view.person.display_name ||
                    profile.person_view.person.name,
                })
              }}</span></template
            >
            <p v-if="registrationLoading" role="status">
              {{ t("loading_registration") }}
            </p>
            <p v-else-if="registrationEmpty" role="status">
              {{ t("no_registration_application") }}
            </p>
            <p v-else-if="registrationError" role="alert">
              {{ registrationError }}
            </p>
            <MarkdownContent
              v-else-if="registrationAnswer !== undefined"
              :source="registrationAnswer"
            />
            <var-button @click="registrationOpen = false">{{
              t("close")
            }}</var-button>
          </SpacedVarCard>
        </var-popup>
        <details v-if="myUser && !isMe" class="profile-management">
          <summary>
            {{ t("management", { defaultValue: "Management" }) }}
          </summary>
          <SpacedVarCard class="profile-admin-actions">
            <form class="action-form" @submit.prevent="savePersonNote">
              <label
                >{{
                  t("create_user_note", {
                    defaultValue: "Note about this user",
                  })
                }}
                <var-input
                  v-model="personNote"
                  :aria-label="
                    t('create_user_note', {
                      defaultValue: 'Note about this user',
                    })
                  "
                />
              </label>
              <var-button
                type="primary"
                native-type="submit"
                :disabled="busy"
                >{{ t("save", { defaultValue: "Save note" }) }}</var-button
              >
            </form>
            <div
              v-if="myUser.local_user_view.local_user.admin"
              class="action-form"
            >
              <div class="profile-actions">
                <var-button
                  type="primary"
                  :disabled="busy"
                  @click="toggleAdministrator"
                >
                  {{
                    t(
                      profile.person_view.is_admin
                        ? "remove_as_admin"
                        : "appoint_as_admin",
                      {
                        defaultValue: profile.person_view.is_admin
                          ? "Remove administrator"
                          : "Make administrator",
                      },
                    )
                  }}
                </var-button>
              </div>
              <form
                v-if="!profile.person_view.is_admin"
                class="action-form"
                @submit.prevent="updateBan"
              >
                <template v-if="!profile.person_view.banned">
                  <var-input
                    v-model="banReason"
                    :label="t('reason')"
                    :aria-label="t('reason')"
                  />
                  <var-input
                    v-model="banDays"
                    type="number"
                    :label="t('number_of_days')"
                    :aria-label="t('number_of_days')"
                  />
                  <var-checkbox v-model="removeBanContent">{{
                    t("remove_content")
                  }}</var-checkbox>
                </template>
                <var-button
                  type="danger"
                  native-type="submit"
                  :disabled="
                    busy || (!profile.person_view.banned && !banReason.trim())
                  "
                >
                  {{ profile.person_view.banned ? t("unban") : t("ban") }}
                </var-button>
              </form>
              <form
                v-if="!profile.person_view.is_admin"
                class="action-form"
                @submit.prevent="purgePerson"
              >
                <label
                  >{{ t("reason", { defaultValue: "Reason" }) }}
                  <var-input
                    v-model="purgeReason"
                    :aria-label="
                      t('purge_user_reason', { defaultValue: 'Purge reason' })
                    "
                  />
                </label>
                <var-button
                  type="danger"
                  native-type="submit"
                  :disabled="busy || !purgeReason.trim()"
                >
                  {{ t("purge_user", { defaultValue: "Purge user" }) }}
                </var-button>
              </form>
            </div>
            <p v-if="error" class="error" role="alert">{{ error }}</p>
            <p v-if="adminNotice" role="status">{{ adminNotice }}</p>
          </SpacedVarCard>
        </details>
        <var-paper
          class="profile-toolbar"
          variant="standard"
          :elevation="1"
          :radius="4"
        >
          <var-segmented-buttons
            :model-value="value('contentType', 'all')"
            :options="contentTypes"
            :checkmark="false"
            size="small"
            @update:model-value="setContentType"
          />
          <LocalizedSelect
            v-if="isMe && value('contentType', 'all') !== 'uploads'"
            hide-label
            :label="t('view', { defaultValue: 'Collection' })"
            :model-value="value('viewType', 'all')"
            :options="viewTypes"
            @update:model-value="setQuery('viewType', $event)"
          />
        </var-paper>
        <CursorPagination
          :previous="page?.prev_page"
          :next="page?.next_page"
          :loading="navigationPending"
          :error="cursorError"
          @change="updateCursor"
          @retry="retryCursor"
        >
          <div v-if="uploads.length" class="upload-grid">
            <SpacedVarCard
              v-for="image in uploads"
              :key="image.local_image.pictrs_alias"
            >
              <VarletImage
                class="upload-image"
                :src="pictrsThumbnail(imageUrl(image.local_image.pictrs_alias))"
                :preview-src="imageUrl(image.local_image.pictrs_alias)"
                alt=""
              />
              <template #extra
                ><RouterLink v-if="image.post" :to="`/post/${image.post.id}`">{{
                  image.post.name
                }}</RouterLink></template
              >
            </SpacedVarCard>
          </div>
          <PostFeed v-if="posts.length" :posts="posts" />
          <CommentFeed
            v-if="comments.length"
            :comments="comments"
            :empty-text="
              t('no_comments', { defaultValue: 'No comments found.' })
            "
          />
          <SpacedVarCard
            v-if="!posts.length && !comments.length && !uploads.length"
            ><p>
              {{ t("no_content", { defaultValue: "No content found." }) }}
            </p></SpacedVarCard
          >
        </CursorPagination>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
      </div>
      <template #rail>
        <ContextRail :label="t('about', { defaultValue: 'About' })">
          <SpacedVarCard class="profile-about">
            <template #title>{{
              t("about", { defaultValue: "About" })
            }}</template>
            <MarkdownContent
              v-if="profile.person_view.person.bio"
              class="markdown"
              :source="profile.person_view.person.bio"
            />
            <p class="profile-about__meta">
              {{ profile.person_view.person.ap_id }}
            </p>
            <p class="profile-about__joined">
              {{ t("joined", { defaultValue: "Joined" }) }}:
              {{
                formatDateTime(profile.person_view.person.published_at, {
                  dateStyle: "medium",
                })
              }}
            </p>
          </SpacedVarCard>

          <section v-if="moderates.length" class="profile-section">
            <h2>{{ t("moderates", { defaultValue: "Moderates" }) }}</h2>
            <div class="link-list">
              <RouterLink
                v-for="item in moderates"
                :key="item.community.id"
                :to="objectPath('community', item.community)"
                >{{ item.community.title }}</RouterLink
              >
            </div>
          </section>
          <section
            v-if="isMe && myUser?.follows?.length"
            class="profile-section"
          >
            <h2>{{ t("subscribed") }}</h2>
            <div class="link-list">
              <RouterLink
                v-for="item in myUser.follows"
                :key="item.community.id"
                :to="objectPath('community', item.community)"
              >
                {{ item.community.title || item.community.name }}
              </RouterLink>
            </div>
          </section>
          <section v-if="multiCommunities.length" class="profile-section">
            <h2>
              {{
                t("multi_communities", { defaultValue: "Multi-communities" })
              }}
            </h2>
            <div class="link-list">
              <RouterLink
                v-for="item in multiCommunities"
                :key="item.multi.id"
                :to="objectPath('multi', item.multi)"
                >{{ item.multi.title || item.multi.name }}</RouterLink
              >
            </div>
          </section>
        </ContextRail>
      </template>
    </SocialLayout>
  </section>
  <SpacedVarCard v-else
    ><h1>
      {{ t("person_not_found", { defaultValue: "Person not found" }) }}
    </h1></SpacedVarCard
  >
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { computed, ref, watch } from "vue";
import type {
  GetPersonDetailsResponse,
  LocalImageView,
  MyUserInfo,
  PagedResponse,
  PostCommentCombinedView,
  PostView,
  CommentView,
} from "lemmy-js-client";
import { RouterLink, useRouter } from "vue-router";
import CommentFeed from "../components/CommentFeed.vue";
import CursorPagination from "../components/CursorPagination.vue";
import ContextRail from "../components/layout/ContextRail.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import SocialLayout from "../components/layout/SocialLayout.vue";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import MarkdownContent from "../components/MarkdownContent.vue";
import PostFeed from "../components/PostFeed.vue";
import VarletImage from "../components/VarletImage.vue";
import SpacedVarCard from "../components/SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { navigationPending, reloadCurrentRoute } from "../router";
import { lemmyApi, requestError } from "../services/api";
import { pictrsThumbnail } from "../services/markdown";
import { confirmWithVarlet } from "../services/confirmation";

type ProfileData = {
  person: GetPersonDetailsResponse;
  myUser?: MyUserInfo;
  isMe: boolean;
  viewType: string;
  contentType: string;
  items?: PagedResponse<PostCommentCombinedView | PostView>;
  uploads?: PagedResponse<LocalImageView>;
};
const { route, data, updateQuery, updateCursor, cursorError, retryCursor } =
  useRouteData<ProfileData>();
const router = useRouter();
const { t, formatDateTime } = useLocalization();
const profile = computed(() => data.value?.person);
const matrixLink = computed(() => {
  const matrixId = profile.value?.person_view.person.matrix_user_id;
  return matrixId
    ? `https://matrix.to/#/${encodeURIComponent(matrixId)}`
    : undefined;
});
const myUser = computed(() => data.value?.myUser);
const isMe = computed(() => data.value?.isMe ?? false);
const page = computed(() => data.value?.items ?? data.value?.uploads);
const uploads = computed(() => data.value?.uploads?.items ?? []);
const moderates = computed(() => profile.value?.moderates ?? []);
const multiCommunities = computed(
  () => profile.value?.multi_communities_created ?? [],
);
const hasProfileMenu = computed(() =>
  Boolean(
    (myUser.value?.local_user_view.local_user.admin && !isMe.value) ||
    (myUser.value && !isMe.value && matrixLink.value) ||
    (myUser.value && !isMe.value) ||
    (myUser.value?.local_user_view.local_user.admin &&
      profile.value?.person_view.person.local) ||
    value("viewType", "all") === "all",
  ),
);
const allItems = computed(() => data.value?.items?.items ?? []);
const posts = computed<PostView[]>(() =>
  allItems.value.flatMap(item =>
    "type_" in item ? (item.type_ === "post" ? [item] : []) : [item],
  ),
);
const comments = computed<CommentView[]>(() =>
  allItems.value.flatMap(item =>
    "type_" in item && item.type_ === "comment" ? [item] : [],
  ),
);
const blocked = ref(
  Boolean(profile.value?.person_view.person_actions?.blocked_at),
);
const busy = ref(false);
const error = ref("");
const personNote = ref("");
const purgeReason = ref("");
const banReason = ref("");
const banDays = ref("");
const removeBanContent = ref(false);
const adminNotice = ref("");
const registrationOpen = ref(false);
const registrationLoading = ref(false);
const registrationEmpty = ref(false);
const registrationError = ref("");
const registrationAnswer = ref<string>();
let registrationRequest = 0;
watch(
  profile,
  value => {
    blocked.value = Boolean(value?.person_view.person_actions?.blocked_at);
    personNote.value = value?.person_view.person_actions?.note ?? "";
    registrationRequest++;
    registrationOpen.value = false;
    registrationLoading.value = false;
    registrationEmpty.value = false;
    registrationAnswer.value = undefined;
    registrationError.value = "";
  },
  { immediate: true },
);
const contentTypes = computed(() =>
  (isMe.value
    ? ["all", "posts", "comments", "uploads"]
    : ["all", "posts", "comments"]
  ).map(value => ({
    label: t(value, { defaultValue: value }),
    value,
  })),
);
const viewTypes = ["all", "saved", "liked", "read", "hidden"].map(value => ({
  label: t(value, { defaultValue: value }),
  value,
}));
function value(key: string, fallback: string) {
  const current = route.query[key];
  return typeof current === "string" ? current : fallback;
}
function imageUrl(alias: string) {
  return `/api/v4/image/${encodeURIComponent(alias)}`;
}
function sendMessage() {
  const personId = profile.value?.person_view.person.id;
  if (personId) void router.push(`/create_private_message/${personId}`);
}
function openRssFeed() {
  const name =
    typeof route.params.username === "string"
      ? route.params.username
      : undefined;
  if (name) window.location.assign(`/feeds/u/${encodeURIComponent(name)}.xml`);
}
async function viewRegistration() {
  const person = profile.value?.person_view.person;
  if (!person?.local || !myUser.value?.local_user_view.local_user.admin) return;
  registrationOpen.value = true;
  registrationLoading.value = true;
  registrationEmpty.value = false;
  registrationError.value = "";
  registrationAnswer.value = undefined;
  const requestId = ++registrationRequest;
  try {
    const result = await lemmyApi.getRegistrationApplication({
      person_id: person.id,
    });
    if (result.state !== "success") throw requestError(result);
    if (requestId === registrationRequest)
      registrationAnswer.value =
        result.data.registration_application.registration_application.answer;
  } catch (cause) {
    if (requestId === registrationRequest) {
      if (cause instanceof Error && cause.name === "not_found") {
        registrationEmpty.value = true;
        registrationError.value = "";
      } else {
        registrationError.value = t("fetch_registration_error");
      }
    }
  } finally {
    if (requestId === registrationRequest) registrationLoading.value = false;
  }
}
function setQuery(key: string, next: string | number | Array<string | number>) {
  if (typeof next === "string" || typeof next === "number")
    void updateQuery({ [key]: String(next) });
}
function setContentType(next: string) {
  const query: Record<string, string | undefined> = { contentType: next };
  if (next === "uploads") query.viewType = undefined;
  void updateQuery(query);
}
async function toggleBlock() {
  const person = profile.value?.person_view.person;
  if (!person) return;
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.blockPerson({
      person_id: person.id,
      block: !blocked.value,
    });
    if (result.state !== "success") throw requestError(result);
    blocked.value = Boolean(result.data.person_view.person_actions?.blocked_at);
    void reloadCurrentRoute(router);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to update block settings.",
          });
  } finally {
    busy.value = false;
  }
}
async function savePersonNote() {
  const person = profile.value?.person_view.person;
  if (!person) return;
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.notePerson({
      person_id: person.id,
      note: personNote.value,
    });
    if (result.state !== "success") throw requestError(result);
    adminNotice.value = t("user_note_saved", {
      defaultValue: "User note saved.",
    });
    void reloadCurrentRoute(router);
  } catch (cause) {
    error.value =
      cause instanceof Error ? cause.message : "Unable to save user note.";
  } finally {
    busy.value = false;
  }
}
async function toggleAdministrator() {
  const person = profile.value?.person_view.person;
  if (!person || !myUser.value?.local_user_view.local_user.admin) return;
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.addAdmin({
      person_id: person.id,
      added: !profile.value!.person_view.is_admin,
    });
    if (result.state !== "success") throw requestError(result);
    profile.value!.person_view.is_admin = !profile.value!.person_view.is_admin;
    adminNotice.value = t("admin_membership_updated", {
      defaultValue: "Administrator membership updated.",
    });
    void reloadCurrentRoute(router);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : "Unable to update administrator membership.";
  } finally {
    busy.value = false;
  }
}
async function updateBan() {
  const personView = profile.value?.person_view;
  if (
    !personView ||
    isMe.value ||
    personView.is_admin ||
    !myUser.value?.local_user_view.local_user.admin
  )
    return;
  const ban = !personView.banned;
  if (ban && !banReason.value.trim()) return;
  const days = Number(banDays.value);
  if (banDays.value && (!Number.isFinite(days) || days < 0)) {
    error.value = t("invalid", { defaultValue: "Invalid value" });
    return;
  }
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.banPerson({
      person_id: personView.person.id,
      ban,
      reason: banReason.value.trim(),
      remove_or_restore_data: ban ? removeBanContent.value : true,
      expires_at:
        ban && days > 0
          ? Math.floor(Date.now() / 1000 + days * 86400)
          : undefined,
    });
    if (result.state !== "success") throw requestError(result);
    profile.value!.person_view = result.data.person_view;
    banReason.value = "";
    banDays.value = "";
    removeBanContent.value = false;
    void reloadCurrentRoute(router);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to update ban." });
  } finally {
    busy.value = false;
  }
}
async function purgePerson() {
  const person = profile.value?.person_view.person;
  if (
    !person ||
    !myUser.value?.local_user_view.local_user.admin ||
    !purgeReason.value.trim()
  )
    return;
  const confirmed = await confirmWithVarlet(
    t("purge_person_confirm", {
      defaultValue: `Permanently purge ${person.name} and their content?`,
      name: person.name,
    }),
    t("purge", { defaultValue: "Purge" }),
    t("cancel", { defaultValue: "Cancel" }),
  );
  if (!confirmed) return;
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.purgePerson({
      person_id: person.id,
      reason: purgeReason.value.trim(),
    });
    if (result.state !== "success") throw requestError(result);
    await router.replace("/");
  } catch (cause) {
    error.value =
      cause instanceof Error ? cause.message : "Unable to purge user.";
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.registration-dialog {
  width: min(36rem, 90vw);
  padding: var(--space-4);
  --card-border-radius: var(--radius-md);
}
.profile-page {
  display: grid;
  gap: var(--space-5);
}
.profile-header {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  align-items: center;
  padding: var(--space-4);
}
.entity-banner {
  flex-basis: 100%;
  height: 120px;
  border-radius: var(--radius-sm);
  background-position: center;
  background-size: cover;
}
.profile-main {
  min-width: 0;
}
.profile-identity {
  flex: 1;
  min-width: 12rem;
}
.profile-bio-summary {
  flex-basis: 100%;
  max-height: 4.5em;
  overflow: hidden;
  color: var(--text-secondary);
  line-height: 1.5;
}
.profile-bio-summary :deep(p) {
  margin: 0;
}
.profile-stats {
  display: flex;
  flex-basis: 100%;
  flex-wrap: wrap;
  gap: var(--space-4);
  margin: 0;
  padding-top: var(--space-2);
  border-top: 1px solid var(--divider);
}
.profile-stats div {
  display: grid;
  gap: 0.1rem;
}
.profile-stats dt {
  color: var(--text-secondary);
  font-size: var(--font-size-overline);
  line-height: var(--line-height-overline);
  text-transform: uppercase;
}
.profile-stats dd {
  margin: 0;
  font-weight: var(--weight-emphasis);
}
.profile-toolbar {
  position: sticky;
  top: var(--shell-topbar-height);
  z-index: var(--z-feed-toolbar, 20);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  background: var(--surface-panel);
}
.profile-toolbar :deep(.localized-select) {
  min-width: 0;
}
.profile-management {
  padding: var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--surface-card);
}
.profile-management summary {
  cursor: pointer;
  font-weight: var(--weight-medium);
}
.profile-management[open] summary {
  margin-bottom: var(--space-3);
}
.profile-management :deep(.profile-admin-actions) {
  --card-padding: var(--space-3);
}
.profile-more-menu {
  display: grid;
  gap: var(--space-1);
  width: min(18rem, calc(100vw - 2rem));
  padding: var(--space-2);
}
.profile-more-menu a {
  display: flex;
  align-items: center;
  min-height: 40px;
  padding-inline: var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  text-decoration: none;
}
.profile-more-menu a:hover {
  background: var(--surface-hover);
}
.profile-more-menu :deep(.var-button) {
  justify-content: flex-start;
  min-height: 40px;
}
.profile-about__meta,
.profile-about__joined {
  margin: var(--space-2) 0 0;
  overflow-wrap: anywhere;
  color: var(--text-secondary);
  font-size: var(--font-size-body-2);
}
.avatar {
  width: 5rem;
  height: 5rem;
  border-radius: 50%;
  object-fit: cover;
}
.meta {
  color: var(--text-secondary);
  margin: 0;
  overflow-wrap: anywhere;
}
.profile-actions,
.link-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  align-items: center;
}
.profile-admin-actions,
.action-form {
  display: grid;
  gap: var(--space-3);
}
.action-form label {
  display: grid;
  gap: var(--space-2);
}
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
  gap: var(--space-3);
}
.stats :deep(.var-card__content) {
  display: grid;
  gap: 0.3rem;
}
.stats strong {
  font-size: var(--font-size-title);
  line-height: var(--line-height-title);
}
.profile-section {
  display: grid;
  gap: var(--space-2);
}
.profile-section h2 {
  margin: 0;
  font-size: var(--font-size-title);
  line-height: var(--line-height-title);
}
.bio {
  --card-padding: var(--space-4);
  --card-content-padding: 0;
  --card-content-margin: 0;
}
.bio :deep(.markdown) {
  color: var(--text-primary);
}
.markdown :deep(img) {
  max-width: 100%;
}
.upload-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
  gap: 1rem;
}
.upload-grid img {
  width: 100%;
  height: 12rem;
  object-fit: cover;
}
.error {
  color: var(--color-danger);
}
</style>
