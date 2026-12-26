<template>
  <div
    v-if="!initialNavigationReady"
    class="boot-loading"
    role="status"
    aria-live="polite"
  >
    <Loading type="circle" />
    <span>{{ t("loading", { defaultValue: "Loading" }) }}</span>
  </div>
  <RouterView v-else-if="route.meta.installationAdmin" />
  <RouterView v-else-if="route.meta.embed && !adultConsentRequired" />
  <AdultConsentGate v-else-if="adultConsentRequired" />
  <div v-else class="app-shell">
    <a class="skip-link" href="#main-content" @click.prevent="focusMain">{{
      t("jump_to_content", { defaultValue: "Skip to content" })
    }}</a>
    <AppTopbar
      ref="topbar"
      :brand-name="brandName"
      :brand-icon="brandIcon"
      :menu-expanded="isMobile ? navigationOpen : desktopNavigationOpen"
      :menu-controls="
        isMobile ? 'primary-navigation-dialog' : 'primary-navigation'
      "
      :account="account"
      :unread-count="unreadCount"
      :invitation-count="invitationCount"
      :language="language"
      :language-options="languageOptions"
      :status="currentUserStatus"
      @menu="toggleNavigation"
      @search="submitSearch"
      @create="openComposer"
      @login="openLogin"
      @logout="signOut"
      @change-language="changeLanguage"
      @brand-icon-error="brandIconFailed = true"
    />

    <div
      v-if="navigationPending"
      class="navigation-loading-status"
      role="status"
      aria-live="polite"
    >
      <Loading type="circle" size="mini" />
      <span>{{ t("loading", { defaultValue: "Loading" }) }}</span>
    </div>

    <div
      class="workspace"
      :class="{
        'workspace--nav-collapsed': !isMobile && !desktopNavigationOpen,
      }"
    >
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
          'navigation-panel-collapsed': !isMobile && !desktopNavigationOpen,
        }"
        :role="isMobile ? 'dialog' : 'complementary'"
        :aria-label="t('navigation', { defaultValue: 'Navigation' })"
        :aria-modal="isMobile ? 'true' : undefined"
        @keydown="handleNavigationKeydown"
      >
        <AppNavigation
          :groups="navigationGroups"
          :current-path="route.path"
          :account="account"
          :unread-count="unreadCount"
          :invitation-count="invitationCount"
          :drawer="isMobile"
          :collapsed="!isMobile && !desktopNavigationOpen"
          @navigate="onDestination"
          @login="openLogin"
          @toggle="closeNavigation(true)"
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
  <PostComposer
    v-if="initialNavigationReady && !route.meta.installationAdmin"
  />
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onErrorCaptured,
  onMounted,
  onUnmounted,
  ref,
  watch,
} from "vue";
import { RouterView, useRoute, useRouter } from "vue-router";
import { Loading, LoadingBar } from "@varlet/ui";

import { useLocalization } from "./composables/useLocalization";
import LocalizedButton from "./components/LocalizedButton.vue";
import AdultConsentGate from "./components/AdultConsentGate.vue";
import AppTopbar from "./components/layout/AppTopbar.vue";
import AppNavigation from "./components/layout/AppNavigation.vue";
import type {
  NavigationGroup,
  NavigationItem,
} from "./components/layout/navigation";
import PostComposer from "./components/PostComposer.vue";
import { openPostComposer, postComposer } from "./services/postComposer";
import {
  currentRouteState,
  initialNavigationReady,
  navigationPending,
  reloadCurrentRoute,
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
  loadNavigationCurrentUser,
  logout,
  refreshCurrentUser,
  updateCurrentUserSettings,
} from "./services/session";
import {
  loadSharedSite,
  refreshSharedSite,
  sharedSiteIdentity,
  sharedSiteSettings,
} from "./services/site";
import { adultConsentRequired } from "./services/consent";
import { applyTheme } from "./services/theme";
import { setPreference } from "./services/preferences";
import {
  clearUnreadCounts,
  refreshUnreadCounts,
  startUnreadPolling,
  stopUnreadPolling,
  unreadCounts,
} from "./services/unread";
import { clearMarkdownDrafts } from "./services/drafts";

