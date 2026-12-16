<template>
  <section class="blocks-grid" aria-label="Personal blocks">
    <SpacedVarCard>
      <template #title>{{
        t("blocked_users", { defaultValue: "Blocked users" })
      }}</template>
      <div class="search-row">
        <var-input
          v-model="personTerm"
          :hint="false"
          :placeholder="t('search_users', { defaultValue: 'Search users' })"
        />
        <var-button
          type="default"
          :disabled="busy || !personTerm.trim()"
          @click="searchPeople"
          >{{ t("search") }}</var-button
        >
      </div>
      <LocalizedSelect
        :label="t('user', { defaultValue: 'User' })"
        :model-value="personSelection"
        :options="personOptions"
        @update:model-value="personSelection = String($event)"
      />
      <var-button
        type="default"
        :disabled="busy || !personSelection"
        @click="togglePerson(Number(personSelection), true)"
        >{{ t("block", { defaultValue: "Block" }) }}</var-button
      >
      <ul v-if="people.length">
        <li v-for="person in people" :key="person.id">
          <RouterLink :to="objectPath('person', person)">{{
            person.display_name || person.name
          }}</RouterLink
          ><var-button
            type="default"
            :disabled="busy"
            @click="togglePerson(person.id, false)"
            >{{ t("unblock", { defaultValue: "Unblock" }) }}</var-button
          >
        </li>
      </ul>
      <p v-else class="empty">
        {{ t("no_blocked_users", { defaultValue: "No blocked users." }) }}
      </p>
    </SpacedVarCard>
    <SpacedVarCard>
      <template #title>{{
        t("blocked_communities", { defaultValue: "Blocked communities" })
      }}</template>
      <div class="search-row">
        <var-input
          v-model="communityTerm"
          :hint="false"
          :placeholder="
            t('search_communities', { defaultValue: 'Search communities' })
          "
        />
        <var-button
          type="default"
          :disabled="busy || !communityTerm.trim()"
          @click="searchCommunities"
          >{{ t("search") }}</var-button
        >
      </div>
      <LocalizedSelect
        :label="t('community', { defaultValue: 'Community' })"
        :model-value="communitySelection"
        :options="communityOptions"
        @update:model-value="communitySelection = String($event)"
      />
      <var-button
        type="default"
        :disabled="busy || !communitySelection"
        @click="toggleCommunity(Number(communitySelection), true)"
        >{{ t("block", { defaultValue: "Block" }) }}</var-button
      >
      <ul v-if="communities.length">
        <li v-for="community in communities" :key="community.id">
          <RouterLink :to="objectPath('community', community)">{{
            community.title
          }}</RouterLink
          ><var-button
            type="default"
            :disabled="busy"
            @click="toggleCommunity(community.id, false)"
            >{{ t("unblock", { defaultValue: "Unblock" }) }}</var-button
          >
        </li>
      </ul>
      <p v-else class="empty">
        {{
          t("no_blocked_communities", {
            defaultValue: "No blocked communities.",
          })
        }}
      </p>
    </SpacedVarCard>
    <SpacedVarCard>
      <template #title>{{
        t("blocked_instances", { defaultValue: "Blocked instance communities" })
      }}</template>
      <div class="search-row">
        <var-input
          v-model="instanceTerm"
          :hint="false"
          :placeholder="
            t('instance_domain', { defaultValue: 'Instance domain' })
          "
        />
        <var-button
          type="default"
          :disabled="busy || !instanceTerm.trim()"
          @click="searchInstances"
          >{{ t("search") }}</var-button
        >
      </div>
      <LocalizedSelect
        :label="t('instance', { defaultValue: 'Instance' })"
        :model-value="instanceCommunitySelection"
        :options="instanceOptions"
        @update:model-value="instanceCommunitySelection = String($event)"
      />
      <var-button
        type="default"
        :disabled="busy || !instanceCommunitySelection"
        @click="
          toggleInstance(
            Number(instanceCommunitySelection),
            'communities',
            true,
          )
        "
        >{{ t("block", { defaultValue: "Block" }) }}</var-button
      >
      <ul v-if="communityInstances.length">
        <li v-for="instance in communityInstances" :key="instance.id">
          {{ instance.domain
          }}<var-button
            type="default"
            :disabled="busy"
            @click="toggleInstance(instance.id, 'communities', false)"
            >{{ t("unblock", { defaultValue: "Unblock" }) }}</var-button
          >
        </li>
      </ul>
      <p v-else class="empty">
        {{
          t("no_blocked_instances", { defaultValue: "No blocked instances." })
        }}
      </p>
    </SpacedVarCard>
    <SpacedVarCard>
      <template #title>{{
        t("blocked_instances_users", { defaultValue: "Blocked instance users" })
      }}</template>
      <div class="search-row">
        <var-input
          v-model="instanceTerm"
          :hint="false"
          :placeholder="
            t('instance_domain', { defaultValue: 'Instance domain' })
          "
        />
        <var-button
          type="default"
          :disabled="busy || !instanceTerm.trim()"
          @click="searchInstances"
          >{{ t("search") }}</var-button
        >
      </div>
      <LocalizedSelect
        :label="t('instance', { defaultValue: 'Instance' })"
        :model-value="instancePersonSelection"
        :options="instanceOptions"
        @update:model-value="instancePersonSelection = String($event)"
      />
      <var-button
        type="default"
        :disabled="busy || !instancePersonSelection"
        @click="
          toggleInstance(Number(instancePersonSelection), 'persons', true)
        "
        >{{ t("block", { defaultValue: "Block" }) }}</var-button
      >
      <ul v-if="personInstances.length">
        <li v-for="instance in personInstances" :key="instance.id">
          {{ instance.domain
          }}<var-button
            type="default"
            :disabled="busy"
            @click="toggleInstance(instance.id, 'persons', false)"
            >{{ t("unblock", { defaultValue: "Unblock" }) }}</var-button
          >
        </li>
      </ul>
      <p v-else class="empty">
        {{
          t("no_blocked_instances", { defaultValue: "No blocked instances." })
        }}
      </p>
    </SpacedVarCard>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type {
  Community,
  CommunityView,
  FederatedInstanceView,
  MyUserInfo,
  Person,
  PersonView,
} from "lemmy-js-client";
import { RouterLink } from "vue-router";
import LocalizedSelect from "./LocalizedSelect.vue";
import { useLocalization } from "../composables/useLocalization";
import { lemmyApi, requestError } from "../services/api";
import { refreshCurrentUser } from "../services/session";
import { objectPath } from "../services/objectPath";

