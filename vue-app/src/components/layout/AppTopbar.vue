<template>
  <header class="app-topbar" role="banner">
    <div class="app-topbar__brand">
      <TopbarIconButton
        ref="menuButton"
        class="menu-button"
        :label="t('navigation', { defaultValue: 'Navigation' })"
        :aria-expanded="menuExpanded"
        :aria-controls="menuControls"
        @click="$emit('menu')"
      >
        <var-icon aria-hidden="true" name="menu" />
      </TopbarIconButton>
      <RouterLink
        class="brand"
        to="/"
        :aria-label="t('home', { defaultValue: 'Home' })"
      >
        <img
          v-if="brandIcon"
          class="brand-icon"
          :src="brandIcon"
          alt=""
          @error="$emit('brand-icon-error')"
        />
        <span class="brand-name">{{ brandName }}</span>
      </RouterLink>
    </div>

    <div class="app-topbar__search">
      <form class="topbar-search" role="search" @submit.prevent="submitSearch">
        <var-input
          v-model="searchText"
          class="topbar-search__input"
          :hint="false"
          :aria-label="t('search', { defaultValue: 'Search' })"
          :placeholder="t('search', { defaultValue: 'Search' })"
          prepend-icon="magnify"
          clearable
        />
        <var-button
          class="topbar-search-button"
          native-type="submit"
          type="primary"
          >{{ t("search", { defaultValue: "Search" }) }}</var-button
        >
      </form>
      <TopbarIconButton
        class="mobile-search-button"
        :label="t('search', { defaultValue: 'Search' })"
        @click="openSearch"
      >
        <var-icon aria-hidden="true" name="magnify" />
      </TopbarIconButton>
    </div>

    <div class="app-topbar__actions">
      <template v-if="account">
        <var-button
          class="create-post-button"
          type="primary"
          :aria-label="t('create_post')"
          @click="$emit('create')"
        >
          <var-icon aria-hidden="true" name="plus" />
          <span class="create-post-label">{{ t("create_post") }}</span>
        </var-button>
        <NotificationMenu :unread-count="unreadCount" />
        <var-menu
          ref="accountMenu"
          trigger="click"
          placement="bottom-end"
          :offset-y="8"
        >
          <TopbarIconButton class="account-button" :label="account.name">
            <UserAvatar
              :src="account.avatar ?? undefined"
              :text="account.name.slice(0, 1)"
              size="mini"
            />
          </TopbarIconButton>
          <template #menu>
            <section
              class="account-menu"
              :aria-label="t('account', { defaultValue: 'Account' })"
            >
              <RouterLink
                class="account-menu__profile"
                :to="profilePath"
                @click="closeAccountMenu"
              >
                <UserAvatar
                  :src="account.avatar ?? undefined"
                  :text="account.name.slice(0, 1)"
                  size="small"
                />
                <span>{{ account.displayName || account.name }}</span>
              </RouterLink>
              <RouterLink
                class="account-menu__item"
                to="/notifications"
                @click="closeAccountMenu"
              >
                <var-icon name="bell-outline" aria-hidden="true" />
                <span>{{ t("notifications") }}</span>
                <var-badge
                  v-if="unreadCount > 0"
                  :value="unreadCount"
                  max-value="99"
                />
              </RouterLink>
              <RouterLink
                class="account-menu__item"
                to="/community_invitations"
                @click="closeAccountMenu"
              >
                <var-icon name="email-outline" aria-hidden="true" />
                <span>{{ t("community_invitations") }}</span>
                <var-badge
                  v-if="invitationCount > 0"
                  :value="invitationCount"
                  max-value="99"
                />
              </RouterLink>
              <RouterLink
                class="account-menu__item"
                to="/settings"
                @click="closeAccountMenu"
              >
                <var-icon name="cog-outline" aria-hidden="true" />
                <span>{{ t("settings") }}</span>
              </RouterLink>
              <div class="account-menu__preference">
                <span>{{ t("theme", { defaultValue: "Theme" }) }}</span>
                <ThemeToggle />
              </div>
              <LocalizedSelect
                class="account-menu__language"
                :label="t('language', { defaultValue: 'Language' })"
                :model-value="language"
                :options="languageOptions"
                @update:model-value="$emit('change-language', $event)"
              />
              <var-button class="account-menu__item" text @click="logout">
                <var-icon name="power" aria-hidden="true" />
                <span>{{ t("logout") }}</span>
              </var-button>
            </section>
          </template>
        </var-menu>
      </template>
      <var-loading
        v-else-if="status === 'unknown' || status === 'loading'"
        :aria-label="t('loading', { defaultValue: 'Loading' })"
        aria-live="polite"
        type="circle"
        size="mini"
      />
      <var-icon
        v-else-if="status === 'error'"
        name="warning"
        role="img"
        :aria-label="
          t('account_unavailable', {
            defaultValue: 'Account status unavailable',
          })
        "
      />
      <var-button
        v-else-if="status === 'anonymous'"
        class="login-button"
        type="primary"
        text
        @click="$emit('login')"
        >{{ t("login", { defaultValue: "Log in" }) }}</var-button
      >
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink } from "vue-router";
import type { CurrentUserStatus } from "../../services/session";
import { useLocalization } from "../../composables/useLocalization";
import NotificationMenu from "../NotificationMenu.vue";
import UserAvatar from "../UserAvatar.vue";
import ThemeToggle from "../ThemeToggle.vue";
import LocalizedSelect from "../LocalizedSelect.vue";
import TopbarIconButton from "./TopbarIconButton.vue";

