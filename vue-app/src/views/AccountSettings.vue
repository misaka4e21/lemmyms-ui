<template>
  <section
    class="settings-page page-shell page-shell--standard"
    aria-labelledby="page-title"
  >
    <PageHeader
      :eyebrow="t('profile', { defaultValue: 'Account' })"
      :title="t('settings')"
      :intro="
        t('settings_description', {
          defaultValue:
            'Manage your profile and how Lemmy looks and behaves for you.',
        })
      "
    />

    <var-tabs
      v-model:active="activeTab"
      scrollable="auto"
      :aria-label="t('settings')"
    >
      <var-tab name="profile">{{
        t("profile", { defaultValue: "Profile" })
      }}</var-tab>
      <var-tab name="preferences">{{
        t("appearance", { defaultValue: "Preferences" })
      }}</var-tab>
      <var-tab name="blocks">{{
        t("blocks", { defaultValue: "Blocks" })
      }}</var-tab>
      <var-tab name="security">{{
        t("authentication", { defaultValue: "Security" })
      }}</var-tab>
    </var-tabs>

    <div v-show="activeTab === 'profile'" class="settings-tab-panel">
      <SpacedVarCard class="settings-card">
        <template #title>{{
          t("profile", { defaultValue: "Profile" })
        }}</template>
        <div class="profile-row">
          <VarletImage
            v-if="avatarPreview"
            class="avatar"
            :src="avatarPreview"
            :alt="t('avatar', { defaultValue: 'Avatar' })"
            width="4.5rem"
            height="4.5rem"
            radius="50%"
            fit="cover"
          />
          <span v-else class="avatar avatar-placeholder" aria-hidden="true">{{
            initials
          }}</span>
          <div class="avatar-actions">
            <label class="file-picker">
              {{ t("upload_avatar", { defaultValue: "Upload avatar" }) }}
              <var-uploader
                accept="image/*"
                :maxlength="1"
                hide-list
                :disabled="busy"
                @update:model-value="uploadAvatar"
              />
            </label>
            <var-button
              v-if="avatarPreview"
              type="default"
              :disabled="busy"
              @click="removeAvatar"
            >
              {{ t("delete", { defaultValue: "Remove" }) }}
            </var-button>
          </div>
        </div>
        <div class="banner-row">
          <VarletImage
            v-if="bannerPreview"
            class="profile-banner"
            :src="bannerPreview"
            :alt="t('banner', { defaultValue: 'Profile banner' })"
            width="100%"
            radius="8px"
            fit="cover"
          />
          <span v-else class="hint">{{
            t("banner", { defaultValue: "Profile banner" })
          }}</span>
          <label class="file-picker">
            {{ t("upload_banner", { defaultValue: "Upload banner" }) }}
            <var-uploader
              accept="image/*"
              :maxlength="1"
              hide-list
              :disabled="busy"
              @update:model-value="uploadBanner"
            />
          </label>
          <var-button
            v-if="bannerPreview"
            type="default"
            :disabled="busy"
            @click="removeBanner"
          >
            {{ t("delete", { defaultValue: "Remove" }) }}
          </var-button>
        </div>
        <div class="form-grid">
          <label
            >{{ t("display_name", { defaultValue: "Display name" })
            }}<var-input v-model="form.display_name" maxlength="200"
          /></label>
          <label
            >{{ t("email") }}<var-input v-model="form.email" type="email"
          /></label>
          <label
            >{{ t("matrix_user_id", { defaultValue: "Matrix user ID" })
            }}<var-input v-model="form.matrix_user_id"
          /></label>
          <label class="wide"
            >{{ t("bio", { defaultValue: "Bio" })
            }}<var-input
              v-model="form.bio"
              textarea
              :autosize="{ minRows: 3, maxRows: 8 }"
          /></label>
        </div>
      </SpacedVarCard>
    </div>

    <div v-show="activeTab === 'preferences'" class="settings-tab-panel">
      <SpacedVarCard class="settings-card">
        <template #title>{{
          t("appearance", { defaultValue: "Appearance and feeds" })
        }}</template>
        <div class="form-grid">
          <LocalizedSelect
            :label="t('theme')"
            :model-value="form.theme ?? 'system'"
            :options="themeOptions"
            @update:model-value="setSetting('theme', $event)"
          />
          <LocalizedSelect
            :label="t('language')"
            :model-value="form.interface_language ?? 'en'"
            :options="languageOptions"
            @update:model-value="setSetting('interface_language', $event)"
          />
          <LocalizedSelect
            :label="t('default_listing_type', { defaultValue: 'Default feed' })"
            :model-value="form.default_listing_type ?? 'local'"
            :options="listingOptions"
            @update:model-value="setSetting('default_listing_type', $event)"
          />
          <LocalizedSelect
            :label="
              t('post_listing_mode', { defaultValue: 'Post display mode' })
            "
            :model-value="form.post_listing_mode ?? 'list'"
            :options="modeOptions"
            @update:model-value="setSetting('post_listing_mode', $event)"
          />
          <LocalizedSelect
            :label="t('default_post_sort_type', { defaultValue: 'Post sort' })"
            :model-value="form.default_post_sort_type ?? 'active'"
            :options="postSortOptions"
            @update:model-value="setSetting('default_post_sort_type', $event)"
          />
          <LocalizedSelect
            :label="
              t('default_comment_sort_type', { defaultValue: 'Comment sort' })
            "
            :model-value="form.default_comment_sort_type ?? 'hot'"
            :options="commentSortOptions"
            @update:model-value="
              setSetting('default_comment_sort_type', $event)
            "
          />
          <LocalizedSelect
            :label="t('low_bandwidth_mode', { defaultValue: 'Media loading' })"
            :model-value="form.low_bandwidth_mode ?? 'auto'"
            :options="bandwidthOptions"
            @update:model-value="setSetting('low_bandwidth_mode', $event)"
          />
          <LocalizedSelect
            :label="t('community_invitation_preference')"
            :model-value="
              form.community_invitation_preference ?? 'invitation_only'
            "
            :options="invitationPreferenceOptions"
            @update:model-value="
              setSetting('community_invitation_preference', $event)
            "
          />
          <LocalizedSelect
            :label="t('show_downvotes', { defaultValue: 'Downvote display' })"
            :model-value="form.show_downvotes ?? 'show'"
            :options="downvoteOptions"
            @update:model-value="setSetting('show_downvotes', $event)"
          />
          <DiscussionLanguageSelect
            :label="
              t('discussion_languages', {
                defaultValue: 'Discussion languages',
              })
            "
            :model-value="form.discussion_languages ?? []"
            :options="discussionLanguageOptions"
            @update:model-value="setSetting('discussion_languages', $event)"
          />
          <label
            >{{ t("default_items_per_page", { defaultValue: "Items per page" })
            }}<var-input
              :model-value="String(form.default_items_per_page ?? '')"
              type="number"
              min="1"
              max="100"
              @update:model-value="
                form.default_items_per_page = Number($event)
              "
          /></label>
          <TimeRangeFilter
            :model-value="`${form.default_post_time_range_seconds ?? 0}seconds`"
            @update:model-value="
              setSetting(
                'default_post_time_range_seconds',
                durationSeconds($event),
              )
            "
          />
        </div>
        <div class="toggles">
          <label
            v-for="item in preferenceToggles"
            :key="item.key"
            class="toggle"
          >
            <var-checkbox v-model="form[item.key]" />
            <span>{{ item.label }}</span>
          </label>
        </div>
        <label class="keywords">
          {{
            t("blocking_keywords", {
              defaultValue: "Hide content containing these words",
            })
          }}
          <var-input
            v-model="keywordText"
            textarea
            :autosize="{ minRows: 2, maxRows: 6 }"
          />
        </label>
      </SpacedVarCard>
    </div>

    <div v-show="activeTab === 'security'" class="settings-tab-panel">
      <SpacedVarCard class="settings-card">
        <template #title>{{
          t("change_password", { defaultValue: "Change password" })
        }}</template>
        <p class="intro">
          {{
            t("password_change_signout", {
              defaultValue:
                "Changing your password signs out other sessions. You will need to sign in again.",
            })
          }}
        </p>
        <div class="form-grid">
          <label
            >{{ t("current_password", { defaultValue: "Current password" })
            }}<var-input
              v-model="oldPassword"
              type="password"
              autocomplete="current-password"
          /></label>
          <label
            >{{ t("new_password", { defaultValue: "New password" })
            }}<var-input
              v-model="newPassword"
              type="password"
              autocomplete="new-password"
          /></label>
          <label
            >{{ t("verify_password", { defaultValue: "Confirm new password" })
            }}<var-input
              v-model="newPasswordVerify"
              type="password"
              autocomplete="new-password"
          /></label>
        </div>
        <div class="actions">
          <var-button
            type="default"
            :disabled="
              busy || !oldPassword || !newPassword || !newPasswordVerify
            "
            @click="changePassword"
          >
            {{ t("change_password", { defaultValue: "Change password" }) }}
          </var-button>
        </div>
      </SpacedVarCard>
    </div>

    <div v-show="activeTab === 'blocks'" class="settings-tab-panel">
      <SpacedVarCard class="settings-card">
        <template #title>{{
          t("blocks", { defaultValue: "Blocks" })
        }}</template>
        <PersonalBlocks v-if="myUser" :user="myUser" />
      </SpacedVarCard>

      <InvitationManager />
    </div>

    <div v-show="activeTab === 'security'" class="settings-tab-panel">
      <SpacedVarCard class="settings-card">
        <template #title>{{
          t("authentication", { defaultValue: "Account security and backup" })
        }}</template>
        <AccountSecurity v-if="myUser" :user="myUser" />
      </SpacedVarCard>
    </div>

    <p v-if="error" class="message error" role="alert">{{ error }}</p>
    <p v-if="notice" class="message success" role="status">{{ notice }}</p>
    <div
      v-if="activeTab === 'profile' || activeTab === 'preferences'"
      class="actions"
    >
      <var-button type="primary" :disabled="busy" @click="save">
        {{ busy ? t("saving", { defaultValue: "Saving…" }) : t("save") }}
      </var-button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import type { Language, MyUserInfo, SaveUserSettings } from "lemmy-js-client";
