<template>
  <SpacedVarCard class="moderators-card">
    <template #title>{{ t("mods", { defaultValue: "Moderators" }) }}</template>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="notice" role="status">{{ notice }}</p>
    <div class="moderator-list">
      <article
        v-for="(mod, index) in moderators"
        :key="mod.moderator.id"
        class="moderator-row"
      >
        <div>
          <RouterLink :to="objectPath('person', mod.moderator)">
            {{ mod.moderator.display_name || mod.moderator.name }}
          </RouterLink>
          <time :datetime="mod.moderator.published_at">{{
            formatDateTime(mod.moderator.published_at)
          }}</time>
        </div>
        <div class="actions">
          <var-button
            v-if="canRemove(index)"
            type="danger"
            :aria-label="
              t('remove_as_mod', { defaultValue: 'Remove moderator' })
            "
            :disabled="busy"
            @click="remove(mod.moderator.id, mod.moderator.name)"
          >
            {{ t("remove_as_mod", { defaultValue: "Remove moderator" }) }}
          </var-button>
          <var-button
            v-if="isTop && mod.moderator.id !== personId"
            type="primary"
            :aria-label="
              t('transfer_community', { defaultValue: 'Transfer ownership' })
            "
            :disabled="busy"
            @click="transfer(mod.moderator.id, mod.moderator.name)"
          >
            {{
              t("transfer_community", { defaultValue: "Transfer ownership" })
            }}
          </var-button>
        </div>
      </article>
    </div>
    <form class="search" @submit.prevent="searchPeople">
      <var-input
        v-model="term"
        :aria-label="t('search_users', { defaultValue: 'Search users' })"
      />
      <var-button native-type="submit" :disabled="busy || !term.trim()">{{
        t("search", { defaultValue: "Search" })
      }}</var-button>
    </form>
    <ul v-if="matches.length" class="matches">
      <li v-for="match in matches" :key="match.person.id">
        <span>{{ match.person.display_name || match.person.name }}</span>
        <var-button
          :disabled="busy || hasModerator(match.person.id)"
          @click="appoint(match.person.id)"
          >{{
            t("appoint_mod", { defaultValue: "Appoint moderator" })
          }}</var-button
        >
      </li>
    </ul>
    <var-button v-if="canLeave" type="danger" :disabled="busy" @click="leave">
      {{ t("leave_mod_team", { defaultValue: "Leave moderator team" }) }}
    </var-button>
  </SpacedVarCard>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { computed, ref, watch } from "vue";
import type {
  CommunityModeratorView,
  GetCommunityResponse,
  PersonView,
} from "lemmy-js-client";
import { RouterLink, useRouter } from "vue-router";
import SpacedVarCard from "./SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { reloadCurrentRoute } from "../router";
import { currentUser } from "../services/session";
import { lemmyApi, requestError } from "../services/api";
import { confirmWithVarlet } from "../services/confirmation";

const props = defineProps<{ community: GetCommunityResponse }>();
const { formatDateTime, t } = useLocalization();
const router = useRouter();
const moderators = ref<CommunityModeratorView[]>([]);
const matches = ref<PersonView[]>([]);
const term = ref("");
const busy = ref(false);
const error = ref("");
const notice = ref("");
const personId = computed(() => currentUser.value?.local_user_view.person.id);
const isTop = computed(
  () => moderators.value[0]?.moderator.id === personId.value,
);
const canLeave = computed(
  () =>
    moderators.value.some(mod => mod.moderator.id === personId.value) &&
    !isTop.value,
);
watch(
  () => props.community.moderators,
  value => {
    moderators.value = [...value];
  },
  { immediate: true },
);

