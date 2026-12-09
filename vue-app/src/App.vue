<template>
  <RouterView v-if="route.meta.embed && !adultConsentRequired" />
  <AdultConsentGate v-else-if="adultConsentRequired" />
  <div v-else class="app-shell">
    <a class="skip-link" href="#main-content" @click.prevent="focusMain">{{
      t("jump_to_content", { defaultValue: "Skip to content" })
    }}</a>
    <header class="topbar" role="banner">
      <var-app-bar class="topbar-bar" type="surface" :elevation="4">
        <template #left>
          <TopbarIconButton
            ref="menuButton"
            class="menu-button"
            native-type="button"
            :label="t('navigation', { defaultValue: 'Navigation' })"
            :aria-expanded="navigationOpen"
            :aria-controls="
              isMobile ? 'primary-navigation-dialog' : 'primary-navigation'
            "
            @click="toggleNavigation"
          >
            <var-icon aria-hidden="true" name="menu" />
          </TopbarIconButton>
          <RouterLink class="brand" to="/" :aria-label="`${brandName} home`">
            <var-space>
              <img
                v-if="brandIcon"
                class="brand-icon"
                :src="brandIcon"
                alt="site logo"
                @error="brandIconFailed = true"
              />
              <span style="vertical-align: middle">{{ brandName }}</span>
            </var-space>
          </RouterLink>
        </template>
        <template #right>
          <div class="topbar-actions">
            <label class="language-picker-field">
              <var-icon
                class="language-icon"
                aria-hidden="true"
                name="translate"
              />
              <var-select
                class="language-picker"
                :aria-label="t('language', { defaultValue: 'Language' })"
                :hint="false"
                :model-value="language"
                :options="languageOptions"
                @update:model-value="changeLanguage"
              >
                <template #selected>{{
                  languageOptions.find(option => option.value === language)
                    ?.label || language
                }}</template>
              </var-select>
            </label>
            <ThemeToggle />
            <template v-if="myUser">
              <NotificationMenu :unread-count="unreadCount" />
              <TopbarIconButton
                class="topbar-icon-button invitation-button"
                :title="t('community_invitations')"
                :label="t('community_invitations')"
                @click="router.push('/community_invitations')"
              >
                <var-badge
                  v-if="invitationCount > 0"
                  class="invitation-count"
                  :value="invitationCount"
                  max-value="99"
                >
                  <var-icon aria-hidden="true" name="email-outline" />
                </var-badge>
                <var-icon v-else aria-hidden="true" name="email-outline" />
              </TopbarIconButton>
              <var-space align="center" size="mini">
                <TopbarIconButton
                  :label="myUser.local_user_view.person.name"
                  @click="
                    router.push(`/u/${myUser.local_user_view.person.name}`)
                  "
                >
                  <UserAvatar
                    :src="myUser.local_user_view.person.avatar"
                    :text="myUser.local_user_view.person.name.slice(0, 1)"
                    size="mini"
                  />
                </TopbarIconButton>
                <var-button
                  class="account-link"
                  type="default"
                  text
                  @click="
                    router.push(`/u/${myUser.local_user_view.person.name}`)
                  "
                >
                  {{ myUser.local_user_view.person.name }}
                </var-button>
              </var-space>
              <TopbarIconButton :label="t('logout')" @click="signOut">
                <var-icon aria-hidden="true" name="power" />
              </TopbarIconButton>
            </template>
            <var-loading
              v-else-if="
                currentUserStatus === 'unknown' ||
                currentUserStatus === 'loading'
              "
              :aria-label="t('loading', { defaultValue: 'Loading' })"
              aria-live="polite"
              type="circle"
              size="mini"
            />
            <var-icon
              v-else-if="currentUserStatus === 'error'"
              name="warning"
              role="img"
              :aria-label="
                t('account_unavailable', {
                  defaultValue: 'Account status unavailable',
                })
              "
            />
            <var-button
              v-else-if="currentUserStatus === 'anonymous'"
              class="account-link"
              type="default"
              text
              @click="router.push('/login')"
              >{{ t("login", { defaultValue: "Log in" }) }}</var-button
            >
          </div>
        </template>
      </var-app-bar>
    </header>

    <div class="workspace">
      <var-overlay
        v-if="isMobile && navigationOpen"
        class="scrim"
        @click="closeNavigation(true)"
      />
      <aside
        v-if="!isMobile || navigationOpen"
        :id="isMobile ? 'primary-navigation-dialog' : 'primary-navigation'"
        ref="navigationPanel"
        class="navigation-panel"
        :class="{
          'navigation-panel-modal': isMobile,
          'navigation-panel-collapsed': !isMobile && !navigationOpen,
        }"
        :role="isMobile ? 'dialog' : 'complementary'"
        :aria-label="t('navigation', { defaultValue: 'Navigation' })"
        :aria-modal="isMobile ? 'true' : undefined"
        @keydown="handleNavigationKeydown"
      >
        <var-tree-menu
          class="navigation-tree-menu"
          :options="navigationOptions"
          :active="route.path"
          ripple
        />
      </aside>

      <main
        id="main-content"
        ref="mainContent"
        tabindex="-1"
        :aria-busy="navigationPending"
      >
        <div class="main-content-frame">
          <div v-if="routeLoadError" class="error-banner" role="alert">
            <h1 tabindex="-1">
              {{
                t("page_load_error", {
                  defaultValue: "Page could not be loaded",
                })
              }}
            </h1>
            <p>{{ routeLoadError }}</p>
            <LocalizedButton label-key="try_again" @click="router.go(0)" />
          </div>
          <RouterView v-else v-slot="{ Component }">
            <Transition name="page" mode="out-in">
              <component :is="Component" :key="routeViewKey" />
            </Transition>
          </RouterView>
        </div>
      </main>
    </div>
  </div>
  <PostComposer />
