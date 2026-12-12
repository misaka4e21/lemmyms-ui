<template>
  <nav
    class="app-navigation"
    :class="{ 'app-navigation--collapsed': collapsed }"
    :aria-label="t('navigation', { defaultValue: 'Navigation' })"
  >
    <header v-if="drawer" class="drawer-header">
      <TopbarIconButton
        class="drawer-toggle"
        :label="t('close_navigation', { defaultValue: 'Close navigation' })"
        @click="$emit('toggle')"
      >
        <var-icon name="window-close" aria-hidden="true" />
      </TopbarIconButton>
      <span class="drawer-title">{{
        t("navigation", { defaultValue: "Navigation" })
      }}</span>
    </header>

    <section
      v-if="drawer"
      class="drawer-account"
      :aria-label="t('account', { defaultValue: 'Account' })"
    >
      <template v-if="account">
        <RouterLink
          class="drawer-user"
          :to="profilePath"
          @click="$emit('navigate')"
        >
          <UserAvatar
            :src="account.avatar ?? undefined"
            :text="account.name.slice(0, 1)"
            size="normal"
          />
          <span class="drawer-user__identity">
            <strong>{{ account.displayName || account.name }}</strong>
            <span class="drawer-user__handle">@{{ account.name }}</span>
          </span>
        </RouterLink>
        <div class="drawer-quick-links">
          <RouterLink
            class="drawer-quick-link"
            to="/notifications"
            @click="$emit('navigate')"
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
            class="drawer-quick-link"
            to="/community_invitations"
            @click="$emit('navigate')"
          >
            <var-icon name="email-outline" aria-hidden="true" />
            <span>{{ t("community_invitations") }}</span>
            <var-badge
              v-if="invitationCount > 0"
              :value="invitationCount"
              max-value="99"
            />
          </RouterLink>
        </div>
      </template>
      <div v-else class="drawer-user drawer-user--guest">
        <span>{{ t("not_signed_in", { defaultValue: "Not signed in" }) }}</span>
        <var-button type="primary" text @click="$emit('login')">{{
          t("login", { defaultValue: "Log in" })
        }}</var-button>
      </div>
    </section>

    <div class="app-navigation__groups">
      <section v-for="group in groups" :key="group.label" class="nav-group">
        <p class="nav-group__label type-overline">{{ group.label }}</p>
        <RouterLink
          v-for="item in group.items"
          :key="item.to"
          class="nav-item"
          :class="{ 'nav-item--active': isActive(item) }"
          :to="item.to"
          :title="item.label"
          :aria-label="item.label"
          :aria-current="isActive(item) ? 'page' : undefined"
          @click="$emit('navigate')"
        >
          <span class="nav-item__icon">
            <var-icon :name="item.icon" aria-hidden="true" />
            <var-badge
              v-if="item.badge"
              class="nav-item__badge"
              :value="item.badge"
              max-value="99"
            />
          </span>
          <span class="nav-item__label">{{ item.label }}</span>
        </RouterLink>
      </section>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { useLocalization } from "../../composables/useLocalization";
import UserAvatar from "../UserAvatar.vue";
import TopbarIconButton from "./TopbarIconButton.vue";
import type { NavigationGroup, NavigationItem } from "./navigation";

const props = defineProps<{
  groups: NavigationGroup[];
  currentPath: string;
  account?: { name: string; displayName?: string; avatar?: string | null };
  unreadCount: number;
  invitationCount: number;
  drawer?: boolean;
  collapsed?: boolean;
}>();

const emit = defineEmits<{
  navigate: [];
  login: [];
  toggle: [];
}>();

const { t } = useLocalization();
const profilePath = computed(() =>
  props.account ? "/u/" + props.account.name : "/",
);

function isActive(item: NavigationItem) {
  if (item.to === "/") return props.currentPath === "/";
  if (props.currentPath === item.to) return true;
  return Boolean(
    item.prefixes?.some(prefix => props.currentPath.startsWith(prefix)),
  );
}
</script>

<style scoped>
.app-navigation {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding: var(--space-5) var(--space-3);
  gap: var(--space-3);
}

.drawer-header {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--divider);
}

.drawer-title {
  color: var(--text-primary);
  font-size: var(--font-size-title);
  font-weight: var(--weight-emphasis);
}

.drawer-account {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--divider);
  border-radius: var(--radius-sm);
  background: var(--surface-card);
}

.drawer-user {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  color: var(--text-primary);
  text-decoration: none;
}

.drawer-user__identity {
  display: grid;
  min-width: 0;
  gap: 0.1rem;
}

.drawer-user__identity strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--font-size-subtitle);
  line-height: var(--line-height-subtitle);
}

.drawer-user__handle {
  overflow: hidden;
  color: var(--text-secondary);
  font-size: var(--font-size-body-2);
  line-height: var(--line-height-body-2);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.drawer-user--guest {
  justify-content: space-between;
  color: var(--text-secondary);
}

.drawer-quick-links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
  padding-top: var(--space-2);
  border-top: 1px solid var(--divider);
}

.drawer-quick-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 36px;
  padding-inline: var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-size: var(--font-size-body-2);
  text-decoration: none;
}

.drawer-quick-link:hover {
  background: var(--surface-hover);
}

.app-navigation__groups {
  display: grid;
  gap: var(--space-3);
}

.nav-group {
  display: grid;
  gap: var(--space-1);
}

.nav-group + .nav-group {
  padding-top: var(--space-3);
  border-top: 1px solid var(--divider);
}

.nav-group__label {
  margin: 0;
  padding-inline: var(--space-3);
  color: var(--text-secondary);
  font-size: 0.6875rem;
  font-weight: 700;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 44px;
  padding-inline: var(--space-3);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  text-decoration: none;
  font-size: var(--font-size-body-2);
  font-weight: var(--weight-medium);
  transition: background 0.18s ease, color 0.18s ease;
}

.nav-item:hover {
  background: var(--surface-hover);
}

.nav-item--active {
  color: var(--color-primary);
  background: var(--surface-selected);
  font-weight: 700;
}

.nav-item__icon {
  position: relative;
  display: inline-flex;
  flex: 0 0 1.5rem;
  width: 1.5rem;
  align-items: center;
  justify-content: center;
  font-size: 1.35rem;
}

.nav-item__badge {
  position: absolute;
  top: -0.6rem;
  inset-inline-end: -1rem;
}

.nav-item__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-navigation--collapsed {
  padding-inline: var(--space-2);
}

.app-navigation--collapsed .nav-group__label,
.app-navigation--collapsed .nav-item__label {
  display: none;
}

.app-navigation--collapsed .nav-item {
  justify-content: center;
  padding-inline: 0;
}

@media (min-width: 48rem) and (max-width: 79.999rem) {
  .app-navigation {
    padding-inline: var(--space-2);
  }

  .nav-group__label,
  .nav-item__label {
    display: none;
  }

  .nav-item {
    justify-content: center;
    padding-inline: 0;
  }
}
</style>
