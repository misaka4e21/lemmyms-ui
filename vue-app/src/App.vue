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
          <var-button ref="menuButton" class="menu-button" text native-type="button"
            :aria-label="t('navigation', { defaultValue: 'Navigation' })" :aria-expanded="navigationOpen"
            :aria-controls="isMobile ? 'primary-navigation-dialog' : 'primary-navigation'
              " round @click="toggleNavigation">
            <var-icon aria-hidden="true" name="menu" />
          </var-button>
          <RouterLink class="brand" to="/" :aria-label="`${brandName} home`">
            <var-space>
              <img v-if="brandIcon" class="brand-icon" :src="brandIcon" alt="site logo"
                @error="brandIconFailed = true" />
              <span style="vertical-align: middle">{{ brandName }}</span>
            </var-space>
          </RouterLink>
        </template>
        <template #right>
          <div class="topbar-actions">
            <var-select class="language-picker" :label="t('language', { defaultValue: 'Language' })" inline
              :hint="false" :model-value="language" :options="languageOptions" @update:model-value="changeLanguage">
              <template #selected>{{ languageOptions.find(option => option.value === language)?.label || language }}</template>
              <template #prepend-icon>
                <var-icon aria-hidden="true" name="translate" />
              </template>
            </var-select>
            <ThemeToggle />
            <template v-if="myUser">
              <NotificationMenu :unread-count="unreadCount" />
              <var-button
                class="topbar-icon-button invitation-button"
                type="default"
                text
                :title="t('community_invitations')"
                :aria-label="t('community_invitations')"
                round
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
              </var-button>
              <var-space align="center" size="mini">
                <var-button type="default" text @click="
                  router.push(`/u/${myUser.local_user_view.person.name}`)
                  " round class="topbar-icon-button">
                  <UserAvatar :src="myUser.local_user_view.person.avatar"
                    :text="myUser.local_user_view.person.name.slice(0, 1)" size="mini" />
                </var-button>
                <var-button class="account-link" type="default" text @click="
                  router.push(`/u/${myUser.local_user_view.person.name}`)
                  ">
                  {{ myUser.local_user_view.person.name }}
                </var-button>
              </var-space>
              <var-button class="topbar-icon-button" type="default" text :title="t('logout')" :aria-label="t('logout')"
                @click="signOut" round>
                <var-icon aria-hidden="true" name="power" />
              </var-button>
            </template>
            <var-loading v-else-if="
              currentUserStatus === 'unknown' ||
              currentUserStatus === 'loading'
            " :aria-label="t('loading', { defaultValue: 'Loading' })" aria-live="polite" type="circle" size="mini" />
            <var-icon v-else-if="currentUserStatus === 'error'" name="warning" role="img" :aria-label="t('account_unavailable', {
              defaultValue: 'Account status unavailable',
            })
              " />
            <var-button v-else-if="currentUserStatus === 'anonymous'" class="account-link" type="default" text
              @click="router.push('/login')">{{ t("login", { defaultValue: "Log in" }) }}</var-button>
          </div>
        </template>
      </var-app-bar>
    </header>

    <div class="workspace">
      <var-overlay v-if="isMobile && navigationOpen" class="scrim" @click="closeNavigation(true)" />
      <aside v-if="!isMobile || navigationOpen" :id="isMobile ? 'primary-navigation-dialog' : 'primary-navigation'"
        ref="navigationPanel" class="navigation-panel" :class="{
          'navigation-panel-modal': isMobile,
          'navigation-panel-collapsed': !isMobile && !navigationOpen,
        }" :role="isMobile ? 'dialog' : 'complementary'" :aria-label="t('navigation', { defaultValue: 'Navigation' })"
        :aria-modal="isMobile ? 'true' : undefined" @keydown="handleNavigationKeydown">
        <var-tree-menu class="navigation-tree-menu" :options="navigationOptions" :active="route.path" ripple />
      </aside>

      <main id="main-content" ref="mainContent" tabindex="-1" :aria-busy="navigationPending">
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
    render: ({ node }) => value === "/create_post" ? h(
      "a",
      { href: value, class: "tree-menu-route-link", onClick: (event: MouseEvent) => {
        if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) {
          event.preventDefault();
          void openPostComposer(router);
        }
        onDestination();
      } },
      node,
    ) : h(
        RouterLink,
        { to: value, class: "tree-menu-route-link", onClick: onDestination },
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
        navigationItem("/site", t("site_information", { defaultValue: "Site information" })),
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
        navigationItem(
          "/community_invitations",
          t("community_invitations"),
        ),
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
const menuButton = ref<{ $el: HTMLButtonElement }>();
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
  if (restoreFocus) void nextTick(() => menuButton.value?.$el.focus());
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

<style>
:root {
  font-family: Roboto, Arial, sans-serif;
  --shell-topbar-height: 64px;
}

* {
  box-sizing: border-box;
}

html,
body,
#app {
  min-height: 100%;
  margin: 0;
}

