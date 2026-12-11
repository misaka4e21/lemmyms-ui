<template>
  <nav
    class="app-navigation"
    :aria-label="t('navigation', { defaultValue: 'Navigation' })"
  >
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

    <div class="app-navigation__footer">
      <var-menu
        v-if="account"
        ref="accountMenu"
        trigger="click"
        placement="top-start"
        :offset-y="8"
      >
        <var-button class="nav-user" text>
          <UserAvatar
            :src="account.avatar ?? undefined"
            :text="account.name.slice(0, 1)"
            size="mini"
          />
          <span class="nav-user__name">{{ account.name }}</span>
        </var-button>
        <template #menu>
          <section class="account-menu">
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
              <span>{{ account.name }}</span>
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
      <var-button v-else class="nav-login" text @click="$emit('login')">{{
        t("login", { defaultValue: "Log in" })
      }}</var-button>

      <div v-if="!account" class="nav-preferences">
        <ThemeToggle />
        <LocalizedSelect
          class="nav-language"
          :label="t('language', { defaultValue: 'Language' })"
          hide-label
          :model-value="language"
          :options="languageOptions"
          @update:model-value="$emit('change-language', $event)"
        />
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink } from "vue-router";
import { useLocalization } from "../../composables/useLocalization";
import ThemeToggle from "../ThemeToggle.vue";
import UserAvatar from "../UserAvatar.vue";
import LocalizedSelect from "../LocalizedSelect.vue";
import type { NavigationGroup, NavigationItem } from "./navigation";

const props = defineProps<{
  groups: NavigationGroup[];
  currentPath: string;
  account?: { name: string; avatar?: string | null };
  language: string;
  languageOptions: Array<{ label: string; value: string }>;
  unreadCount: number;
  invitationCount: number;
}>();

const emit = defineEmits<{
  navigate: [];
  login: [];
  logout: [];
  "change-language": [value: string | number | Array<string | number>];
}>();

const { t } = useLocalization();
const accountMenu = ref<{ close: () => void }>();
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

function closeAccountMenu() {
  accountMenu.value?.close();
  emit("navigate");
}

function logout() {
  accountMenu.value?.close();
  emit("logout");
}
</script>

<style scoped>
.app-navigation {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding: var(--space-3);
  gap: var(--space-3);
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
}

.nav-item:hover {
  background: var(--surface-hover);
}

.nav-item--active {
  color: var(--color-primary);
  background: var(--surface-selected);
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

.app-navigation__footer {
  display: grid;
  gap: var(--space-2);
  margin-top: auto;
  padding-top: var(--space-3);
  border-top: 1px solid var(--divider);
}

.nav-user {
  justify-content: flex-start;
  width: 100%;
  min-height: 44px;
  gap: var(--space-2);
}

.nav-user__name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nav-preferences {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding-inline: var(--space-1);
}

.nav-language {
  flex: 1;
  min-width: 0;
}

.nav-language :deep(.var-select) {
  min-width: 0;
}

.nav-login {
  justify-content: flex-start;
  width: 100%;
}

.account-menu {
  display: grid;
  gap: var(--space-1);
  width: min(16rem, calc(100vw - 2rem));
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
.account-menu__preference {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 40px;
  padding-inline: var(--space-2);
}
.account-menu__language {
  padding-inline: var(--space-2);
}

@media (min-width: 48rem) and (max-width: 79.999rem) {
  .app-navigation {
    padding-inline: var(--space-2);
  }

  .nav-group__label,
  .nav-item__label,
  .nav-user__name,
  .nav-preferences {
    display: none;
  }

  .nav-item {
    justify-content: center;
    padding-inline: 0;
  }

  .nav-user {
    justify-content: center;
    padding-inline: 0;
  }
}
</style>