</template>

<script setup lang="ts">
import type { TreeMenuOption } from "@varlet/ui";
import {
  computed,
  h,
  nextTick,
  onErrorCaptured,
  onMounted,
  onUnmounted,
  ref,
  watch,
} from "vue";
import { RouterLink, RouterView, useRoute, useRouter } from "vue-router";

import { useLocalization } from "./composables/useLocalization";
import LocalizedButton from "./components/LocalizedButton.vue";
import AdultConsentGate from "./components/AdultConsentGate.vue";
import TopbarIconButton from "./components/layout/TopbarIconButton.vue";
import VarletImage from "./components/VarletImage.vue";
import ThemeToggle from "./components/ThemeToggle.vue";
import NotificationMenu from "./components/NotificationMenu.vue";
import PostComposer from "./components/PostComposer.vue";
import { openPostComposer, postComposer } from "./services/postComposer";
import LocalizedSelect from "./components/LocalizedSelect.vue";
import {
  currentRouteState,
  navigationPending,
  setRouteLoadError,
} from "./router";
import { lemmyApi } from "./services/api";
import {
  changeLocalizationLanguage,
  supportedLanguages,
} from "./services/localization";
import {
  currentUser,
  currentUserStatus,
  loadCurrentUser,
  logout,
} from "./services/session";
import { setSharedSiteSettings, sharedSiteSettings } from "./services/site";
import { adultConsentRequired } from "./services/consent";
import { applyTheme } from "./services/theme";
import {
  clearUnreadCounts,
  refreshUnreadCounts,
  unreadCounts,
} from "./services/unread";