function hasModerator(id: number) {
  return moderators.value.some(mod => mod.moderator.id === id);
}
function canRemove(index: number) {
  if (currentUser.value?.local_user_view.local_user.admin) return true;
  const myIndex = moderators.value.findIndex(
    mod => mod.moderator.id === personId.value,
  );
  return myIndex >= 0 && myIndex < index;
}
async function searchPeople() {
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.search({
      search_term: term.value.trim(),
      type_: "users",
      listing_type: "all",
      limit: 20,
    });
    if (result.state !== "success") throw requestError(result);
    matches.value = result.data.persons;
  } catch (cause) {
    error.value =
      cause instanceof Error ? cause.message : "Unable to search users.";
  } finally {
    busy.value = false;
  }
}
async function run(
  action: () => Promise<unknown>,
  message: string,
  leave = false,
) {
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const result = (await action()) as {
      state?: string;
      data?: { moderators?: CommunityModeratorView[] };
    };
    if (result.state !== "success") throw requestError(result as never);
    if (result.data?.moderators) moderators.value = [...result.data.moderators];
    notice.value = message;
    if (leave)
      await router.replace(
        objectPath("community", props.community.community_view.community),
      );
    else void reloadCurrentRoute(router);
  } catch (cause) {
    error.value =
      cause instanceof Error ? cause.message : "Unable to update moderators.";
  } finally {
    busy.value = false;
  }
}
async function appoint(id: number) {
  await run(
    () =>
      lemmyApi.addModToCommunity({
        community_id: props.community.community_view.community.id,
        person_id: id,
        added: true,
      }),
    t("appointed_mod", { defaultValue: "Moderator appointed." }),
  );
  if (!error.value) matches.value = [];
}
async function remove(id: number, name: string) {
  if (
    !(await confirmWithVarlet(
      t("remove_as_mod_are_you_sure", {
        defaultValue: `Remove ${name} as moderator?`,
        user: name,
      }),
      t("confirm", { defaultValue: "Confirm" }),
      t("cancel", { defaultValue: "Cancel" }),
    ))
  )
    return;
  await run(
    () =>
      lemmyApi.addModToCommunity({
        community_id: props.community.community_view.community.id,
        person_id: id,
        added: false,
      }),
    t("removed_mod", { defaultValue: "Moderator removed." }),
  );
}
async function transfer(id: number, name: string) {
  if (
    !(await confirmWithVarlet(
      t("transfer_community_are_you_sure", {
        defaultValue: `Transfer community ownership to ${name}?`,
        user: name,
        community: props.community.community_view.community.name,
      }),
      t("confirm", { defaultValue: "Confirm" }),
      t("cancel", { defaultValue: "Cancel" }),
    ))
  )
    return;
  await run(
    () =>
      lemmyApi.transferCommunity({
        community_id: props.community.community_view.community.id,
        person_id: id,
      }),
    t("transfer_community", {
      defaultValue: "Community ownership transferred.",
    }),
  );
}
async function leave() {
  if (!personId.value) return;
  if (
    !(await confirmWithVarlet(
      t("leave_mod_team_confirmation", {
        defaultValue: "Leave this community's moderator team?",
      }),
      t("confirm", { defaultValue: "Confirm" }),
      t("cancel", { defaultValue: "Cancel" }),
    ))
  )
    return;
  await run(
    () =>
      lemmyApi.addModToCommunity({
        community_id: props.community.community_view.community.id,
        person_id: personId.value!,
        added: false,
      }),
    t("left_mod_team", { defaultValue: "You left the moderator team." }),
    true,
  );
}
</script>

<style scoped>
.moderators-card,
.moderator-list {
  display: grid;
  gap: 1rem;
}
.moderator-row,
.actions,
.search,
.matches li {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.moderator-row {
  justify-content: space-between;
  padding-block: 0.75rem;
  border-bottom: 1px solid var(--color-outline, #8884);
}
.moderator-row > div:first-child {
  display: grid;
  gap: 0.25rem;
}
.moderator-row time {
  color: var(--color-on-surface-variant);
  font-size: 0.875rem;
}
.search var-input {
  flex: 1;
  min-width: 12rem;
}
.matches {
  display: grid;
  gap: 0.5rem;
  padding: 0;
  list-style: none;
}
.matches li {
  justify-content: space-between;
}
</style>