import PageHeader from "../components/layout/PageHeader.vue";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import DiscussionLanguageSelect from "../components/DiscussionLanguageSelect.vue";
import TimeRangeFilter from "../components/TimeRangeFilter.vue";
import InvitationManager from "../components/InvitationManager.vue";
import AccountSecurity from "../components/AccountSecurity.vue";
import PersonalBlocks from "../components/PersonalBlocks.vue";
import VarletImage from "../components/VarletImage.vue";
import { useRouter } from "vue-router";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { reloadCurrentRoute } from "../router";
import { apiSend, lemmyApi, requestError } from "../services/api";
import { supportedLanguages } from "../services/localization";
import { setPreference } from "../services/preferences";
import { durationSeconds } from "../services/timeRange";
import {
  clearSession,
  setInfiniteScrollEnabled,
  updateCurrentUserCollections,
  updateCurrentUserPerson,
  updateCurrentUserSettings,
} from "../services/session";
import { applyTheme, legacyThemeNames } from "../services/theme";

type AccountSettingsData = { myUser: MyUserInfo; allLanguages: Language[] };
const { data } = useRouteData<AccountSettingsData>();
const myUser = computed(() => data.value?.myUser);
const { t, localization } = useLocalization();
const router = useRouter();
const activeTab = ref("profile");
const form = reactive<SaveUserSettings>({});
const avatarPreview = ref("");
const bannerPreview = ref("");
const keywordText = ref("");
const busy = ref(false);
const error = ref("");
const notice = ref("");
const availableThemes = ref<string[]>(legacyThemeNames);
const oldPassword = ref("");
const newPassword = ref("");
const newPasswordVerify = ref("");
const initials = computed(() =>
  (
    myUser.value?.local_user_view.person.display_name ||
    myUser.value?.local_user_view.person.name ||
    "?"
  )
    .slice(0, 1)
    .toUpperCase(),
);
onMounted(() => {
  void fetch("/css/themelist")
    .then(response => (response.ok ? response.json() : []))
    .then((themes: unknown) => {
      if (Array.isArray(themes))
        availableThemes.value = [
          ...new Set([
            ...legacyThemeNames,
            ...themes.filter(
              (item): item is string => typeof item === "string",
            ),
          ]),
        ];
    })
    .catch(() => undefined);
});

