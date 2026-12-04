<template>
  <section class="admin-settings" aria-labelledby="page-title">
    <header class="page-header">
      <p class="eyebrow">
        {{ t("admin", { defaultValue: "Administration" }) }}
      </p>
      <h1 id="page-title" tabindex="-1">
        {{ t("site_config", { defaultValue: "Site configuration" }) }}
      </h1>
      <p class="intro">
        {{
          t("site_config_description", {
            defaultValue: "Manage instance-wide settings and request limits.",
          })
        }}
      </p>
    </header>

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
      </var-tabs>

      <div v-show="activeTab === 'site'" class="settings-tab-panel">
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
                <template #selected>{{ t(form.registration_mode === 'require_invitation' ? 'require_invite' : String(form.registration_mode)) }}</template>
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
                  :label="
                    t('require_invite', { defaultValue: 'Require invitation' })
                  "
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
                ><template #selected>{{ form.default_theme === 'browser' ? t('browser') : form.default_theme }}</template><var-option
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
                ><template #selected>{{ t(String(form.default_post_listing_type)) }}</template><var-option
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
                ><template #selected>{{ t(String(form.default_post_listing_mode)) }}</template><var-option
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
                  >{{
                    t("small_card", { defaultValue: "Small card" })
                  }}</var-option
                ></var-select
              ></label
            >
            <label
              >{{ t("post_sort_type", { defaultValue: "Default post sort" })
              }}<var-select v-model="form.default_post_sort_type"
                ><template #selected>{{ t(String(form.default_post_sort_type)) }}</template><var-option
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
                ><template #selected>{{ t(String(form.default_comment_sort_type)) }}</template><var-option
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
                @update:model-value="
                  form.default_items_per_page = Number($event)
                "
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
                  form.suggested_multi_community_id =
                    Number($event) || undefined
                "
            /></label>
            <label
              >{{ t("image_mode", { defaultValue: "Image handling" })
              }}<var-select v-model="form.image_mode"
                ><template #selected>{{ t(String(form.image_mode)) }}</template><var-option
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
                  :label="
                    t('proxy_all_images', { defaultValue: 'Proxy all images' })
                  "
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
                @update:model-value="
                  form.image_max_thumbnail_size = Number($event)
                "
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
                @update:model-value="
                  form.image_max_avatar_size = Number($event)
                "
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
                @update:model-value="
                  form.image_max_banner_size = Number($event)
                "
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
                @update:model-value="
                  form.image_max_upload_size = Number($event)
                "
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
              :label="t('discussion_languages', { defaultValue: 'Allowed discussion languages' })"
              :model-value="form.discussion_languages ?? []"
              :options="(data?.site.all_languages ?? []).map(language => ({ value: language.id, label: language.name }))"
              @update:model-value="form.discussion_languages = $event"
            />
            <fieldset class="wide voting-settings">
              <legend>
                {{ t("voting", { defaultValue: "Voting defaults" }) }}
              </legend>
              <label v-for="item in votingDefaults" :key="item.key"
                >{{ item.label
                }}<var-select v-model="form[item.key]"
                  ><template #selected>{{ t(String(form[item.key])) }}</template><var-option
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
      </div>

      <div v-show="activeTab === 'users'" class="settings-tab-panel">
        <SiteUserManagement
          :initial-admins="admins"
          @admins-updated="admins = $event"
        />
      </div>

      <div v-show="activeTab === 'media'" class="settings-tab-panel">
        <SiteMediaManagement />
      </div>

      <div v-show="activeTab === 'taglines'" class="settings-tab-panel">
        <SiteTaglineManagement />
      </div>

      <div v-show="activeTab === 'rate-limits'" class="settings-tab-panel">
        <SpacedVarCard
          v-if="rateLimits.length"
          id="rate-limits"
          class="settings-card"
        >
          <template #title>{{
            t("rate_limiting", { defaultValue: "Rate limits" })
          }}</template>
          <p class="hint">
            {{
              t("rate_limit_help", {
                defaultValue:
                  "Maximum requests followed by the interval in seconds.",
              })
            }}
          </p>
          <form class="form-grid" @submit.prevent="saveRateLimits">
            <template v-for="item in rateLimits" :key="item.key">
              <label
                >{{ item.label }} —
                {{ t("maximum", { defaultValue: "Maximum" }) }}
                <var-input v-model="item.max" type="number" min="1" />
              </label>
              <label
                >{{ item.label }} —
                {{
                  t("interval_seconds", { defaultValue: "Interval (seconds)" })
                }}
                <var-input v-model="item.interval" type="number" min="1" />
              </label>
            </template>
            <div class="wide actions">
              <var-button
                type="primary"
                native-type="submit"
                :disabled="busy"
                >{{ t("save") }}</var-button
              >
            </div>
          </form>
        </SpacedVarCard>
      </div>

      <div v-show="activeTab === 'instances'" class="settings-tab-panel">
        <SpacedVarCard id="instance-policy" class="settings-card">
          <template #title>{{
            t("instances", { defaultValue: "Instance policy" })
          }}</template>
          <form class="policy-form" @submit.prevent="saveInstancePolicy">
            <label
              >{{ t("domain", { defaultValue: "Domain" })
              }}<var-input
                v-model="instanceDomain"
                placeholder="instance.example"
            /></label>
            <label
              >{{ t("reason", { defaultValue: "Reason" })
              }}<var-input v-model="instanceReason"
            /></label>
            <label
              >{{
                t("days_until_expiration", {
                  defaultValue: "Block duration in days",
                })
              }}<var-input v-model="instanceDays" type="number" min="1"
            /></label>
            <var-button
              type="primary"
              native-type="submit"
              :disabled="
                busy || !instanceDomain.trim() || !instanceReason.trim()
              "
              >{{ t("block", { defaultValue: "Block instance" }) }}</var-button
            >
            <var-button
              type="default"
              :disabled="
                busy || !instanceDomain.trim() || !instanceReason.trim()
              "
              @click="allowInstance"
              >{{ t("allow", { defaultValue: "Allow instance" }) }}</var-button
            >
          </form>
          <p v-if="policyError" class="error" role="alert">{{ policyError }}</p>
          <ul class="instance-list">
            <li v-for="item in instances" :key="item.instance.id">
              <a
                :href="`https://${item.instance.domain}`"
                target="_blank"
                rel="noopener noreferrer"
                >{{ item.instance.domain }}</a
              >
              <span v-if="item.blocked">{{
                t("blocked", { defaultValue: "Blocked" })
              }}</span>
              <span v-else-if="item.allowed">{{
                t("allowed", { defaultValue: "Allowed" })
              }}</span>
              <var-button
                v-if="item.blocked"
                type="default"
                size="small"
                :disabled="busy"
                @click="removeInstanceBlock(item.instance.domain)"
                >{{ t("unblock", { defaultValue: "Unblock" }) }}</var-button
              >
              <var-button
                v-else-if="item.allowed"
                type="default"
                size="small"
                :disabled="busy"
                @click="removeInstanceAllow(item.instance.domain)"
                >{{
                  t("remove_allow", { defaultValue: "Remove allow" })
                }}</var-button
              >
            </li>
          </ul>
        </SpacedVarCard>
      </div>

      <div v-show="activeTab === 'emojis'" class="settings-tab-panel">
        <SpacedVarCard id="custom-emojis" class="settings-card">
          <template #title>{{
            t("emojis", { defaultValue: "Custom emojis" })
          }}</template>
          <form class="emoji-form" @submit.prevent="saveEmoji">
            <label
              >{{ t("shortcode", { defaultValue: "Shortcode" })
              }}<var-input v-model="emojiForm.shortcode" placeholder="wave"
            /></label>
            <label
              >{{ t("category", { defaultValue: "Category" })
              }}<var-input v-model="emojiForm.category"
            /></label>
            <ImageUploadPicker
              v-model="emojiImageFiles"
              :label="t('upload_image', { defaultValue: 'Upload image' })"
            />
            <label
              >{{ t("image_url", { defaultValue: "Image URL" })
              }}<var-input v-model="emojiForm.image_url"
            /></label>
            <label
              >{{ t("alt_text", { defaultValue: "Alt text" })
              }}<var-input v-model="emojiForm.alt_text"
            /></label>
            <label
              >{{ t("keywords", { defaultValue: "Keywords (comma separated)" })
              }}<var-input v-model="emojiKeywords"
            /></label>
            <var-button
              type="primary"
              native-type="submit"
              :disabled="
                busy ||
                !emojiForm.shortcode.trim() ||
                !emojiForm.image_url.trim() ||
                !emojiForm.category.trim()
              "
              >{{
                editingEmoji
                  ? t("save")
                  : t("create", { defaultValue: "Create emoji" })
              }}</var-button
            >
            <var-button
              v-if="editingEmoji"
              type="default"
              :disabled="busy"
              @click="clearEmojiForm"
              >{{ t("cancel") }}</var-button
            >
          </form>
          <p v-if="emojiError" class="error" role="alert">{{ emojiError }}</p>
          <div class="emoji-list">
            <article
              v-for="item in emojis"
              :key="item.custom_emoji.id"
              class="emoji-item"
            >
              <VarletImage
                class="emoji-image"
                :src="item.custom_emoji.image_url"
                :alt="item.custom_emoji.alt_text"
              />
              <div>
                <strong>:{{ item.custom_emoji.shortcode }}:</strong
                ><span>{{ item.custom_emoji.category }}</span>
              </div>
              <var-button
                type="default"
                size="small"
                :disabled="busy"
                @click="editEmoji(item)"
                >{{ t("edit") }}</var-button
              >
              <var-button
                type="danger"
                size="small"
                :disabled="busy"
                @click="deleteEmoji(item.custom_emoji.id)"
                >{{ t("delete") }}</var-button
              >
            </article>
          </div>
        </SpacedVarCard>
      </div>

      <div v-show="activeTab === 'authentication'" class="settings-tab-panel">
        <SpacedVarCard id="oauth-providers" class="settings-card">
          <template #title>{{
            t("oauth_config", { defaultValue: "OAuth providers" })
          }}</template>
          <div class="provider-list">
            <article
              v-for="provider in providers"
              :key="provider.id"
              class="provider-item"
            >
              <div>
                <strong>{{ provider.display_name }}</strong
                ><span>{{ provider.issuer }}</span>
              </div>
              <span>{{
                provider.enabled
                  ? t("enabled", { defaultValue: "Enabled" })
                  : t("disabled", { defaultValue: "Disabled" })
              }}</span>
              <var-button
                type="default"
                size="small"
                :disabled="busy"
                @click="editProvider(provider)"
                >{{ t("edit") }}</var-button
              >
              <var-button
                type="danger"
                size="small"
                :disabled="busy"
                @click="deleteProvider(provider.id)"
                >{{ t("delete") }}</var-button
              >
            </article>
            <p v-if="!providers.length">
              {{
                t("no_oauth_providers_blurb", {
                  defaultValue:
                    "No external identity providers are configured.",
                })
              }}
            </p>
          </div>
          <form class="form-grid provider-form" @submit.prevent="saveProvider">
            <h3 class="wide">
              {{
                editingProvider
                  ? t("edit_oauth_provider", { defaultValue: "Edit provider" })
                  : t("add_oauth_provider", { defaultValue: "Add provider" })
              }}
            </h3>
            <label
              >{{ t("oauth_display_name", { defaultValue: "Display name" })
              }}<var-input v-model="oauthForm.display_name"
            /></label>
            <label
              >{{ t("oauth_issuer", { defaultValue: "Issuer" })
              }}<var-input
                v-model="oauthForm.issuer"
                :disabled="Boolean(editingProvider)"
            /></label>
            <label
              >{{
                t("oauth_authorization_endpoint", {
                  defaultValue: "Authorization endpoint",
                })
              }}<var-input v-model="oauthForm.authorization_endpoint"
            /></label>
            <label
              >{{ t("oauth_token_endpoint", { defaultValue: "Token endpoint" })
              }}<var-input v-model="oauthForm.token_endpoint"
            /></label>
            <label
              >{{
                t("oauth_userinfo_endpoint", {
                  defaultValue: "Userinfo endpoint",
                })
              }}<var-input v-model="oauthForm.userinfo_endpoint"
            /></label>
            <label
              >{{ t("oauth_id_claim", { defaultValue: "ID claim" })
              }}<var-input v-model="oauthForm.id_claim"
            /></label>
            <label
              >{{ t("oauth_client_id", { defaultValue: "Client ID" })
              }}<var-input
                v-model="oauthForm.client_id"
                :disabled="Boolean(editingProvider)"
            /></label>
            <label
              >{{
                t("oauth_client_secret", {
                  defaultValue: "Client secret (leave blank to keep current)",
                })
              }}<var-input v-model="oauthForm.client_secret" type="password"
            /></label>
            <label
              >{{ t("oauth_scopes", { defaultValue: "Scopes" })
              }}<var-input v-model="oauthForm.scopes"
            /></label>
            <label
              >{{ t("oauth_username_claim", { defaultValue: "Username claim" })
              }}<var-input v-model="oauthForm.username_claim"
            /></label>
            <div class="wide toggles">
              <label
                ><var-checkbox v-model="oauthForm.enabled" />
                {{ t("enabled", { defaultValue: "Enabled" }) }}</label
              >
              <label
                ><var-checkbox v-model="oauthForm.auto_verify_email" />
                {{
                  t("oauth_auto_verify_email", {
                    defaultValue: "Automatically verify email",
                  })
                }}</label
              >
              <label
                ><var-checkbox v-model="oauthForm.account_linking_enabled" />
                {{
                  t("oauth_account_linking_enabled", {
                    defaultValue: "Allow account linking",
                  })
                }}</label
              >
              <label
                ><var-checkbox v-model="oauthForm.use_pkce" />
                {{ t("oauth_use_pkce", { defaultValue: "Use PKCE" }) }}</label
              >
            </div>
            <p v-if="oauthError" class="error wide" role="alert">
              {{ oauthError }}
            </p>
            <div class="wide actions">
              <var-button
                type="primary"
                native-type="submit"
                :disabled="
                  busy ||
                  !oauthForm.display_name.trim() ||
                  !oauthForm.authorization_endpoint.trim() ||
                  !oauthForm.token_endpoint.trim() ||
                  !oauthForm.userinfo_endpoint.trim() ||
                  !oauthForm.client_id.trim() ||
                  (!editingProvider && !oauthForm.client_secret.trim())
                "
                >{{
                  editingProvider
                    ? t("save")
                    : t("add_oauth_provider", { defaultValue: "Add provider" })
                }}</var-button
              ><var-button
                v-if="editingProvider"
                type="default"
                :disabled="busy"
                @click="clearProviderForm"
                >{{ t("cancel") }}</var-button
              >
            </div>
          </form>
        </SpacedVarCard>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import type {
  AdminOAuthProvider,
  CreateCustomEmoji,
  CreateOAuthProvider,
  CustomEmojiView,
  EditOAuthProvider,
  EditSite,
  FederatedInstanceView,
  GetSiteResponse,
  ListCustomEmojisResponse,
  MyUserInfo,
  PagedResponse,
  PersonView,
} from "lemmy-js-client";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { lemmyApi, requestError } from "../services/api";
import { currentUser, currentUserStatus } from "../services/session";
import ImageUploadPicker from "../components/ImageUploadPicker.vue";
import DiscussionLanguageSelect from "../components/DiscussionLanguageSelect.vue";
import VarletImage from "../components/VarletImage.vue";
import type { ImageUploadFile } from "../components/image-upload";
import { uploadImage } from "../services/media";
import SiteUserManagement from "../components/SiteUserManagement.vue";
import SiteMediaManagement from "../components/SiteMediaManagement.vue";
import SiteTaglineManagement from "../components/SiteTaglineManagement.vue";

