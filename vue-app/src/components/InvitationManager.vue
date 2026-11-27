<template>
  <SpacedVarCard v-if="enabled || error">
    <template #title>{{
      t("invites", { defaultValue: "Invitations" })
    }}</template>
    <form class="invite-form" @submit.prevent="create">
      <LocalizedSelect
        :label="t('max_uses', { defaultValue: 'Maximum uses' })"
        :model-value="maxUses"
        :options="maxUseOptions"
        @update:model-value="maxUses = String($event)"
      />
      <LocalizedSelect
        :label="t('expires_in_hours', { defaultValue: 'Expires' })"
        :model-value="expiresHours"
        :options="expiryOptions"
        @update:model-value="expiresHours = String($event)"
      />
      <var-button
        native-type="submit"
        type="primary"
        :disabled="busy || atLimit"
        >{{ t("create_invite", { defaultValue: "Create invite" }) }}</var-button
      >
    </form>
    <p v-if="limit" class="hint">
      {{
        t("max_invites_allowed", {
          defaultValue: "Maximum active invitations",
          count: limit,
        })
      }}: {{ limit }}
    </p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="notice" class="success" role="status">{{ notice }}</p>
    <p v-if="!invites.length && !loading" class="hint">
      {{ t("no_invites", { defaultValue: "No active invitations." }) }}
    </p>
    <ul class="invite-list">
      <li v-for="invite in invites" :key="invite.id">
        <div class="invite-link">
          <var-input :model-value="inviteUrl(invite.token)" readonly />
          <var-button type="default" @click="copy(invite.token)">{{
            t("copy_link", { defaultValue: "Copy link" })
          }}</var-button>
        </div>
        <span
          >{{ invite.uses_count }} / {{ invite.max_uses ?? "∞" }}
          {{ t("uses", { defaultValue: "uses" }) }}</span
        >
        <span
          >{{ t("expires", { defaultValue: "Expires" }) }}:
          {{
            invite.expires_at
              ? formatDateTime(invite.expires_at)
              : t("never", { defaultValue: "Never" })
          }}</span
        >
        <var-button
          type="default"
          :disabled="busy"
          @click="revoke(invite.token)"
          >{{ t("revoke", { defaultValue: "Revoke" }) }}</var-button
        >
      </li>
    </ul>
  </SpacedVarCard>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import type { LocalUserInvite } from "lemmy-js-client";
import LocalizedSelect from "./LocalizedSelect.vue";
import { useLocalization } from "../composables/useLocalization";
import { lemmyApi, requestError } from "../services/api";

const { t, formatDateTime } = useLocalization();
const invites = ref<LocalUserInvite[]>([]);
const maxUses = ref("unlimited");
const expiresHours = ref("never");
const limit = ref(0);
const enabled = ref(false);
const busy = ref(false);
const loading = ref(true);
const error = ref("");
const notice = ref("");
const atLimit = computed(
  () => limit.value > 0 && invites.value.length >= limit.value,
);
const maxUseOptions = [
  { label: t("unlimited", { defaultValue: "Unlimited" }), value: "unlimited" },
  ...[1, 5, 10, 25, 50, 100].map(value => ({
    label: String(value),
    value: String(value),
  })),
];
const expiryOptions = [
  { label: t("never", { defaultValue: "Never" }), value: "never" },
  { label: "30 minutes", value: "0.5" },
  { label: "1 hour", value: "1" },
  { label: "6 hours", value: "6" },
  { label: "1 day", value: "24" },
  { label: "7 days", value: "168" },
];
onMounted(() => {
  void load();
});

function inviteUrl(token: string) {
  return window.location.origin + "/signup?token=" + encodeURIComponent(token);
}
async function load() {
  loading.value = true;
  try {
    const site = await lemmyApi.getSite();
    if (site.state !== "success") throw requestError(site);
    enabled.value =
      site.data.site_view.local_site.registration_mode === "require_invitation";
    if (!enabled.value) return;
    const result = await lemmyApi.listRegistrationInvitations({ limit: 20 });
    if (result.state !== "success") throw requestError(result);
    limit.value = site.data.site_view.local_site.max_invites_per_user_allowed;
    invites.value = result.data.items;
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("couldnt_fetch_invites", {
            defaultValue: "Unable to load invitations.",
          });
  } finally {
    loading.value = false;
  }
}
async function create() {
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const hours = Number(expiresHours.value);
    const result = await lemmyApi.createRegistrationInvitation({
      max_uses:
        maxUses.value === "unlimited" ? undefined : Number(maxUses.value),
      expires_at: Number.isFinite(hours)
        ? new Date(Date.now() + hours * 3_600_000).toISOString()
        : undefined,
    });
    if (result.state !== "success") throw requestError(result);
    invites.value = [result.data.invite, ...invites.value];
    notice.value = t("invite_created", { defaultValue: "Invitation created." });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to create invitation." });
  } finally {
    busy.value = false;
  }
}
async function revoke(token: string) {
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.revokeRegistrationInvitation({ token });
    if (result.state !== "success") throw requestError(result);
    invites.value = invites.value.filter(invite => invite.token !== token);
    notice.value = t("invite_revoked", { defaultValue: "Invitation revoked." });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to revoke invitation." });
  } finally {
    busy.value = false;
  }
}
async function copy(token: string) {
  try {
    await navigator.clipboard.writeText(inviteUrl(token));
    notice.value = t("copied", { defaultValue: "Invitation link copied." });
  } catch {
    error.value = t("copy_failed", {
      defaultValue: "Unable to copy the invitation link.",
    });
  }
}
</script>

<style scoped>
.invite-form {
  display: flex;
  align-items: end;
  gap: 1rem;
  flex-wrap: wrap;
}
.invite-list {
  list-style: none;
  display: grid;
  gap: 0.75rem;
  padding: 0;
}
.invite-list li {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
  padding: 0.75rem 0;
  border-top: 1px solid var(--color-outline);
}
.invite-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 1 1 24rem;
  min-width: 0;
}
.hint {
  color: var(--color-on-surface-variant);
}
.error {
  color: var(--color-danger);
}
.success {
  color: var(--color-success);
}
</style>