watch(
  data,
  value => {
    const user = value?.myUser.local_user_view.local_user;
    const person = value?.myUser.local_user_view.person;
    if (!user || !person) return;
    Object.assign(form, {
      display_name: person.display_name ?? "",
      email: user.email ?? "",
      matrix_user_id: person.matrix_user_id ?? "",
      bio: person.bio ?? "",
      theme: user.theme,
      interface_language: user.interface_language,
      default_listing_type: user.default_listing_type,
      post_listing_mode: user.post_listing_mode,
      default_post_sort_type: user.default_post_sort_type,
      default_post_time_range_seconds:
        user.default_post_time_range_seconds ?? 0,
      default_comment_sort_type: user.default_comment_sort_type,
      default_items_per_page: user.default_items_per_page,
      show_nsfw: user.show_nsfw,
      blur_nsfw: user.blur_nsfw,
      show_avatars: user.show_avatars,
      show_media: user.show_media,
      low_bandwidth_mode: user.low_bandwidth_mode,
      community_invitation_preference:
        user.community_invitation_preference ?? "invitation_only",
      show_read_posts: user.show_read_posts,
      show_bot_accounts: user.show_bot_accounts,
      send_notifications_to_email: user.send_notifications_to_email,
      open_links_in_new_tab: user.open_links_in_new_tab,
      infinite_scroll_enabled: user.infinite_scroll_enabled,
      animated_images_enabled: user.animated_images_enabled,
      private_messages_enabled: user.private_messages_enabled,
      collapse_bot_comments: user.collapse_bot_comments,
      show_score: user.show_score,
      show_upvotes: user.show_upvotes,
      show_downvotes: user.show_downvotes,
      show_upvote_percentage: user.show_upvote_percentage,
      auto_mark_fetched_posts_as_read: user.auto_mark_fetched_posts_as_read,
      hide_posts_with_media: user.hide_posts_with_media,
      show_person_votes: user.show_person_votes,
      discussion_languages: value.myUser.discussion_languages,
      blocking_keywords: value.myUser.keyword_blocks,
      bot_account: person.bot_account,
    });
    keywordText.value = value.myUser.keyword_blocks.join("\n");
    avatarPreview.value = person.avatar ?? "";
    bannerPreview.value = person.banner ?? "";
  },
  { immediate: true },
);