const props = withDefaults(
  defineProps<{
    brandName: string;
    brandIcon?: string;
    menuExpanded?: boolean;
    menuControls?: string;
    account?: {
      name: string;
      displayName?: string;
      avatar?: string | null;
    };
    unreadCount: number;
    invitationCount: number;
    language: string;
    languageOptions: Array<{ label: string; value: string }>;
    status: CurrentUserStatus;
  }>(),
  {
    brandIcon: undefined,
    menuExpanded: false,
    menuControls: "primary-navigation",
    account: undefined,
  },
);

const emit = defineEmits<{
  menu: [];
  search: [query: string];
  create: [];
  login: [];
  logout: [];
  "change-language": [value: string | number | Array<string | number>];
  "brand-icon-error": [];
}>();

const { t } = useLocalization();
const searchText = ref("");
const menuButton = ref<{ focus: () => void }>();
const accountMenu = ref<{ close: () => void }>();
const profilePath = computed(() =>
  props.account ? "/u/" + props.account.name : "/",
);

function submitSearch() {
  emit("search", searchText.value.trim());
}

function openSearch() {
  emit("search", searchText.value.trim());
}

function closeAccountMenu() {
  accountMenu.value?.close();
}

function logout() {
  accountMenu.value?.close();
  emit("logout");
}

defineExpose({
  focusMenu: () => menuButton.value?.focus(),
});
</script>

<style scoped>
.app-topbar {
  position: sticky;
  top: 0;
  z-index: var(--z-topbar, 30);
  display: grid;
  grid-template-columns: minmax(0, auto) minmax(12rem, 36rem) minmax(0, auto);
  align-items: center;
  gap: var(--space-4);
  min-height: var(--shell-topbar-height);
  padding-inline: var(--shell-padding);
  background: color-mix(in srgb, var(--surface-panel) 92%, transparent);
  color: var(--text-primary);
  border-bottom: 1px solid color-mix(in srgb, var(--divider) 55%, transparent);
  backdrop-filter: blur(18px);
}

.app-topbar__brand,
.app-topbar__search,
.app-topbar__actions {
  display: flex;
  align-items: center;
  min-width: 0;
}

.app-topbar__brand {
  gap: var(--space-2);
}

.app-topbar__search {
  justify-content: center;
}

.app-topbar__actions {
  justify-content: flex-end;
  gap: var(--space-2);
}

.topbar-search {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: min(100%, 36rem);
}

.topbar-search__input {
  flex: 1;
  min-width: 0;
}

.topbar-search__input :deep(.var-field-decorator) {
  --field-decorator-standard-normal-non-hint-margin-top: 0px;
  --field-decorator-standard-normal-non-hint-margin-bottom: 0px;
}

.topbar-search-button {
  flex: 0 0 auto;
  white-space: nowrap;
}

.topbar-search__input :deep(.var-input__decorator) {
  background: var(--surface-subtle);
  border-radius: var(--radius-pill);
  padding-inline: var(--space-3);
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  color: inherit;
  font-size: var(--font-size-title);
  font-weight: var(--weight-emphasis);
  letter-spacing: -0.035em;
  text-decoration: none;
}

.brand-icon {
  display: block;
  height: 2rem;
  object-fit: contain;
}

.brand-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.create-post-button {
  gap: var(--space-2);
  white-space: nowrap;
}

.mobile-search-button {
  display: none;
}

.account-menu {
  display: grid;
  gap: var(--space-1);
  width: min(17rem, calc(100vw - 2rem));
  padding: var(--space-2);
}

.account-menu__profile,
.account-menu__item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 40px;
  padding-inline: var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  text-decoration: none;
}

.account-menu__profile:hover,
.account-menu__item:hover {
  background: var(--surface-hover);
}

.account-menu__profile {
  padding-block: var(--space-2);
  border-bottom: 1px solid var(--divider);
  font-weight: var(--weight-emphasis);
}

.account-menu__item :deep(.var-badge) {
  margin-inline-start: auto;
}

.account-menu__preference {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 40px;
  padding-inline: var(--space-2);
}

.account-menu__preference :deep(.topbar-icon-button) {
  width: 2.5rem;
  min-width: 2.5rem;
  height: 2.5rem;
}

.account-menu__language {
  padding-inline: var(--space-2);
}

.menu-button {
  display: inline-flex;
}

@media (max-width: 39.999rem) {
  .app-topbar {
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: var(--space-2);
  }

  .app-topbar__search {
    justify-content: flex-end;
  }

  .topbar-search {
    display: none;
  }

  .mobile-search-button {
    display: inline-flex;
  }

  .create-post-label {
    display: none;
  }
}

@media (max-width: 29.999rem) {
  .brand-name {
    display: none;
  }

  .app-topbar__actions {
    gap: var(--space-1);
  }
}
</style>