const route = useRoute();
const router = useRouter();
const routeLoadError = computed(() =>
  currentRouteState.value?.fullPath === route.fullPath
    ? currentRouteState.value.loadError
    : undefined,
);
const { t, localization, language } = useLocalization();
const myUser = currentUser;
const routeViewKey = computed(() => {
  if (
    currentUser.value?.local_user_view.local_user.infinite_scroll_enabled !==
    true
  ) {
    return route.fullPath;
  }
  const query = { ...route.query };
  delete query.cursor;
  return router.resolve({ path: route.path, query, hash: route.hash }).fullPath;
});
const localSite = sharedSiteSettings;
const siteIdentity = ref<{ name?: string | null; icon?: string | null }>();
const brandIconFailed = ref(false);
const brandName = computed(() => siteIdentity.value?.name?.trim() || "LemmyMS");
const brandIcon = computed(() => {
  const icon = siteIdentity.value?.icon?.trim();
  return icon && !brandIconFailed.value ? icon : undefined;
});
watch(
  brandIcon,
  icon => {
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.append(link);
    }
    link.href = icon || "/assets/icons/favicon.svg";
    link.type = icon?.toLowerCase().split("?")[0].endsWith(".svg")
      ? "image/svg+xml"
      : "image/png";
  },
  { immediate: true },
);
const routeTitle = computed(() => {
  const state = currentRouteState.value;
  if (state?.fullPath !== route.fullPath) return undefined;

  const data = state.data as
    | {
        post?: { post_view?: { post?: { name?: string } } };
        person?: {
          person_view?: {
            person?: { display_name?: string | null; name?: string };
          };
        };
        community?: {
          community_view?: { community?: { title?: string; name?: string } };
        };
        multiCommunity?: {
          multi_community_view?: { multi?: { title?: string; name?: string } };
        };
      }
    | undefined;

  switch (route.name) {
    case "post":
    case "comment":
      return data?.post?.post_view?.post?.name?.trim() || undefined;
    case "profile": {
      const person = data?.person?.person_view?.person;
      return person?.display_name?.trim() || person?.name?.trim() || undefined;
    }
    case "community": {
      const community = data?.community?.community_view?.community;
      return community?.title?.trim() || community?.name?.trim() || undefined;
    }
    case "multi-community": {
      const multi = data?.multiCommunity?.multi_community_view?.multi;
      return multi?.title?.trim() || multi?.name?.trim() || undefined;
    }
    default:
      return undefined;
  }
});
const unreadCount = computed(() => unreadCounts.value.notificationCount);
const invitationCount = computed(
  () => unreadCounts.value.communityInvitationCount,
);
const languageOptions = computed(() =>
  supportedLanguages.map(language => ({
    label: language.name,
    value: language.code,
  })),
);
const isAdmin = computed(() =>
  Boolean(myUser.value?.local_user_view.local_user.admin),
);
const canModerate = computed(
  () => isAdmin.value || Boolean(myUser.value?.moderates.length),
);
const canCreateCommunity = computed(() =>
  Boolean(
    myUser.value &&
    (!localSite.value?.community_creation_admin_only || isAdmin.value),
  ),
);
function navigationItem(value: string, label: string): TreeMenuOption {
  return {
    value,
    label,
    render: ({ node }) =>
      value === "/create_post"
        ? h(
            "a",
            {
              href: value,
              class: "tree-menu-route-link",
              onClick: (event: MouseEvent) => {
                if (
                  !event.ctrlKey &&
                  !event.metaKey &&
                  !event.shiftKey &&
                  !event.altKey &&
                  event.button === 0
                ) {
                  event.preventDefault();
                  void openPostComposer(router);
                }
                onDestination();
              },
            },
            node,
          )
        : h(
            RouterLink,
            {
              to: value,
              class: "tree-menu-route-link",
              onClick: onDestination,
            },
            () => node,
          ),
  };
}

const navigationOptions = computed<TreeMenuOption[]>(() => {
  const options: TreeMenuOption[] = [
    {
      type: "group",
      value: "explore",
      label: t("feeds", { defaultValue: "Explore" }),
      children: [
        navigationItem("/", t("home", { defaultValue: "Home" })),
        navigationItem("/communities", t("communities")),
        navigationItem("/multi_communities", t("multi_communities")),
        navigationItem("/instances", t("instances")),
        navigationItem("/search", t("search")),
        navigationItem(
          "/site",
          t("site_information", { defaultValue: "Site information" }),
        ),
      ],
    },
  ];

  if (myUser.value && !myUser.value.local_user_view.banned) {
    options.push({
      type: "group",
      value: "create",
      label: t("create_post", { defaultValue: "Create" }),
      children: [
        navigationItem("/create_post", t("create_post")),
        ...(canCreateCommunity.value
          ? [navigationItem("/create_community", t("create_community"))]
          : []),
        navigationItem(
          "/create_multi_community",
          t("create_multi_community", {
            defaultValue: "Create multi-community",
          }),
        ),
      ],
    });
  }

  if (myUser.value) {
    options.push({
      type: "group",
      value: "account",
      label: t("settings"),
      children: [
        navigationItem(
          `/u/${myUser.value.local_user_view.person.name}`,
          t("profile", { defaultValue: "Profile" }),
        ),
        navigationItem("/notifications", t("notifications")),
        navigationItem("/community_invitations", t("community_invitations")),
        navigationItem("/settings", t("settings")),
      ],
    });
  }

  if (myUser.value && canModerate.value) {
    options.push({
      type: "group",
      value: "moderation",
      label: t("moderation", { defaultValue: "Moderation" }),
      children: [
        navigationItem(
          "/pending_follows",
          t("pending_follows", { defaultValue: "Pending follows" }),
        ),
        navigationItem("/modlog", t("modlog")),
        navigationItem("/reports", t("reports")),
      ],
    });
  }

  if (isAdmin.value) {
    options.push({
      type: "group",
      value: "administration",
      label: t("admin", { defaultValue: "Administration" }),
      children: [
        navigationItem("/admin", t("admin", { defaultValue: "Site settings" })),
        navigationItem(
          "/registration_applications",
          t("registration_applications", {
            defaultValue: "Registration applications",
          }),
        ),
      ],
    });
  }

  options.push(
    { type: "divider", value: "legal-divider" },
    navigationItem(
      "/legal",
      t("legal_information", { defaultValue: "Legal information" }),
    ),
  );

  return options;
});
const mainContent = ref<HTMLElement>();
const menuButton = ref<{ focus: () => void }>();
const navigationPanel = ref<HTMLElement>();
const isMobile = ref(false);
const navigationOpen = ref(true);
let navigationMedia: MediaQueryList | undefined;