const languageOptions = computed(() => {
  const selected = form.interface_language || "en";
  const languages: { label: string; value: string }[] = supportedLanguages.map(
    language => ({
      label: language.name,
      value: language.code,
    }),
  );
  if (!languages.some(language => language.value === selected)) {
    languages.push({ label: selected, value: selected });
  }
  return languages;
});
const themeOptions = computed(() =>
  ["system", "light", "dark", ...availableThemes.value, form.theme || "system"]
    .filter((value, index, values) => values.indexOf(value) === index)
    .map(value => ({ label: t(value, { defaultValue: value }), value })),
);
const listingOptions = ["all", "local", "subscribed"].map(value => ({
  label: t(value, { defaultValue: value }),
  value,
}));
const modeOptions = ["list", "card", "small_card"].map(value => ({
  label: t(value, { defaultValue: value.replaceAll("_", " ") }),
  value,
}));
const postSortOptions = [
  "active",
  "hot",
  "new",
  "old",
  "top",
  "most_comments",
  "new_comments",
  "controversial",
  "scaled",
].map(value => ({
  label: t(value, { defaultValue: value.replaceAll("_", " ") }),
  value,
}));
const commentSortOptions = ["hot", "top", "new", "old", "controversial"].map(
  value => ({ label: t(value, { defaultValue: value }), value }),
);
const bandwidthOptions = ["auto", "never", "always"].map(value => ({
  label: t(value, { defaultValue: value }),
  value,
}));
const invitationPreferenceOptions = computed(() => [
  {
    label: t("community_invitation_allow_additions"),
    value: "allow_additions",
  },
  { label: t("community_invitation_only"), value: "invitation_only" },
  { label: t("community_invitation_reject_all"), value: "reject_all" },
]);
const downvoteOptions = ["show", "show_for_others", "hide"].map(value => ({
  label: t(value, { defaultValue: value.replaceAll("_", " ") }),
  value,
}));
const discussionLanguageOptions = computed(() =>
  (data.value?.allLanguages ?? []).map(language => ({
    label: language.name,
    value: language.id,
  })),
);
const preferenceToggles = computed(() =>
  [
    ["show_nsfw", "Show content with warnings"],
    ["blur_nsfw", "Blur content with warnings"],
    ["show_avatars", "Show avatars"],
    ["show_media", "Show media"],
    ["show_read_posts", "Show read posts"],
    ["show_bot_accounts", "Show bot accounts"],
    ["bot_account", "This account is a bot"],
    ["send_notifications_to_email", "Email notifications"],
    ["open_links_in_new_tab", "Open links in new tabs"],
    ["infinite_scroll_enabled", "Infinite scroll"],
    ["animated_images_enabled", "Animated images"],
    ["private_messages_enabled", "Allow private messages"],
    ["collapse_bot_comments", "Collapse bot comments"],
    ["show_score", "Show scores"],
    ["show_upvotes", "Show upvotes"],
    ["show_upvote_percentage", "Show vote percentages"],
    ["auto_mark_fetched_posts_as_read", "Mark fetched posts as read"],
    ["hide_posts_with_media", "Hide posts with media"],
    ["show_person_votes", "Show votes on profiles"],
  ].map(([key, label]) => ({
    key: key as keyof SaveUserSettings,
    label: t(key, { defaultValue: label }),
  })),
);