type AdminData = {
  site: GetSiteResponse;
  myUser?: MyUserInfo;
  instances?: PagedResponse<FederatedInstanceView>;
  emojis?: ListCustomEmojisResponse;
};
const { data } = useRouteData<AdminData>();
const { t } = useLocalization();
const site = computed(() => data.value?.site.site_view);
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
const busy = ref(false);
const error = ref("");
const notice = ref("");
const activeTab = ref("site");
const blockedUrls = ref(
  (data.value?.site.blocked_urls ?? []).map(item => item.url).join("\n"),
);
const policyError = ref("");
const instanceDomain = ref("");
const instanceReason = ref("");
const instanceDays = ref("");
const instances = ref(data.value?.instances?.items ?? []);
const emojis = ref(data.value?.emojis?.custom_emojis ?? []);
const providers = ref(data.value?.site.admin_oauth_providers ?? []);
const editingEmoji = ref<number>();
const emojiError = ref("");
const emojiKeywords = ref("");
const emojiForm = reactive<CreateCustomEmoji>({
  shortcode: "",
  category: "",
  image_url: "",
  alt_text: "",
  keywords: [],
});
const emojiImageFiles = ref<ImageUploadFile[]>([]);
const siteIconFiles = ref<ImageUploadFile[]>([]);
const siteBannerFiles = ref<ImageUploadFile[]>([]);
const siteIconUrl = ref<string>();
const siteBannerUrl = ref<string>();
const siteIconRemoved = ref(false);
const siteBannerRemoved = ref(false);
const editingProvider = ref<number>();
const oauthError = ref("");
const availableThemes = ref<string[]>([]);
const oauthForm = reactive<CreateOAuthProvider>({
  display_name: "",
  issuer: "",
  authorization_endpoint: "",
  token_endpoint: "",
  userinfo_endpoint: "",
  id_claim: "sub",
  client_id: "",
  client_secret: "",
  scopes: "openid email",
  auto_verify_email: false,
  account_linking_enabled: false,
  use_pkce: true,
  enabled: true,
  username_claim: "",
});
const form = reactive<EditSite>({});
const rateLimits = reactive<
  { key: string; label: string; max: string; interval: string }[]