body {
  background: var(--color-body, #f7f5fa);
  color: var(--color-text, #212121);
}

a {
  color: var(--color-primary, #6200ee);
}

.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.topbar-bar {
  --app-bar-height: var(--shell-topbar-height);
  --app-bar-surface-color: var(--color-surface-container, var(--color-body));
  --app-bar-surface-text-color: var(--color-text);
}

.topbar .menu-button {
  display: inline-flex;
  width: 48px;
  min-width: 48px;
  height: 48px;
  padding: 0;
  align-items: center;
  justify-content: center;
  flex: 0 0 48px;
}

.brand {
  display: inline-flex;
  align-items: center;
  max-width: min(40vw, 18rem);
  overflow: hidden;
  font-size: 1.25rem;
  font-weight: 700;
  text-decoration: none;
  color: inherit;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.brand-icon {
  display: block;
  height: 2rem;
  object-fit: contain;
}

.brand>span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.filters>label>.var-select {
  min-width: 10rem;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.language-picker {
  width: clamp(7.5rem, 20vw, 9rem);
  min-width: 0;
  font-size: 0.875rem;
}

.topbar-actions .topbar-icon-button {
  display: inline-flex;
  width: 48px;
  min-width: 48px;
  height: 48px;
  padding: 0;
  align-items: center;
  justify-content: center;
}

.account-link {
  min-width: 0;
}

.workspace {
  display: flex;
  flex: 1;
  min-height: calc(100vh - var(--shell-topbar-height));
}

.navigation-panel {
  width: 17rem;
  flex: 0 0 17rem;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  background: var(--color-surface-container-low, #f1eff5);
}

.navigation-panel-collapsed {
  width: 0;
  flex-basis: 0;
  overflow: hidden;
  border: 0;
}

.tree-menu-route-link {
  display: block;
  color: inherit;
  text-decoration: none;
}

main {
  min-width: 0;
  flex: 1;
  outline: none;
  padding: clamp(1rem, 3vw, 2.5rem);
  background: var(--color-body, #f7f5fa);
}

.markdown .task-list-checkbox {
  display: inline-grid;
  width: 1.25em;
  color: var(--color-primary);
  font-weight: 700;
}

.markdown {
  overflow-wrap: anywhere;
  line-height: 1.65;
}

.markdown img,
.markdown video {
  max-width: 100%;
  height: auto;
}

.markdown table {
  border-collapse: collapse;
  max-width: 100%;
  overflow-x: auto;
}

.markdown th,
.markdown td {
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--color-outline-variant, #dedede);
  text-align: start;
}

.main-content-frame {
  width: min(100%, 86rem);
  margin: 0 auto;
}

.app-shell :focus-visible {
  outline: 3px solid var(--color-primary, #6200ee);
  outline-offset: 3px;
}

.app-shell main:focus-visible {
  outline: none;
}

.skip-link {
  position: fixed;
  top: 0.5rem;
  left: 0.5rem;
  z-index: 10;
  padding: 0.75rem 1rem;
  background: var(--color-surface-container, #fff);
  transform: translateY(-150%);
}

.skip-link:focus {
  transform: translateY(0);
}

.error-banner {
  margin: 2rem auto;
  max-width: 42rem;
  padding: 1.5rem;
  border: 1px solid var(--color-danger, #b00020);
  border-radius: 4px;
}

.page-enter-active,
.page-leave-active {
  transition: opacity 0.12s ease;
}

.page-enter-from,
.page-leave-to {
  opacity: 0;
}

.scrim {
  position: fixed;
  inset: var(--shell-topbar-height) 0 0;
  z-index: 4;
  background: rgb(0 0 0 / 48%);
}

.navigation-panel-modal {
  position: fixed;
  z-index: 5;
  top: var(--shell-topbar-height);
  bottom: 0;
  left: 0;
  width: min(20rem, calc(100vw - 3rem));
  box-shadow: 0 8px 24px rgb(0 0 0 / 30%);
}

@media (max-width: 40rem) {
  :root {
    --shell-topbar-height: 56px;
  }

  main {
    padding: 1rem;
  }

  .topbar {
    gap: 0.5rem;
    padding-inline: 0.75rem;
  }

  .topbar-actions {
    gap: 0.5rem;
  }

  .topbar-bar .var-app-bar__toolbar {
    padding-inline: 0.75rem;
    justify-content: space-between;
  }

  .topbar-bar .var-app-bar__left {
    position: static;
    flex: 1 1 0;
    min-width: 0;
  }

  .topbar-bar .var-app-bar__right {
    position: static;
    flex: 0 0 auto;
  }

  .topbar-bar .var-app-bar__toolbar > .var-app-bar__title {
    display: none;
  }

  .brand {
    min-width: 0;
  }

  .language-picker {
    min-width: 0;
  }

  .topbar-actions .var-space .account-link {
    display: none;
  }
}

@media (min-width: 75rem) {
  .menu-button {
    display: block;
  }
}

@media (max-width: 22.5rem) {
  .brand {
    display: none;
  }
  .topbar-actions {
    gap: 0;
  }
  .language-picker {
    width: 6.5rem;
  }
}

@media (max-width: 74.999rem) {
  .navigation-panel {
    border: 0;
  }
}

@media (prefers-reduced-motion: reduce) {

  *,
  *::before,
  *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
</style>
