import { onMounted, reactive, watch, type Ref } from "vue";
import type {
  AdminOAuthProvider,
  CreateCustomEmoji,
  CreateOAuthProvider,
  CustomEmojiView,
  EditOAuthProvider,
  EditSite,
  FederatedInstanceView,
  GetFederatedInstancesKind,
} from "lemmy-js-client";

import type { ImageUploadFile } from "../image-upload";
import { useCursorList } from "../../composables/useCursorList";
import { useLocalization } from "../../composables/useLocalization";
import { lemmyApi, requestError } from "../../services/api";
import { uploadImage } from "../../services/media";
import {
  setSharedSiteView,
  updateSharedSiteIdentity,
  updateSharedSiteSettings,
} from "../../services/site";
import type { AdminData, AdminSiteForm } from "./types";

export const postSorts = [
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

export const commentSorts = ["hot", "top", "new", "old", "controversial"];
export const voteModes = ["all", "local", "subscribed", "disable"];

export function useAdminSettings(data: Ref<AdminData | undefined>) {
  const { t } = useLocalization();
  const state = reactive({
    busy: false,
    error: "",
    notice: "",
    blockedUrls: "",
    policyError: "",
    instanceDomain: "",
    instanceReason: "",
    instanceDays: "",
    instanceKind: "all" as GetFederatedInstancesKind,
    instanceDomainFilter: "",
    instancesCursor: undefined as string | undefined,
    instancesPrevPage: undefined as string | undefined,
    instancesNextPage: undefined as string | undefined,
    instancesLoading: false,
    instancesError: "",
    instances: [] as FederatedInstanceView[],
    emojis: [] as CustomEmojiView[],
    providers: [] as AdminOAuthProvider[],
    editingEmoji: undefined as number | undefined,
    emojiError: "",
    emojiKeywords: "",
    emojiForm: {
      shortcode: "",
      category: "",
      image_url: "",
      alt_text: "",
      keywords: [],
    } as CreateCustomEmoji,
    emojiImageFiles: [] as ImageUploadFile[],
    siteIconFiles: [] as ImageUploadFile[],
    siteBannerFiles: [] as ImageUploadFile[],
    siteIconUrl: undefined as string | undefined,
    siteBannerUrl: undefined as string | undefined,
    siteIconRemoved: false,
    siteBannerRemoved: false,
    editingProvider: undefined as number | undefined,
    oauthError: "",
    availableThemes: [] as string[],
    oauthForm: {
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
    } as CreateOAuthProvider,
    form: {} as AdminSiteForm,
    rateLimits: [] as {
      key: string;
      label: string;
      max: string;
      interval: string;
    }[],
    allLanguages: [] as { id: number; name: string }[],
    votingDefaults: [] as {
      key:
        | "default_post_upvotes"
        | "default_post_downvotes"
        | "default_comment_upvotes"
        | "default_comment_downvotes";
      label: string;
    }[],
  });

  state.votingDefaults = [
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
  ];

  const instanceList = useCursorList<FederatedInstanceView>({
    fetchPage: async pageCursor => {
      const result = await lemmyApi.getFederatedInstances({
        kind: state.instanceKind,
        domain_filter: state.instanceDomainFilter.trim() || undefined,
        page_cursor: pageCursor,
        limit: 20,
      });
      if (result.state !== "success") throw requestError(result);
      return result.data;
    },
    failureMessage: cause =>
      cause instanceof Error
        ? cause.message
        : t("load_failed", { defaultValue: "Unable to load instances." }),
    itemKey: item => item.instance.id,
  });
  watch(instanceList.items, value => {
    state.instances = value;
  });
  watch(instanceList.prevPage, value => {
    state.instancesPrevPage = value;
  });
  watch(instanceList.nextPage, value => {
    state.instancesNextPage = value;
  });
  watch(instanceList.cursor, value => {
    state.instancesCursor = value;
  });
  watch(instanceList.loading, value => {
    state.instancesLoading = value;
  });
  watch(instanceList.error, value => {
    state.instancesError = value;
  });

  function siteFormValues(value: AdminData): AdminSiteForm {
    const { site, local_site } = value.site.site_view;
    const localSite = local_site as typeof local_site & {
      ip_history_limit?: number;
      admin_ip_allowlist_enabled?: boolean;
    };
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
      ip_history_limit: localSite.ip_history_limit ?? 0,
      admin_ip_allowlist_enabled: localSite.admin_ip_allowlist_enabled ?? false,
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
        label: t("import_export", {
          defaultValue: "Settings import/export",
        }),
        max: String(limits.import_user_settings_max_requests),
        interval: String(limits.import_user_settings_interval_seconds),
      },
      {
        key: "resend_verification_email",
        label: t("rate_limit_resend_verification_email", {
          defaultValue: "Verification emails",
        }),
        max: String(limits.resend_verification_email_max_requests),
        interval: String(limits.resend_verification_email_interval_seconds),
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
      state.siteIconUrl = value.site.site_view.site.icon ?? undefined;
      state.siteBannerUrl = value.site.site_view.site.banner ?? undefined;
      Object.assign(state.form, siteFormValues(value));
      state.blockedUrls = (value.site.blocked_urls ?? [])
        .map(item => item.url)
        .join("\n");
      state.instances = value.instances?.items ?? [];
      state.instancesPrevPage = value.instances?.prev_page;
      state.instancesNextPage = value.instances?.next_page;
      state.emojis = value.emojis?.custom_emojis ?? [];
      state.providers = value.site.admin_oauth_providers ?? [];
      state.rateLimits.splice(
        0,
        state.rateLimits.length,
        ...rateLimitValues(value),
      );
      state.allLanguages = value.site.all_languages ?? [];
    },
    { immediate: true },
  );

  onMounted(() => {
    void fetch("/css/themelist")
      .then(response =>
        response.ok ? (response.json() as Promise<string[]>) : [],
      )
      .then(themes => {
        state.availableThemes = themes;
      })
      .catch(() => {
        state.availableThemes = [];
      });
  });

  async function submit(payload: EditSite) {
    state.busy = true;
    state.error = "";
    state.notice = "";
    try {
      const result = await lemmyApi.editSite(payload);
      if (result.state !== "success") throw requestError(result);
      if (result.data?.site_view) setSharedSiteView(result.data.site_view);
      state.notice = t("saved", { defaultValue: "Settings saved." });
    } catch (cause) {
      state.error =
        cause instanceof Error
          ? cause.message
          : t("save_failed", { defaultValue: "Unable to save settings." });
    } finally {
      state.busy = false;
    }
  }

  async function saveSite() {
    state.busy = true;
    state.error = "";
    try {
      if (state.siteIconRemoved) {
        const result = await lemmyApi.deleteSiteIcon();
        if (result.state !== "success") throw requestError(result);
        state.siteIconRemoved = false;
        state.siteIconUrl = undefined;
      }
      if (state.siteBannerRemoved) {
        const result = await lemmyApi.deleteSiteBanner();
        if (result.state !== "success") throw requestError(result);
        state.siteBannerRemoved = false;
        state.siteBannerUrl = undefined;
      }
      if (state.siteIconFiles[0]) {
        const result = await lemmyApi.uploadSiteIcon({
          image: state.siteIconFiles[0].file,
        });
        if (result.state !== "success") throw requestError(result);
        state.siteIconUrl = result.data.image_url;
        state.siteIconRemoved = false;
        state.siteIconFiles = [];
      }
      if (state.siteBannerFiles[0]) {
        const result = await lemmyApi.uploadSiteBanner({
          image: state.siteBannerFiles[0].file,
        });
        if (result.state !== "success") throw requestError(result);
        state.siteBannerUrl = result.data.image_url;
        state.siteBannerRemoved = false;
        state.siteBannerFiles = [];
      }
      const result = await lemmyApi.editSite({
        ...state.form,
        blocked_urls: state.blockedUrls
          .split("\n")
          .map(value => value.trim())
          .filter(Boolean),
      });
      if (result.state !== "success") throw requestError(result);
      if (result.data?.site_view) {
        setSharedSiteView(result.data.site_view);
      } else {
        updateSharedSiteSettings({
          community_creation_admin_only:
            state.form.community_creation_admin_only,
          default_post_listing_type: state.form.default_post_listing_type,
          default_post_listing_mode: state.form.default_post_listing_mode,
          content_warning: state.form.content_warning || null,
        });
        updateSharedSiteIdentity({
          name: state.form.name,
          icon: state.siteIconUrl ?? null,
        });
      }
      state.notice = t("saved", { defaultValue: "Settings saved." });
    } catch (cause) {
      state.error =
        cause instanceof Error
          ? cause.message
          : t("save_failed", { defaultValue: "Unable to save settings." });
    } finally {
      state.busy = false;
    }
  }

  function removeSiteIcon() {
    state.siteIconFiles = [];
    state.siteIconUrl = undefined;
    state.siteIconRemoved = true;
  }

  function removeSiteBanner() {
    state.siteBannerFiles = [];
    state.siteBannerUrl = undefined;
    state.siteBannerRemoved = true;
  }

  function saveRateLimits() {
    const payload: EditSite = {};
    for (const item of state.rateLimits) {
      const key = item.key as
        | "message"
        | "post"
        | "register"
        | "image"
        | "comment"
        | "search"
        | "import_user_settings"
        | "resend_verification_email";
      (payload as Record<string, unknown>)[`rate_limit_${key}_max_requests`] =
        Number(item.max);
      (payload as Record<string, unknown>)[
        `rate_limit_${key}_interval_seconds`
      ] = Number(item.interval);
    }
    return submit(payload);
  }

  async function saveInstancePolicy() {
    state.busy = true;
    state.policyError = "";
    try {
      const days = Number(state.instanceDays);
      const result = await lemmyApi.adminBlockInstance({
        instance: state.instanceDomain.trim().toLowerCase(),
        block: true,
        reason: state.instanceReason.trim(),
        expires_at:
          Number.isFinite(days) && days > 0
            ? Math.floor(Date.now() / 1000 + days * 86400)
            : undefined,
      });
      if (result.state !== "success") throw requestError(result);
      await refreshInstances();
      state.instanceDomain = "";
      state.instanceReason = "";
      state.notice = t("saved", { defaultValue: "Settings saved." });
    } catch (cause) {
      state.policyError =
        cause instanceof Error
          ? cause.message
          : t("save_failed", {
              defaultValue: "Unable to update instance policy.",
            });
    } finally {
      state.busy = false;
    }
  }

  async function allowInstance() {
    state.busy = true;
    state.policyError = "";
    try {
      const result = await lemmyApi.adminAllowInstance({
        instance: state.instanceDomain.trim().toLowerCase(),
        allow: true,
        reason: state.instanceReason.trim(),
      });
      if (result.state !== "success") throw requestError(result);
      await refreshInstances();
      state.instanceDomain = "";
      state.instanceReason = "";
      state.notice = t("saved", { defaultValue: "Settings saved." });
    } catch (cause) {
      state.policyError =
        cause instanceof Error
          ? cause.message
          : t("save_failed", {
              defaultValue: "Unable to update instance policy.",
            });
    } finally {
      state.busy = false;
    }
  }

  async function removeInstanceBlock(domain: string) {
    state.busy = true;
    state.policyError = "";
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
      state.notice = t("saved", { defaultValue: "Settings saved." });
    } catch (cause) {
      state.policyError =
        cause instanceof Error
          ? cause.message
          : t("save_failed", {
              defaultValue: "Unable to update instance policy.",
            });
    } finally {
      state.busy = false;
    }
  }

  async function removeInstanceAllow(domain: string) {
    state.busy = true;
    state.policyError = "";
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
      state.notice = t("saved", { defaultValue: "Settings saved." });
    } catch (cause) {
      state.policyError =
        cause instanceof Error
          ? cause.message
          : t("save_failed", {
              defaultValue: "Unable to update instance policy.",
            });
    } finally {
      state.busy = false;
    }
  }

  function editEmoji(item: CustomEmojiView) {
    state.editingEmoji = item.custom_emoji.id;
    state.emojiForm.shortcode = item.custom_emoji.shortcode;
    state.emojiForm.category = item.custom_emoji.category;
    state.emojiForm.image_url = item.custom_emoji.image_url;
    state.emojiForm.alt_text = item.custom_emoji.alt_text;
    state.emojiKeywords = item.keywords
      .map(keyword => keyword.keyword)
      .join(", ");
  }

  function clearEmojiForm() {
    state.editingEmoji = undefined;
    state.emojiForm.shortcode = "";
    state.emojiForm.category = "";
    state.emojiForm.image_url = "";
    state.emojiForm.alt_text = "";
    state.emojiKeywords = "";
    state.emojiImageFiles = [];
  }

  async function refreshInstances(cursor = instanceList.cursor.value) {
    await instanceList.load(cursor);
  }

  async function changeInstanceKind(kind: GetFederatedInstancesKind) {
    state.instanceKind = kind;
    state.instancesCursor = undefined;
    state.policyError = "";
    await refreshInstances(undefined);
  }

  async function searchInstances() {
    state.instancesCursor = undefined;
    state.policyError = "";
    await refreshInstances(undefined);
  }

  async function changeInstancesPage(
    cursor?: string,
    options?: { append?: boolean },
  ) {
    state.policyError = "";
    await instanceList.load(cursor, { append: options?.append === true });
  }

  async function retryInstances() {
    await instanceList.retry();
  }

  async function refreshEmojis() {
    const result = await lemmyApi.listCustomEmojis({});
    if (result.state !== "success") throw requestError(result);
    state.emojis = result.data.custom_emojis;
  }

  async function refreshProviders() {
    const result = await lemmyApi.getSite();
    if (result.state !== "success") throw requestError(result);
    state.providers = result.data.admin_oauth_providers;
  }

  async function saveEmoji() {
    state.busy = true;
    state.emojiError = "";
    const keywords = state.emojiKeywords
      .split(",")
      .map(value => value.trim())
      .filter(Boolean);
    try {
      if (state.emojiImageFiles[0])
        state.emojiForm.image_url = await uploadImage(
          state.emojiImageFiles[0].file,
        );
      const result = state.editingEmoji
        ? await lemmyApi.editCustomEmoji({
            ...state.emojiForm,
            id: state.editingEmoji,
            keywords,
          })
        : await lemmyApi.createCustomEmoji({
            ...state.emojiForm,
            keywords,
          });
      if (result.state !== "success") throw requestError(result);
      await refreshEmojis();
      clearEmojiForm();
      state.emojiImageFiles = [];
      state.notice = t("saved", { defaultValue: "Settings saved." });
    } catch (cause) {
      state.emojiError =
        cause instanceof Error
          ? cause.message
          : t("save_failed", { defaultValue: "Unable to save emoji." });
    } finally {
      state.busy = false;
    }
  }

  async function deleteEmoji(id: number) {
    state.busy = true;
    state.emojiError = "";
    try {
      const result = await lemmyApi.deleteCustomEmoji({ id });
      if (result.state !== "success") throw requestError(result);
      await refreshEmojis();
      state.notice = t("saved", { defaultValue: "Settings saved." });
    } catch (cause) {
      state.emojiError =
        cause instanceof Error
          ? cause.message
          : t("save_failed", { defaultValue: "Unable to delete emoji." });
    } finally {
      state.busy = false;
    }
  }

  function editProvider(provider: AdminOAuthProvider) {
    state.editingProvider = provider.id;
    state.oauthForm.display_name = provider.display_name;
    state.oauthForm.issuer = provider.issuer;
    state.oauthForm.authorization_endpoint = provider.authorization_endpoint;
    state.oauthForm.token_endpoint = provider.token_endpoint;
    state.oauthForm.userinfo_endpoint = provider.userinfo_endpoint;
    state.oauthForm.id_claim = provider.id_claim;
    state.oauthForm.client_id = provider.client_id;
    state.oauthForm.client_secret = "";
    state.oauthForm.scopes = provider.scopes;
    state.oauthForm.auto_verify_email = provider.auto_verify_email;
    state.oauthForm.account_linking_enabled = provider.account_linking_enabled;
    state.oauthForm.use_pkce = provider.use_pkce;
    state.oauthForm.enabled = provider.enabled;
    state.oauthForm.username_claim = provider.username_claim ?? "";
  }

  function clearProviderForm() {
    state.editingProvider = undefined;
    state.oauthForm.display_name = "";
    state.oauthForm.issuer = "";
    state.oauthForm.authorization_endpoint = "";
    state.oauthForm.token_endpoint = "";
    state.oauthForm.userinfo_endpoint = "";
    state.oauthForm.id_claim = "sub";
    state.oauthForm.client_id = "";
    state.oauthForm.client_secret = "";
    state.oauthForm.scopes = "openid email";
    state.oauthForm.auto_verify_email = false;
    state.oauthForm.account_linking_enabled = false;
    state.oauthForm.use_pkce = true;
    state.oauthForm.enabled = true;
    state.oauthForm.username_claim = "";
  }

  async function saveProvider() {
    state.busy = true;
    state.oauthError = "";
    try {
      const result = state.editingProvider
        ? await lemmyApi.editOAuthProvider({
            ...state.oauthForm,
            id: state.editingProvider,
            client_secret: state.oauthForm.client_secret || undefined,
          } as EditOAuthProvider)
        : await lemmyApi.createOAuthProvider({ ...state.oauthForm });
      if (result.state !== "success") throw requestError(result);
      await refreshProviders();
      clearProviderForm();
      state.notice = t("saved", { defaultValue: "Settings saved." });
    } catch (cause) {
      state.oauthError =
        cause instanceof Error
          ? cause.message
          : t("save_failed", { defaultValue: "Unable to save provider." });
    } finally {
      state.busy = false;
    }
  }

  async function deleteProvider(id: number) {
    state.busy = true;
    state.oauthError = "";
    try {
      const result = await lemmyApi.deleteOAuthProvider({ id });
      if (result.state !== "success") throw requestError(result);
      await refreshProviders();
      state.notice = t("saved", { defaultValue: "Settings saved." });
    } catch (cause) {
      state.oauthError =
        cause instanceof Error
          ? cause.message
          : t("save_failed", { defaultValue: "Unable to delete provider." });
    } finally {
      state.busy = false;
    }
  }

  const api = {
    submit,
    saveSite,
    removeSiteIcon,
    removeSiteBanner,
    saveRateLimits,
    saveInstancePolicy,
    allowInstance,
    changeInstanceKind,
    searchInstances,
    changeInstancesPage,
    retryInstances,
    removeInstanceBlock,
    removeInstanceAllow,
    editEmoji,
    clearEmojiForm,
    refreshInstances,
    refreshEmojis,
    refreshProviders,
    saveEmoji,
    deleteEmoji,
    editProvider,
    clearProviderForm,
    saveProvider,
    deleteProvider,
  };

  return { state, api };
}

export type AdminSettingsState = ReturnType<typeof useAdminSettings>["state"];
export type AdminSettingsApi = ReturnType<typeof useAdminSettings>["api"];