>([]);
function siteFormValues(value: AdminData): EditSite {
  const { site, local_site: localSite } = value.site.site_view;
  return {
    name: site.name ?? "",
    summary: site.summary ?? "",
    sidebar: site.sidebar ?? "",
    legal_information: localSite.legal_information ?? "",
    registration_mode: localSite.registration_mode,
    content_warning: site.content_warning ?? "",
    default_theme: localSite.default_theme,
    application_question: localSite.application_question ?? "",
    max_invites_per_user_allowed: localSite.max_invites_per_user_allowed,
    default_post_listing_type: localSite.default_post_listing_type,
    default_post_listing_mode: localSite.default_post_listing_mode,
    default_post_sort_type: localSite.default_post_sort_type,
    default_comment_sort_type: localSite.default_comment_sort_type,
    default_items_per_page: localSite.default_items_per_page,
    default_post_time_range_seconds:
      localSite.default_post_time_range_seconds ?? 0,
    suggested_multi_community_id: localSite.suggested_multi_community_id,
    discussion_languages: value.site.discussion_languages ?? [],
    default_post_upvotes: localSite.default_post_upvotes,
    default_post_downvotes: localSite.default_post_downvotes,
    default_comment_upvotes: localSite.default_comment_upvotes,
    default_comment_downvotes: localSite.default_comment_downvotes,
    image_mode: localSite.image_mode,
    image_proxy_bypass_domains: localSite.image_proxy_bypass_domains ?? "",
    image_upload_timeout_seconds: localSite.image_upload_timeout_seconds,
    image_max_thumbnail_size: localSite.image_max_thumbnail_size,
    image_max_avatar_size: localSite.image_max_avatar_size,
    image_max_banner_size: localSite.image_max_banner_size,
    image_max_upload_size: localSite.image_max_upload_size,
    blocked_urls: value.site.blocked_urls?.map(item => item.url) ?? [],
    slur_filter_regex: localSite.slur_filter_regex ?? "",
    application_email_admins: localSite.application_email_admins,
    oauth_registration: localSite.oauth_registration,
    nsfw_content_disallowed: localSite.nsfw_content_disallowed,
    email_notifications_disabled: localSite.email_notifications_disabled,
    federation_signed_fetch: localSite.federation_signed_fetch,
    image_allow_video_uploads: localSite.image_allow_video_uploads,
    image_upload_disabled: localSite.image_upload_disabled,
    federation_enabled: localSite.federation_enabled,
    private_instance: localSite.private_instance,
    community_creation_admin_only: localSite.community_creation_admin_only,
    email_verification_required: localSite.email_verification_required,
    reports_email_admins: localSite.reports_email_admins,
  };
}
function rateLimitValues(value: AdminData) {
  const limits = value.site.site_view.local_site_rate_limit;
  return [
    {
      key: "message",
      label: t("messages", { defaultValue: "Messages" }),
      max: String(limits.message_max_requests),
      interval: String(limits.message_interval_seconds),
    },
    {
      key: "post",
      label: t("posts", { defaultValue: "Posts" }),
      max: String(limits.post_max_requests),
      interval: String(limits.post_interval_seconds),
    },
    {
      key: "register",
      label: t("registrations", { defaultValue: "Registrations" }),
      max: String(limits.register_max_requests),
      interval: String(limits.register_interval_seconds),
    },
    {
      key: "image",
      label: t("image_uploads", { defaultValue: "Image uploads" }),
      max: String(limits.image_max_requests),
      interval: String(limits.image_interval_seconds),
    },
    {
      key: "comment",
      label: t("comments", { defaultValue: "Comments" }),
      max: String(limits.comment_max_requests),
      interval: String(limits.comment_interval_seconds),
    },
    {
      key: "search",
      label: t("search", { defaultValue: "Search" }),
      max: String(limits.search_max_requests),
      interval: String(limits.search_interval_seconds),
    },
    {
      key: "import_user_settings",
      label: t("import_export", { defaultValue: "Settings import/export" }),
      max: String(limits.import_user_settings_max_requests),
      interval: String(limits.import_user_settings_interval_seconds),
    },
  ].filter(
    item =>
      Number.isFinite(Number(item.max)) &&
      Number.isFinite(Number(item.interval)),
  );
}
watch(
  data,
  value => {
    if (!value) return;
    siteIconUrl.value = value.site.site_view.site.icon ?? undefined;
    siteBannerUrl.value = value.site.site_view.site.banner ?? undefined;
    Object.assign(form, siteFormValues(value));
    blockedUrls.value = (value.site.blocked_urls ?? [])
      .map(item => item.url)
      .join("\n");
    instances.value = value.instances?.items ?? [];
    emojis.value = value.emojis?.custom_emojis ?? [];
    providers.value = value.site.admin_oauth_providers ?? [];
    rateLimits.splice(0, rateLimits.length, ...rateLimitValues(value));
  },
  { immediate: true },
);
const postSorts = [
  "active",
  "hot",
  "new",
  "old",
  "top",
  "most_comments",
  "new_comments",
  "controversial",
  "scaled",
];
const commentSorts = ["hot", "top", "new", "old", "controversial"];
const voteModes = ["all", "local", "subscribed", "disable"];
const votingDefaults = [
  {
    key: "default_post_upvotes",
    label: t("default_post_upvotes", { defaultValue: "Post upvotes" }),
  },
  {
    key: "default_post_downvotes",
    label: t("default_post_downvotes", { defaultValue: "Post downvotes" }),
  },
  {
    key: "default_comment_upvotes",
    label: t("default_comment_upvotes", { defaultValue: "Comment upvotes" }),
  },
  {
    key: "default_comment_downvotes",
    label: t("default_comment_downvotes", {
      defaultValue: "Comment downvotes",
    }),
  },
] as const;
onMounted(() => {
  void fetch("/css/themelist")
    .then(response =>
      response.ok ? (response.json() as Promise<string[]>) : [],
    )
    .then(themes => {
      availableThemes.value = themes;
    })
    .catch(() => {
      availableThemes.value = [];
    });
});

