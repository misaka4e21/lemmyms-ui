<template>
  <SpacedVarCard id="site-settings" class="settings-card">
    <template #title>{{
      t("site_config", { defaultValue: "Site configuration" })
    }}</template>
    <form class="form-grid" @submit.prevent="saveSite">
      <ImageUploadPicker
        v-model="siteIconFiles"
        :label="t('icon', { defaultValue: 'Site icon' })"
        :current-url="siteIconUrl"
        @remove="removeSiteIcon"
      />
      <ImageUploadPicker
        v-model="siteBannerFiles"
        :label="t('banner', { defaultValue: 'Site banner' })"
        :current-url="siteBannerUrl"
        @remove="removeSiteBanner"
      />
      <label
        >{{ t("name") }}<var-input v-model="form.name" maxlength="200"
      /></label>
      <label
        >{{ t("summary", { defaultValue: "Summary" })
        }}<var-input v-model="form.summary" maxlength="300"
      /></label>
      <label class="wide"
        >{{ t("sidebar")
        }}<var-input
          v-model="form.sidebar"
          textarea
          :autosize="{ minRows: 3, maxRows: 10 }"
      /></label>
      <label class="wide"
        >{{ t("legal_information", { defaultValue: "Legal information" })
        }}<var-input
          v-model="form.legal_information"
          textarea
          :autosize="{ minRows: 3, maxRows: 8 }"
      /></label>
      <label class="wide"
        >{{
          t("application_questionnaire", {
            defaultValue: "Registration application questions",
          })
        }}<var-input
          v-model="form.application_question"
          textarea
          :autosize="{ minRows: 2, maxRows: 6 }"
      /></label>
      <label
        >{{ t("registration_mode") }}
        <var-select v-model="form.registration_mode">
          <template #selected>{{
            t(
              form.registration_mode === "require_invitation"
                ? "require_invite"
                : String(form.registration_mode),
            )
          }}</template>
          <var-option
            value="open"
            :label="t('open', { defaultValue: 'Open' })"
            >{{ t("open", { defaultValue: "Open" }) }}</var-option
          >
          <var-option
            value="require_application"
            :label="
              t('require_application', {
                defaultValue: 'Require application',
              })
            "
            >{{
              t("require_application", {
                defaultValue: "Require application",
              })
            }}</var-option
          >
          <var-option
            value="require_invitation"
            :label="t('require_invite', { defaultValue: 'Require invitation' })"
            >{{
              t("require_invite", { defaultValue: "Require invitation" })
            }}</var-option
          >
          <var-option
            value="closed"
            :label="t('closed', { defaultValue: 'Closed' })"
            >{{ t("closed", { defaultValue: "Closed" }) }}</var-option
          >
        </var-select>
      </label>
      <label
        >{{ t("content_warning", { defaultValue: "Content warning" })
        }}<var-input v-model="form.content_warning"
      /></label>
      <label
        >{{ t("default_theme", { defaultValue: "Default theme" }) }}
        <var-select v-model="form.default_theme"
          ><template #selected>{{
            form.default_theme === "browser" ? t("browser") : form.default_theme
          }}</template
          ><var-option
            value="browser"
            :label="t('browser', { defaultValue: 'Browser' })"
            >{{ t("browser", { defaultValue: "Browser" }) }}</var-option
          ><var-option
            v-for="theme in availableThemes"
            :key="theme"
            :value="theme"
            :label="theme"
            >{{ theme }}</var-option
          ></var-select
        >
      </label>
      <label
        >{{
          t("max_invites_per_user_allowed", {
            defaultValue: "Invitations per user",
          })
        }}<var-input
          :model-value="String(form.max_invites_per_user_allowed)"
          type="number"
          min="0"
          @update:model-value="
            form.max_invites_per_user_allowed = Number($event)
          "
      /></label>
      <label
        >{{ t("listing_type", { defaultValue: "Default feed" })
        }}<var-select v-model="form.default_post_listing_type"
          ><template #selected>{{
            t(String(form.default_post_listing_type))
          }}</template
          ><var-option
            v-for="item in ['local', 'all', 'subscribed', 'suggested']"
            :key="item"
            :value="item"
            :label="t(item, { defaultValue: item })"
            >{{ t(item, { defaultValue: item }) }}</var-option
          ></var-select
        ></label
      >
      <label
        >{{ t("listing_mode", { defaultValue: "Default listing mode" })
        }}<var-select v-model="form.default_post_listing_mode"
          ><template #selected>{{
            t(String(form.default_post_listing_mode))
          }}</template
          ><var-option
            value="list"
            :label="t('list', { defaultValue: 'List' })"
            >{{ t("list", { defaultValue: "List" }) }}</var-option
          ><var-option
            value="card"
            :label="t('card', { defaultValue: 'Card' })"
            >{{ t("card", { defaultValue: "Card" }) }}</var-option
          ><var-option
            value="small_card"
            :label="t('small_card', { defaultValue: 'Small card' })"
            >{{ t("small_card", { defaultValue: "Small card" }) }}</var-option
          ></var-select
        ></label
      >
      <label
        >{{ t("post_sort_type", { defaultValue: "Default post sort" })
        }}<var-select v-model="form.default_post_sort_type"
          ><template #selected>{{
            t(String(form.default_post_sort_type))
          }}</template
          ><var-option
            v-for="item in postSorts"
            :key="item"
            :value="item"
            :label="t(item, { defaultValue: item })"
            >{{ t(item, { defaultValue: item }) }}</var-option
          ></var-select
        ></label
      >
      <label
        >{{
          t("comment_sort_type", {
            defaultValue: "Default comment sort",
          })
        }}<var-select v-model="form.default_comment_sort_type"
          ><template #selected>{{
            t(String(form.default_comment_sort_type))
          }}</template
          ><var-option
            v-for="item in commentSorts"
            :key="item"
            :value="item"
            :label="t(item, { defaultValue: item })"
            >{{ t(item, { defaultValue: item }) }}</var-option
          ></var-select
        ></label
      >
      <label
        >{{ t("posts_per_page", { defaultValue: "Items per page" })
        }}<var-input
          :model-value="String(form.default_items_per_page)"
          type="number"
          min="1"
          max="100"
          @update:model-value="form.default_items_per_page = Number($event)"
      /></label>
      <label
        >{{
          t("post_time_range", {
            defaultValue: "Default post time range (seconds)",
          })
        }}<var-input
          :model-value="String(form.default_post_time_range_seconds ?? 0)"
          type="number"
          min="0"
          @update:model-value="
            form.default_post_time_range_seconds = Number($event)
          "
      /></label>
      <label
        >{{
          t("suggested_multi_community", {
            defaultValue: "Suggested multi-community ID",
          })
        }}<var-input
          :model-value="String(form.suggested_multi_community_id ?? '')"
          type="number"
          min="0"
          @update:model-value="
            form.suggested_multi_community_id = Number($event) || undefined
          "
      /></label>
      <label
        >{{ t("image_mode", { defaultValue: "Image handling" })
        }}<var-select v-model="form.image_mode"
          ><template #selected>{{ t(String(form.image_mode)) }}</template
          ><var-option
            value="none"
            :label="t('none', { defaultValue: 'None' })"
            >{{ t("none", { defaultValue: "None" }) }}</var-option
          ><var-option
            value="store_link_previews"
            :label="
              t('store_link_previews', {
                defaultValue: 'Store link previews',
              })
            "
            >{{
              t("store_link_previews", {
                defaultValue: "Store link previews",
              })
            }}</var-option
          ><var-option
            value="proxy_all_images"
            :label="t('proxy_all_images', { defaultValue: 'Proxy all images' })"
            >{{
              t("proxy_all_images", { defaultValue: "Proxy all images" })
            }}</var-option
          ></var-select
        ></label
      >
      <label
        >{{
          t("image_proxy_bypass_domains", {
            defaultValue: "Image proxy bypass domains",
          })
        }}<var-input v-model="form.image_proxy_bypass_domains"
      /></label>
      <label
        >{{
          t("image_upload_timeout_seconds", {
            defaultValue: "Image upload timeout (seconds)",
          })
        }}<var-input
          :model-value="String(form.image_upload_timeout_seconds)"
          type="number"
          min="1"
          @update:model-value="
            form.image_upload_timeout_seconds = Number($event)
          "
      /></label>
      <label
        >{{
          t("image_max_thumbnail_size", {
            defaultValue: "Maximum thumbnail size",
          })
        }}<var-input
          :model-value="String(form.image_max_thumbnail_size)"
          type="number"
          min="1"
          @update:model-value="form.image_max_thumbnail_size = Number($event)"
      /></label>
      <label
        >{{
          t("image_max_avatar_size", {
            defaultValue: "Maximum avatar size",
          })
        }}<var-input
          :model-value="String(form.image_max_avatar_size)"
          type="number"
          min="1"
          @update:model-value="form.image_max_avatar_size = Number($event)"
      /></label>
      <label
        >{{
          t("image_max_banner_size", {
            defaultValue: "Maximum banner size",
          })
        }}<var-input
          :model-value="String(form.image_max_banner_size)"
          type="number"
          min="1"
          @update:model-value="form.image_max_banner_size = Number($event)"
      /></label>
      <label
        >{{
          t("image_max_upload_size", {
            defaultValue: "Maximum upload size",
          })
        }}<var-input
          :model-value="String(form.image_max_upload_size)"
          type="number"
          min="1"
          @update:model-value="form.image_max_upload_size = Number($event)"
      /></label>
      <label class="wide"
        >{{
          t("blocked_urls", {
            defaultValue: "Blocked URLs (one per line)",
          })
        }}<var-input
          v-model="blockedUrls"
          textarea
          :autosize="{ minRows: 2, maxRows: 6 }"
      /></label>
      <label class="wide"
        >{{
          t("slur_filter_regex", {
            defaultValue: "Blocked content regular expression",
          })
        }}<var-input v-model="form.slur_filter_regex"
      /></label>
      <DiscussionLanguageSelect
        class="wide"
        :label="
          t('discussion_languages', {
            defaultValue: 'Allowed discussion languages',
          })
        "
        :model-value="form.discussion_languages ?? []"
        :options="
          (allLanguages ?? []).map(language => ({
            value: language.id,
            label: language.name,
          }))
        "
        @update:model-value="form.discussion_languages = $event"
      />
      <fieldset class="wide voting-settings">
        <legend>
          {{ t("voting", { defaultValue: "Voting defaults" }) }}
        </legend>
        <label v-for="item in votingDefaults" :key="item.key"
          >{{ item.label
          }}<var-select v-model="form[item.key]"
            ><template #selected>{{ t(String(form[item.key])) }}</template
            ><var-option
              v-for="value in voteModes"
              :key="value"
              :value="value"
              :label="t(value, { defaultValue: value })"
              >{{ t(value, { defaultValue: value }) }}</var-option
            ></var-select
          ></label
        >
      </fieldset>
      <div class="toggles">
        <label
          ><var-checkbox v-model="form.federation_enabled" />
          {{
            t("federation_enabled", {
              defaultValue: "Federation enabled",
            })
          }}</label
        >
        <label
          ><var-checkbox v-model="form.private_instance" />
          {{
            t("private_instance", { defaultValue: "Private instance" })
          }}</label
        >
        <label
          ><var-checkbox v-model="form.community_creation_admin_only" />
          {{
            t("community_creation_admin_only", {
              defaultValue: "Only admins can create communities",
            })
          }}</label
        >
        <label
          ><var-checkbox v-model="form.email_verification_required" />
          {{
            t("email_verification_required", {
              defaultValue: "Require email verification",
            })
          }}</label
        >
        <label
          ><var-checkbox v-model="form.reports_email_admins" />
          {{
            t("reports_email_admins", {
              defaultValue: "Email admins about reports",
            })
          }}</label
        >
        <label
          ><var-checkbox v-model="form.application_email_admins" />
          {{
            t("application_email_admins", {
              defaultValue: "Email admins about applications",
            })
          }}</label
        >
        <label
          ><var-checkbox v-model="form.oauth_registration" />
          {{
            t("oauth_registration", {
              defaultValue: "Allow OAuth registration",
            })
          }}</label
        >
        <label
          ><var-checkbox v-model="form.nsfw_content_disallowed" />
          {{
            t("nsfw_content_disallowed", {
              defaultValue: "Disallow content with warnings",
            })
          }}</label
        >
        <label
          ><var-checkbox v-model="form.email_notifications_disabled" />
          {{
            t("email_notifications_disabled", {
              defaultValue: "Disable email notifications",
            })
          }}</label
        >
        <label
          ><var-checkbox v-model="form.federation_signed_fetch" />
          {{
            t("federation_signed_fetch", {
              defaultValue: "Sign outgoing federation fetches",
            })
          }}</label
        >
        <label
          ><var-checkbox v-model="form.image_allow_video_uploads" />
          {{
            t("image_allow_video_uploads", {
              defaultValue: "Allow video uploads",
            })
          }}</label
        >
        <label
          ><var-checkbox v-model="form.image_upload_disabled" />
          {{
            t("image_upload_disabled", {
              defaultValue: "Disable image uploads",
            })
          }}</label
        >
      </div>
      <p v-if="error" class="error wide" role="alert">{{ error }}</p>
      <p v-if="notice" class="success wide" role="status">{{ notice }}</p>
      <div class="wide actions">
        <var-button
          type="primary"
          native-type="submit"
          :disabled="busy || !(form.name ?? '').trim()"
          >{{ t("save") }}</var-button
        >
      </div>
    </form>
  </SpacedVarCard>
</template>

<script setup lang="ts">
import { toRefs } from "vue";

import DiscussionLanguageSelect from "../DiscussionLanguageSelect.vue";
import ImageUploadPicker from "../ImageUploadPicker.vue";
import SpacedVarCard from "../SpacedVarCard.vue";
import { useLocalization } from "../../composables/useLocalization";
import {
  commentSorts,
  postSorts,
  voteModes,
  type AdminSettingsApi,
  type AdminSettingsState,
} from "./useAdminSettings";

const props = defineProps<{
  settings: AdminSettingsState;
  api: AdminSettingsApi;
}>();
const {
  allLanguages,
  availableThemes,
  blockedUrls,
  busy,
  error,
  form,
  notice,
  siteBannerFiles,
  siteBannerUrl,
  siteIconFiles,
  siteIconUrl,
  votingDefaults,
} = toRefs(props.settings);
const { removeSiteBanner, removeSiteIcon, saveSite } = props.api;
const { t } = useLocalization();
</script>