const route = useRoute();
const router = useRouter();
const routeLoadError = computed(() =>
  currentRouteState.value?.fullPath === route.fullPath
    ? currentRouteState.value.loadError
    : undefined,
);
const { t, localization, language } = useLocalization();
const myUser = currentUser;
const accountRevision = ref(0);
const routeViewKey = computed(() => {
  if (
    currentUser.value?.local_user_view.local_user.infinite_scroll_enabled !==
    true
  ) {
    return `${accountRevision.value}:${route.fullPath}`;
  }
  const query = { ...route.query };
  delete query.cursor;
  return `${accountRevision.value}:${
    router.resolve({ path: route.path, query, hash: route.hash }).fullPath
  }`;
});
const localSite = sharedSiteSettings;
const siteIdentity = sharedSiteIdentity;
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
watch(
  () => siteIdentity.value?.icon,
  () => {
    brandIconFailed.value = false;
  },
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
const reportCount = computed(() => unreadCounts.value.reportCount);
const applicationCount = computed(
  () => unreadCounts.value.registrationApplicationCount,
);
const pendingFollowCount = computed(
  () => unreadCounts.value.pendingFollowCount,
);
const languageOptions = computed(() =>
  supportedLanguages.map(language => ({
    label: language.name,
    value: language.code,
  })),
);
const account = computed(() => {
  const person = myUser.value?.local_user_view.person;
  return person
    ? {
        name: person.name,
        displayName: person.display_name ?? undefined,
        avatar: person.avatar ?? undefined,
      }
    : undefined;
});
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

const navigationGroups = computed<NavigationGroup[]>(() => {
  const groups: NavigationGroup[] = [
    {
      label: t("feeds", { defaultValue: "Explore" }),
      items: [
        {
          label: t("home", { defaultValue: "Home" }),
          to: "/",
          icon: "home",
        },
        {
          label: t("search"),
          to: "/search",
          icon: "magnify",
        },
        {
          label: t("communities"),
          to: "/communities",
          icon: "chat-processing-outline",
          prefixes: ["/communities", "/c/"],
        },
        {
          label: t("multi_communities"),
          to: "/multi_communities",
          icon: "notebook",
          prefixes: ["/multi_communities", "/m/"],
        },
        {
          label: t("instances"),
          to: "/instances",
          icon: "wifi",
        },
        {
          label: t("modlog"),
          to: "/modlog",
          icon: "history",
        },
        {
          label: t("site_information", { defaultValue: "Site information" }),
          to: "/site",
          icon: "information-outline",
        },
      ],
    },
  ];

  if (myUser.value && !myUser.value.local_user_view.banned) {
    const items: NavigationItem[] = [];
    if (canCreateCommunity.value) {
      items.push({
        label: t("create_community"),
        to: "/create_community",
        icon: "plus-circle-outline",
      });
    }
    items.push({
      label: t("create_multi_community", {
        defaultValue: "Create multi-community",
      }),
      to: "/create_multi_community",
      icon: "plus",
    });
    groups.push({
      label: t("create", { defaultValue: "Create" }),
      items,
    });
  }

  if (myUser.value) {
    const person = myUser.value.local_user_view.person;
    groups.push({
      label: t("settings"),
      items: [
        {
          label: t("profile", { defaultValue: "Profile" }),
          to: "/u/" + person.name,
          icon: "account-circle-outline",
          prefixes: ["/u/"],
        },
        {
          label: t("notifications"),
          to: "/notifications",
          icon: "bell-outline",
          badge: unreadCount.value || undefined,
        },
        {
          label: t("community_invitations"),
          to: "/community_invitations",
          icon: "email-outline",
          badge: invitationCount.value || undefined,
        },
        {
          label: t("settings"),
          to: "/settings",
          icon: "cog-outline",
        },
      ],
    });
  }

  if (myUser.value && canModerate.value) {
    groups.push({
      label: t("moderation", { defaultValue: "Moderation" }),
      items: [
        {
          label: t("pending_follows", { defaultValue: "Pending follows" }),
          to: "/pending_follows",
          icon: "account-circle",
          badge: pendingFollowCount.value || undefined,
        },
        {
          label: t("reports"),
          to: "/reports",
          icon: "alert-outline",
          badge: reportCount.value || undefined,
        },
      ],
    });
  }

  if (isAdmin.value) {
    groups.push({
      label: t("admin", { defaultValue: "Administration" }),
      items: [
        {
          label: t("admin", { defaultValue: "Site settings" }),
          to: "/admin",
          icon: "wrench",
        },
        {
          label: t("registration_applications", {
            defaultValue: "Registration applications",
          }),
          to: "/registration_applications",
          icon: "card-account-details-outline",
          badge: applicationCount.value || undefined,
        },
      ],
    });
  }

  groups.push({
    label: t("legal_information", { defaultValue: "Legal information" }),
    items: [
      {
        label: t("legal_information", { defaultValue: "Legal information" }),
        to: "/legal",
        icon: "file-document-outline",
      },
    ],
  });

  return groups;
});

const mainContent = ref<HTMLElement>();
const topbar = ref<{ focusMenu: () => void }>();
const navigationPanel = ref<HTMLElement>();
const isMobile = ref(false);
const navigationOpen = ref(true);
const desktopNavigationOpen = ref(true);
let navigationMedia: MediaQueryList | undefined;

function updateNavigationMode(event?: MediaQueryListEvent) {
  isMobile.value = event?.matches ?? navigationMedia?.matches ?? false;
  navigationOpen.value = !isMobile.value;
}

function toggleNavigation() {
  if (!isMobile.value) {
    desktopNavigationOpen.value = !desktopNavigationOpen.value;
    return;
  }
  navigationOpen.value = !navigationOpen.value;
  if (navigationOpen.value) {
    void nextTick(() =>
      navigationPanel.value
        ?.querySelector<HTMLElement>(".drawer-toggle")
        ?.focus(),
    );
  }
}

function closeNavigation(restoreFocus = false) {
  if (!isMobile.value) return;
  navigationOpen.value = false;
  if (restoreFocus) void nextTick(() => topbar.value?.focusMenu());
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

function submitSearch(query: string) {
  void router.push({ name: "search", query: query ? { q: query } : {} });
}

function openLogin() {
  const current = router.currentRoute.value;
  void router.push({
    name: "login",
    query: current.name === "login" ? {} : { prev: current.fullPath },
  });
}

function openComposer() {
  const data = currentRouteState.value?.data as
    | {
        community?: {
          community_view?: { community?: { id?: number } };
        };
      }
    | undefined;
  const communityId = data?.community?.community_view?.community?.id;
  void openPostComposer(router, communityId ? { communityId } : {});
}

async function loadShellData(options: { refresh?: boolean } = {}) {
  if (
    route.meta.installationAdmin ||
    !router.currentRoute.value.matched.length
  ) {
    return;
  }
  const [siteResult, userResult] = await Promise.allSettled([
    options.refresh ? refreshSharedSite() : loadSharedSite(),
    options.refresh ? refreshCurrentUser() : loadNavigationCurrentUser(),
  ]);
  if (siteResult.status === "fulfilled") brandIconFailed.value = false;
  if (userResult.status === "fulfilled") {
    const user = userResult.value;
    if (user) {
      await applyCurrentUserPreferences();
      await refreshUnreadCounts().catch(() => undefined);
      startUnreadPolling();
    } else clearUnreadCounts();
  }
}

async function applyCurrentUserPreferences() {
  const localUser = myUser.value?.local_user_view.local_user;
  if (!localUser) return;
  const savedLanguage = localUser.interface_language;
  if (savedLanguage && savedLanguage !== language.value) {
    await changeLocalizationLanguage(localization, savedLanguage);
  }
  const savedTheme = localUser.theme === "browser" ? "system" : localUser.theme;
  if (savedTheme) applyTheme(savedTheme);
}

async function changeLanguage(value: string | number | Array<string | number>) {
  if (typeof value !== "string") return;
  await changeLocalizationLanguage(localization, value);
  if (!myUser.value) return;
  const result = await lemmyApi.saveUserSettings({ interface_language: value });
  if (result.state === "success") {
    updateCurrentUserSettings({ interface_language: value });
    setPreference("interfaceLanguage", value);
  }
}

async function signOut() {
  const wasHome = router.currentRoute.value.fullPath === "/";
  await logout();
  postComposer.value = undefined;
  clearMarkdownDrafts();
  clearUnreadCounts();
  await router.push("/");
  if (wasHome) await reloadCurrentRoute(router);
}

let shellRevalidation: Promise<void> | undefined;
let lastRevalidation = 0;

async function revalidateShell(options: { reloadRoute?: boolean } = {}) {
  if (shellRevalidation) return shellRevalidation;
  const task = (async () => {
    const previousUserId = myUser.value?.local_user_view.person.id;
    const wasAuthenticated = Boolean(myUser.value);
    await Promise.allSettled([refreshSharedSite(), refreshCurrentUser()]);
    const user = myUser.value;
    const nextUserId = user?.local_user_view.person.id;
    const authChanged = wasAuthenticated !== Boolean(user);
    const accountChanged = previousUserId !== nextUserId;

    if (user) {
      await applyCurrentUserPreferences().catch(() => undefined);
      await refreshUnreadCounts().catch(() => undefined);
      startUnreadPolling();
    } else {
      clearUnreadCounts();
    }
    if (authChanged || accountChanged) {
      postComposer.value = undefined;
      clearMarkdownDrafts();
    }

    const current = router.currentRoute.value;
    if (wasAuthenticated && !user && current.meta.requiresAuth) {
      await router.replace({
        name: "login",
        query: { prev: current.fullPath },
      });
      return;
    }
    if (user && current.meta.anonymousOnly) {
      await router.replace("/");
      return;
    }
    if (options.reloadRoute || authChanged || accountChanged) {
      await reloadCurrentRoute(router);
      accountRevision.value += 1;
    }
  })();
  shellRevalidation = task;
  try {
    await task;
  } catch {
    /* Background revalidation keeps the last usable shell state. */
  } finally {
    if (shellRevalidation === task) shellRevalidation = undefined;
  }
}

function revalidateOnResume(reloadRoute = false) {
  if (route.meta.installationAdmin) return;
  const now = Date.now();
  if (!reloadRoute && now - lastRevalidation < 1_000) return;
  lastRevalidation = now;
  void revalidateShell({ reloadRoute });
}

function handleVisibilityChange() {
  if (document.visibilityState === "visible") revalidateOnResume();
}

function handleWindowFocus() {
  revalidateOnResume();
}

function handlePageShow(event: PageTransitionEvent) {
  if (event.persisted) revalidateOnResume(true);
}

watch(routeViewKey, async () => {
  await nextTick();
  const heading = mainContent.value?.querySelector<HTMLElement>("h1");
  (heading ?? mainContent.value)?.focus();
});

watch(
  () => route.path,
  () => {
    if (route.meta.installationAdmin) {
      stopUnreadPolling();
      return;
    }
    void loadShellData();
  },
);

watch(navigationPending, pending => {
  if (!initialNavigationReady.value) return;
  if (pending) LoadingBar.start();
  else LoadingBar.finish();
});

watch(
  () => myUser.value,
  user => {
    if (user) void applyCurrentUserPreferences();
  },
);

watch(
  [() => route.fullPath, routeTitle, brandName],
  ([, pageName, siteName]) => {
    document.title = pageName ? pageName + " - " + siteName : siteName;
  },
  { immediate: true },
);

onMounted(() => {
  void loadShellData();
  window.addEventListener("focus", handleWindowFocus);
  window.addEventListener("pageshow", handlePageShow);
  document.addEventListener("visibilitychange", handleVisibilityChange);
  navigationMedia = window.matchMedia("(max-width: 47.999rem)");
  updateNavigationMode();
  navigationMedia.addEventListener("change", updateNavigationMode);
});

onUnmounted(() => {
  window.removeEventListener("focus", handleWindowFocus);
  window.removeEventListener("pageshow", handlePageShow);
  document.removeEventListener("visibilitychange", handleVisibilityChange);
  navigationMedia?.removeEventListener("change", updateNavigationMode);
  stopUnreadPolling();
  LoadingBar.finish();
});

onErrorCaptured(error => {
  setRouteLoadError(
    route.fullPath,
    error instanceof Error ? error.message : "Unexpected page error.",
  );
  return false;
});
</script>