async function submit(payload: EditSite) {
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const result = await lemmyApi.editSite(payload);
    if (result.state !== "success") throw requestError(result);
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
async function saveSite() {
  busy.value = true;
  error.value = "";
  try {
    if (siteIconRemoved.value) {
      const result = await lemmyApi.deleteSiteIcon();
      if (result.state !== "success") throw requestError(result);
      siteIconRemoved.value = false;
      siteIconUrl.value = undefined;
    }
    if (siteBannerRemoved.value) {
      const result = await lemmyApi.deleteSiteBanner();
      if (result.state !== "success") throw requestError(result);
      siteBannerRemoved.value = false;
      siteBannerUrl.value = undefined;
    }
    if (siteIconFiles.value[0]) {
      const result = await lemmyApi.uploadSiteIcon({
        image: siteIconFiles.value[0].file,
      });
      if (result.state !== "success") throw requestError(result);
      siteIconUrl.value = result.data.image_url;
      siteIconRemoved.value = false;
      siteIconFiles.value = [];
    }
    if (siteBannerFiles.value[0]) {
      const result = await lemmyApi.uploadSiteBanner({
        image: siteBannerFiles.value[0].file,
      });
      if (result.state !== "success") throw requestError(result);
      siteBannerUrl.value = result.data.image_url;
      siteBannerRemoved.value = false;
      siteBannerFiles.value = [];
    }
    const result = await lemmyApi.editSite({
      ...form,
      blocked_urls: blockedUrls.value
        .split("\n")
        .map(value => value.trim())
        .filter(Boolean),
    });
    if (result.state !== "success") throw requestError(result);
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
function removeSiteIcon() {
  siteIconFiles.value = [];
  siteIconUrl.value = undefined;
  siteIconRemoved.value = true;
}

function removeSiteBanner() {
  siteBannerFiles.value = [];
  siteBannerUrl.value = undefined;
  siteBannerRemoved.value = true;
}
function saveRateLimits() {
  const payload: EditSite = {};
  for (const item of rateLimits) {
    const key = item.key as
      | "message"
      | "post"
      | "register"
      | "image"
      | "comment"
      | "search"
      | "import_user_settings";
    (payload as Record<string, unknown>)[`rate_limit_${key}_max_requests`] =
      Number(item.max);
    (payload as Record<string, unknown>)[`rate_limit_${key}_interval_seconds`] =
      Number(item.interval);
  }
  return submit(payload);
}
async function saveInstancePolicy() {
  busy.value = true;
  policyError.value = "";
  try {
    const days = Number(instanceDays.value);
    const result = await lemmyApi.adminBlockInstance({
      instance: instanceDomain.value.trim().toLowerCase(),
      block: true,
      reason: instanceReason.value.trim(),
      expires_at:
        Number.isFinite(days) && days > 0
          ? Math.floor(Date.now() / 1000 + days * 86400)
          : undefined,
    });
    if (result.state !== "success") throw requestError(result);
    await refreshInstances();
    instanceDomain.value = "";
    instanceReason.value = "";
    notice.value = t("saved", { defaultValue: "Settings saved." });
  } catch (cause) {
    policyError.value =
      cause instanceof Error
        ? cause.message
        : t("save_failed", {
            defaultValue: "Unable to update instance policy.",
          });
  } finally {
    busy.value = false;
  }
}
async function allowInstance() {
  busy.value = true;
  policyError.value = "";
  try {
    const result = await lemmyApi.adminAllowInstance({
      instance: instanceDomain.value.trim().toLowerCase(),
      allow: true,
      reason: instanceReason.value.trim(),
    });
    if (result.state !== "success") throw requestError(result);
    await refreshInstances();
    instanceDomain.value = "";
    instanceReason.value = "";
    notice.value = t("saved", { defaultValue: "Settings saved." });
  } catch (cause) {
    policyError.value =
      cause instanceof Error
        ? cause.message
        : t("save_failed", {
            defaultValue: "Unable to update instance policy.",
          });
  } finally {
    busy.value = false;
  }
}
async function removeInstanceBlock(domain: string) {
  busy.value = true;
  policyError.value = "";
  try {
    const result = await lemmyApi.adminBlockInstance({
      instance: domain,
      block: false,
      reason: t("unblocked_by_admin", {
        defaultValue: "Unblocked by administrator.",
      }),
    });
    if (result.state !== "success") throw requestError(result);
    await refreshInstances();
    notice.value = t("saved", { defaultValue: "Settings saved." });
  } catch (cause) {
    policyError.value =
      cause instanceof Error
        ? cause.message
        : t("save_failed", {
            defaultValue: "Unable to update instance policy.",
          });
  } finally {
    busy.value = false;
  }
}
async function removeInstanceAllow(domain: string) {
  busy.value = true;
  policyError.value = "";
  try {
    const result = await lemmyApi.adminAllowInstance({
      instance: domain,
      allow: false,
      reason: t("allow_removed_by_admin", {
        defaultValue: "Allow rule removed by administrator.",
      }),
    });
    if (result.state !== "success") throw requestError(result);
    await refreshInstances();
    notice.value = t("saved", { defaultValue: "Settings saved." });
  } catch (cause) {
    policyError.value =
      cause instanceof Error
        ? cause.message
        : t("save_failed", {
            defaultValue: "Unable to update instance policy.",
          });
  } finally {
    busy.value = false;
  }
}
function editEmoji(item: CustomEmojiView) {
  editingEmoji.value = item.custom_emoji.id;
  emojiForm.shortcode = item.custom_emoji.shortcode;
  emojiForm.category = item.custom_emoji.category;
  emojiForm.image_url = item.custom_emoji.image_url;
  emojiForm.alt_text = item.custom_emoji.alt_text;
  emojiKeywords.value = item.keywords
    .map(keyword => keyword.keyword)
    .join(", ");
}
function clearEmojiForm() {
  editingEmoji.value = undefined;
  emojiForm.shortcode = "";
  emojiForm.category = "";
  emojiForm.image_url = "";
  emojiForm.alt_text = "";
  emojiKeywords.value = "";
  emojiImageFiles.value = [];
}
async function refreshInstances() {
  const result = await lemmyApi.getFederatedInstances({
    kind: "all",
    limit: 100,
  });
  if (result.state !== "success") throw requestError(result);
  instances.value = result.data.items;
}
async function refreshEmojis() {
  const result = await lemmyApi.listCustomEmojis({});
  if (result.state !== "success") throw requestError(result);
  emojis.value = result.data.custom_emojis;
}
async function refreshProviders() {
  const result = await lemmyApi.getSite();
  if (result.state !== "success") throw requestError(result);
  providers.value = result.data.admin_oauth_providers;
}
async function saveEmoji() {
  busy.value = true;
  emojiError.value = "";
  const keywords = emojiKeywords.value
    .split(",")
    .map(value => value.trim())
    .filter(Boolean);
  try {
    if (emojiImageFiles.value[0])
      emojiForm.image_url = await uploadImage(emojiImageFiles.value[0].file);
    const result = editingEmoji.value
      ? await lemmyApi.editCustomEmoji({
          ...emojiForm,
          id: editingEmoji.value,
          keywords,
        })
      : await lemmyApi.createCustomEmoji({ ...emojiForm, keywords });
    if (result.state !== "success") throw requestError(result);
    await refreshEmojis();
    clearEmojiForm();
    emojiImageFiles.value = [];
    notice.value = t("saved", { defaultValue: "Settings saved." });
  } catch (cause) {
    emojiError.value =
      cause instanceof Error
        ? cause.message
        : t("save_failed", { defaultValue: "Unable to save emoji." });
  } finally {
    busy.value = false;
  }
}
async function deleteEmoji(id: number) {
  busy.value = true;
  emojiError.value = "";
  try {
    const result = await lemmyApi.deleteCustomEmoji({ id });
    if (result.state !== "success") throw requestError(result);
    await refreshEmojis();
    notice.value = t("saved", { defaultValue: "Settings saved." });
  } catch (cause) {
    emojiError.value =
      cause instanceof Error
        ? cause.message
        : t("save_failed", { defaultValue: "Unable to delete emoji." });
  } finally {
    busy.value = false;
  }
}
function editProvider(provider: AdminOAuthProvider) {
  editingProvider.value = provider.id;
  oauthForm.display_name = provider.display_name;
  oauthForm.issuer = provider.issuer;
  oauthForm.authorization_endpoint = provider.authorization_endpoint;
  oauthForm.token_endpoint = provider.token_endpoint;
  oauthForm.userinfo_endpoint = provider.userinfo_endpoint;
  oauthForm.id_claim = provider.id_claim;
  oauthForm.client_id = provider.client_id;
  oauthForm.client_secret = "";
  oauthForm.scopes = provider.scopes;
  oauthForm.auto_verify_email = provider.auto_verify_email;
  oauthForm.account_linking_enabled = provider.account_linking_enabled;
  oauthForm.use_pkce = provider.use_pkce;
  oauthForm.enabled = provider.enabled;
  oauthForm.username_claim = provider.username_claim ?? "";
}
function clearProviderForm() {
  editingProvider.value = undefined;
  oauthForm.display_name = "";
  oauthForm.issuer = "";
  oauthForm.authorization_endpoint = "";
  oauthForm.token_endpoint = "";
  oauthForm.userinfo_endpoint = "";
  oauthForm.id_claim = "sub";
  oauthForm.client_id = "";
  oauthForm.client_secret = "";
  oauthForm.scopes = "openid email";
  oauthForm.auto_verify_email = false;
  oauthForm.account_linking_enabled = false;
  oauthForm.use_pkce = true;
  oauthForm.enabled = true;
  oauthForm.username_claim = "";
}
async function saveProvider() {
  busy.value = true;
  oauthError.value = "";
  try {
    const result = editingProvider.value
      ? await lemmyApi.editOAuthProvider({
          ...oauthForm,
          id: editingProvider.value,
          client_secret: oauthForm.client_secret || undefined,
        } as EditOAuthProvider)
      : await lemmyApi.createOAuthProvider({ ...oauthForm });
    if (result.state !== "success") throw requestError(result);
    await refreshProviders();
    clearProviderForm();
    notice.value = t("saved", { defaultValue: "Settings saved." });
  } catch (cause) {
    oauthError.value =
      cause instanceof Error
        ? cause.message
        : t("save_failed", { defaultValue: "Unable to save provider." });
  } finally {
    busy.value = false;
  }
}
async function deleteProvider(id: number) {
  busy.value = true;
  oauthError.value = "";
  try {
    const result = await lemmyApi.deleteOAuthProvider({ id });
    if (result.state !== "success") throw requestError(result);
    await refreshProviders();
    notice.value = t("saved", { defaultValue: "Settings saved." });
  } catch (cause) {
    oauthError.value =
      cause instanceof Error
        ? cause.message
        : t("save_failed", { defaultValue: "Unable to delete provider." });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.admin-settings {
  display: grid;
  gap: 1rem;
}
.page-header {
  margin-bottom: 0.5rem;
}
.eyebrow {
  color: var(--color-primary);
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.intro,
.hint {
  color: var(--color-on-surface-variant, #625b71);
}
.settings-tab-panel {
  display: grid;
  gap: 1rem;
}
.settings-card {
  scroll-margin-top: 5rem;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}
.form-grid > label {
  display: grid;
  gap: 0.4rem;
}
.wide,
.toggles {
  grid-column: 1 / -1;
}
.toggles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  gap: 0.75rem;
}
.actions {
  display: flex;
  justify-content: flex-end;
}
.policy-form {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 0.75rem;
}
.policy-form > label {
  display: grid;
  gap: 0.35rem;
}
.instance-list {
  display: grid;
  gap: 0.4rem;
  padding-left: 1.25rem;
}
.emoji-form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  align-items: end;
  gap: 0.75rem;
}
.emoji-form label {
  display: grid;
  gap: 0.35rem;
}
.emoji-list {
  display: grid;
  gap: 0.5rem;
  margin-top: 1rem;
}
.emoji-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem;
  border-bottom: 1px solid var(--color-outline, #79747e);
}
.emoji-image {
  width: 2rem;
  height: 2rem;
  object-fit: contain;
}
.emoji-item div {
  display: grid;
  flex: 1;
}
.provider-list {
  display: grid;
  gap: 0.5rem;
  margin-bottom: 1rem;
}
.provider-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  border-bottom: 1px solid var(--color-outline, #79747e);
  padding: 0.5rem 0;
}
.provider-item div {
  display: grid;
  flex: 1;
}
.error {
  color: var(--color-danger, #b3261e);
}
.success {
  color: var(--color-success, #2e7d32);
}
@media (max-width: 42rem) {
  .form-grid {
    grid-template-columns: 1fr;
  }
  .wide,
  .toggles {
    grid-column: auto;
  }
}
</style>