const props = defineProps<{ user: MyUserInfo }>();
const { t } = useLocalization();
const busy = ref(false);
const error = ref("");
const people = ref<Person[]>([]);
const communities = ref<Community[]>([]);
const communityInstances = ref(props.user.instance_communities_blocks);
const personInstances = ref(props.user.instance_persons_blocks);
const personMatches = ref<PersonView[]>([]);
const communityMatches = ref<CommunityView[]>([]);
const instanceMatches = ref<FederatedInstanceView[]>([]);
const personTerm = ref("");
const communityTerm = ref("");
const instanceTerm = ref("");
const personSelection = ref("");
const communitySelection = ref("");
const instanceCommunitySelection = ref("");
const instancePersonSelection = ref("");
const personOptions = computed(() =>
  personMatches.value.map(item => ({
    label: item.person.display_name || item.person.name,
    value: String(item.person.id),
  })),
);
const communityOptions = computed(() =>
  communityMatches.value.map(item => ({
    label: item.community.title + " · " + item.community.name,
    value: String(item.community.id),
  })),
);
const instanceOptions = computed(() =>
  instanceMatches.value.map(item => ({
    label: item.instance.domain,
    value: String(item.instance.id),
  })),
);
watch(
  () => props.user,
  user => {
    people.value = user.person_blocks;
    communities.value = user.community_blocks;
    communityInstances.value = user.instance_communities_blocks;
    personInstances.value = user.instance_persons_blocks;
  },
  { immediate: true },
);

async function searchPeople() {
  await run(async () => {
    const result = await lemmyApi.search({
      search_term: personTerm.value.trim(),
      type_: "users",
      listing_type: "all",
      limit: 20,
    });
    if (result.state !== "success") throw requestError(result);
    personMatches.value = result.data.persons;
  });
}
async function searchCommunities() {
  await run(async () => {
    const result = await lemmyApi.search({
      search_term: communityTerm.value.trim(),
      type_: "communities",
      listing_type: "all",
      limit: 20,
    });
    if (result.state !== "success") throw requestError(result);
    communityMatches.value = result.data.communities;
  });
}
async function searchInstances() {
  await run(async () => {
    const result = await lemmyApi.getFederatedInstances({
      kind: "linked",
      domain_filter: instanceTerm.value.trim(),
      limit: 20,
    });
    if (result.state !== "success") throw requestError(result);
    instanceMatches.value = result.data.items;
  });
}
async function togglePerson(id: number, block: boolean) {
  await run(async () => {
    const result = await lemmyApi.blockPerson({ person_id: id, block });
    if (result.state !== "success") throw requestError(result);
    people.value = block
      ? [...people.value, result.data.person_view.person]
      : people.value.filter(item => item.id !== id);
    personSelection.value = "";
    void refreshCurrentUser().catch(() => undefined);
  });
}
async function toggleCommunity(id: number, block: boolean) {
  await run(async () => {
    const result = await lemmyApi.blockCommunity({ community_id: id, block });
    if (result.state !== "success") throw requestError(result);
    communities.value = block
      ? [...communities.value, result.data.community_view.community]
      : communities.value.filter(item => item.id !== id);
    communitySelection.value = "";
    void refreshCurrentUser().catch(() => undefined);
  });
}
async function toggleInstance(
  id: number,
  target: "communities" | "persons",
  block: boolean,
) {
  await run(async () => {
    const result =
      target === "communities"
        ? await lemmyApi.userBlockInstanceCommunities({
            instance_id: id,
            block,
          })
        : await lemmyApi.userBlockInstancePersons({ instance_id: id, block });
    if (result.state !== "success") throw requestError(result);
    const instance =
      instanceMatches.value.find(item => item.instance.id === id)?.instance ??
      communityInstances.value.find(item => item.id === id) ??
      personInstances.value.find(item => item.id === id);
    if (!instance) return;
    if (target === "communities")
      communityInstances.value = block
        ? [...communityInstances.value, instance]
        : communityInstances.value.filter(item => item.id !== id);
    else
      personInstances.value = block
        ? [...personInstances.value, instance]
        : personInstances.value.filter(item => item.id !== id);
    if (target === "communities") instanceCommunitySelection.value = "";
    else instancePersonSelection.value = "";
    void refreshCurrentUser().catch(() => undefined);
  });
}
async function run(action: () => Promise<void>) {
  busy.value = true;
  error.value = "";
  try {
    await action();
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "The block could not be updated.",
          });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.blocks-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: 1rem;
}
.search-row {
  display: flex;
  align-items: end;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}
.search-row :deep(.var-input) {
  flex: 1;
  min-width: 0;
}
.blocks-grid ul {
  display: grid;
  gap: 0.5rem;
  padding: 0;
  list-style: none;
}
.blocks-grid li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.error {
  color: var(--color-danger);
  grid-column: 1 / -1;
}
.empty {
  color: var(--color-on-surface-variant);
}
</style>