function updateNavigationMode(event?: MediaQueryListEvent) {
  isMobile.value = event?.matches ?? navigationMedia?.matches ?? false;
  navigationOpen.value = !isMobile.value;
}

function toggleNavigation() {
  navigationOpen.value = !navigationOpen.value;
  if (isMobile.value && navigationOpen.value) {
    void nextTick(() =>
      navigationPanel.value?.querySelector<HTMLElement>("a")?.focus(),
    );
  }
}

function closeNavigation(restoreFocus = false) {
  if (!isMobile.value) return;
  navigationOpen.value = false;
  if (restoreFocus) void nextTick(() => menuButton.value?.focus());
}

function handleNavigationKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    event.preventDefault();
    closeNavigation(true);
    return;
  }
  if (!isMobile.value || event.key !== "Tab") return;
  const focusable = navigationPanel.value?.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
  );
  if (!focusable?.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function onDestination() {
  closeNavigation(true);
}

function focusMain() {
  mainContent.value?.focus();
}

async function loadShellData() {
  try {
    const site = await lemmyApi.getSite();
    if (site.state === "success") {
      setSharedSiteSettings({
        ...site.data.site_view.local_site,
        content_warning: site.data.site_view.site.content_warning,
      });
      siteIdentity.value = site.data.site_view.site;
      brandIconFailed.value = false;
    }
  } catch {
    /* Navigation remains available when the API is offline. */
  }
  try {
    const user = await loadCurrentUser();
    if (user) {
      const localUser = user.local_user_view.local_user;
      const savedLanguage = localUser.interface_language;
      if (savedLanguage && savedLanguage !== language.value) {
        await changeLocalizationLanguage(localization, savedLanguage);
      }
      const savedTheme =
        localUser.theme === "browser" ? "system" : localUser.theme;
      if (savedTheme) applyTheme(savedTheme);
      await refreshUnreadCounts().catch(() => undefined);
    } else clearUnreadCounts();
  } catch {
    /* Keep the previous counts when the account lookup fails. */
  }
}

async function changeLanguage(value: string | number | Array<string | number>) {
  if (typeof value !== "string") return;
  await changeLocalizationLanguage(localization, value);
  if (myUser.value)
    await lemmyApi.saveUserSettings({ interface_language: value });
}

async function signOut() {
  await logout();
  postComposer.value = undefined;
  clearUnreadCounts();
  await router.push("/");
}

watch(routeViewKey, async () => {
  await nextTick();
  const heading = mainContent.value?.querySelector<HTMLElement>("h1");
  (heading ?? mainContent.value)?.focus();
});

watch(
  () => route.path,
  () => {
    void loadShellData();
  },
);

watch(
  [() => route.fullPath, routeTitle, brandName],
  ([, pageName, siteName]) => {
    document.title = pageName ? `${pageName} - ${siteName}` : siteName;
  },
  { immediate: true },
);

onMounted(() => {
  void loadShellData();
  navigationMedia = window.matchMedia("(max-width: 74.999rem)");
  updateNavigationMode();
  navigationMedia.addEventListener("change", updateNavigationMode);
});

onUnmounted(() =>
  navigationMedia?.removeEventListener("change", updateNavigationMode),
);

onErrorCaptured(error => {
  setRouteLoadError(
    route.fullPath,
    error instanceof Error ? error.message : "Unexpected page error.",
  );
  return false;
});
</script>