function setSetting(
  key: keyof SaveUserSettings,
  value: string | number | Array<string | number>,
) {
  (form as Record<string, unknown>)[key] = value;
}

async function save() {
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    form.blocking_keywords = keywordText.value
      .split("\n")
      .map(value => value.trim())
      .filter(Boolean);
    const result = await lemmyApi.saveUserSettings(form);
    if (result.state !== "success") throw requestError(result);
    const {
      display_name,
      bio,
      matrix_user_id,
      bot_account,
      discussion_languages,
      blocking_keywords,
      ...localSettings
    } = form;
    updateCurrentUserSettings(localSettings);
    updateCurrentUserPerson({
      display_name: display_name ?? undefined,
      bio: bio ?? undefined,
      matrix_user_id: matrix_user_id ?? undefined,
      bot_account: Boolean(bot_account),
    });
    updateCurrentUserCollections({
      ...(discussion_languages
        ? { discussion_languages: [...discussion_languages] }
        : {}),
      ...(blocking_keywords ? { keyword_blocks: [...blocking_keywords] } : {}),
    });
    setInfiniteScrollEnabled(Boolean(form.infinite_scroll_enabled));
    if (form.theme) applyTheme(String(form.theme));
    if (form.interface_language) {
      await localization.changeLanguage(form.interface_language);
      setPreference("interfaceLanguage", form.interface_language);
    }
    void reloadCurrentRoute(router);
    notice.value = t("saved", { defaultValue: "Settings saved." });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("save_failed", { defaultValue: "Unable to save settings." });
  } finally {
    busy.value = false;
  }
}

async function uploadAvatar(files: Array<{ file?: File }>) {
  const file = files[0]?.file;
  if (!file) return;
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.uploadUserAvatar({ image: file });
    if (result.state !== "success") throw requestError(result);
    avatarPreview.value = result.data.image_url;
    updateCurrentUserPerson({ avatar: result.data.image_url });
    notice.value = t("saved", { defaultValue: "Avatar updated." });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("upload_failed", { defaultValue: "Unable to upload avatar." });
  } finally {
    busy.value = false;
  }
}

