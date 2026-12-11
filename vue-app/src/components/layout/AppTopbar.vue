<template>
  <header class="app-topbar" role="banner">
    <div class="app-topbar__brand">
      <TopbarIconButton
        v-if="showMenu"
        ref="menuButton"
        class="menu-button"
        :label="t('navigation', { defaultValue: 'Navigation' })"
        :aria-expanded="menuExpanded"
        aria-controls="primary-navigation-dialog"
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
        <TopbarIconButton
          class="account-button"
          :label="account.name"
          @click="$emit('profile')"
        >
          <UserAvatar
            :src="account.avatar ?? undefined"
            :text="account.name.slice(0, 1)"
            size="mini"
          />
        </TopbarIconButton>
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
import { ref } from "vue";
import { RouterLink } from "vue-router";
import type { CurrentUserStatus } from "../../services/session";
import { useLocalization } from "../../composables/useLocalization";
import NotificationMenu from "../NotificationMenu.vue";
import UserAvatar from "../UserAvatar.vue";
import TopbarIconButton from "./TopbarIconButton.vue";

withDefaults(
  defineProps<{
    brandName: string;
    brandIcon?: string;
    showMenu?: boolean;
    menuExpanded?: boolean;
    account?: { name: string; avatar?: string | null };
    unreadCount: number;
    status: CurrentUserStatus;
  }>(),
  {
    brandIcon: undefined,
    showMenu: false,
    menuExpanded: false,
    account: undefined,
  },
);

const emit = defineEmits<{
  menu: [];
  search: [query: string];
  create: [];
  profile: [];
  login: [];
  "brand-icon-error": [];
}>();

const { t } = useLocalization();
const searchText = ref("");
const menuButton = ref<{ focus: () => void }>();

function submitSearch() {
  emit("search", searchText.value.trim());
}

function openSearch() {
  emit("search", searchText.value.trim());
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
  background: var(--surface-panel);
  color: var(--text-primary);
  box-shadow:
    0 1px 2px rgb(0 0 0 / 16%),
    0 2px 4px rgb(0 0 0 / 8%);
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
  width: min(100%, 36rem);
}

.topbar-search__input {
  width: 100%;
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

.menu-button {
  display: inline-flex;
}

@media (min-width: 48rem) {
  .menu-button {
    display: none;
  }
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