async function removeAvatar() {
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.deleteUserAvatar();
    if (result.state !== "success") throw requestError(result);
    avatarPreview.value = "";
    updateCurrentUserPerson({ avatar: undefined });
    notice.value = t("saved", { defaultValue: "Avatar removed." });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to remove avatar." });
  } finally {
    busy.value = false;
  }
}

async function uploadBanner(files: Array<{ file?: File }>) {
  const file = files[0]?.file;
  if (!file) return;
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.uploadUserBanner({ image: file });
    if (result.state !== "success") throw requestError(result);
    bannerPreview.value = result.data.image_url;
    updateCurrentUserPerson({ banner: result.data.image_url });
    notice.value = t("saved", { defaultValue: "Banner updated." });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("upload_failed", { defaultValue: "Unable to upload banner." });
  } finally {
    busy.value = false;
  }
}
async function removeBanner() {
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.deleteUserBanner();
    if (result.state !== "success") throw requestError(result);
    bannerPreview.value = "";
    updateCurrentUserPerson({ banner: undefined });
    notice.value = t("saved", { defaultValue: "Banner removed." });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to remove banner." });
  } finally {
    busy.value = false;
  }
}

async function changePassword() {
  if (newPassword.value !== newPasswordVerify.value) {
    error.value = t("passwords_do_not_match", {
      defaultValue: "The new passwords do not match.",
    });
    return;
  }
  if (!myUser.value?.local_user_view.person.name) return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    await apiSend("/api/v4/account/auth/change_password", {
      method: "PUT",
      body: JSON.stringify({
        old_password: oldPassword.value,
        new_password: newPassword.value,
        new_password_verify: newPasswordVerify.value,
      }),
    });
    clearSession();
    await router.replace({
      path: "/login",
      query: { passwordChanged: "true" },
    });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to change password." });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.settings-page {
  display: grid;
  gap: var(--space-4);
}
.settings-card {
  display: grid;
  gap: var(--space-4);
}
.settings-tab-panel {
  display: grid;
  gap: var(--space-4);
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}
.form-grid label {
  display: grid;
  align-content: start;
  gap: 0.35rem;
}
.form-grid .wide {
  grid-column: 1 / -1;
}
.profile-row {
  display: flex;
  align-items: center;
  gap: 1rem;
}
.banner-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}
.profile-banner {
  width: 100%;
  max-height: 9rem;
  object-fit: cover;
  border-radius: 8px;
}
.avatar {
  width: 4.5rem;
  height: 4.5rem;
  border-radius: 50%;
  object-fit: cover;
}
.avatar-placeholder {
  display: grid;
  place-items: center;
  background: var(--color-surface-container-high);
  font-size: 1.5rem;
}
.avatar-actions,
.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
.file-picker {
  display: inline-flex;
  min-height: var(--button-normal-height, 36px);
  align-items: center;
  padding: var(--button-normal-padding, 0 16px);
  border: 0;
  border-radius: var(--button-border-radius, 4px);
  background: var(--button-default-color, #f5f5f5);
  color: var(--button-default-text-color, #555);
  cursor: pointer;
  font-size: var(--button-normal-font-size, 0.875rem);
}
.file-picker:focus-within,
.file-picker:hover {
  background: var(--color-surface-container-high);
}
.file-picker input {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}
.toggles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  gap: 0.65rem 1rem;
  margin-top: 1rem;
}
.toggle {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  min-height: 2.75rem;
  cursor: pointer;
}
.toggle input,
.file-picker input {
  accent-color: var(--color-primary);
}
.message {
  margin: 0;
}
.error {
  color: var(--color-danger);
}
.success {
  color: var(--color-success);
}
@media (max-width: 40rem) {
  .form-grid {
    grid-template-columns: 1fr;
  }
  .form-grid .wide {
    grid-column: auto;
  }
}
</style>
