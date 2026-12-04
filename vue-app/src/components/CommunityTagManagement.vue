<template>
  <SpacedVarCard class="tag-card">
    <template #title>{{
      t("tags", { defaultValue: "Community tags" })
    }}</template>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="notice" role="status">{{ notice }}</p>
    <form class="tag-form" @submit.prevent="create">
      <label
        >{{ t("name", { defaultValue: "Name" }) }}
        <var-input
          v-model="newTag.name"
          :aria-label="t('name', { defaultValue: 'Name' })"
        />
      </label>
      <label
        >{{ t("display_name", { defaultValue: "Display name" }) }}
        <var-input
          v-model="newTag.display_name"
          :aria-label="t('display_name', { defaultValue: 'Display name' })"
        />
      </label>
      <label
        >{{ t("summary", { defaultValue: "Summary" }) }}
        <var-input
          v-model="newTag.summary"
          :aria-label="t('summary', { defaultValue: 'Summary' })"
        />
      </label>
      <label
        >{{ t("color", { defaultValue: "Color" }) }}
        <var-select
          v-model="newTag.color"
          :aria-label="t('color', { defaultValue: 'Color' })"
        >
          <template #selected>{{ newTag.color }}</template>
          <var-option
            v-for="color in colors"
            :key="color"
            :value="color"
            :label="color"
            >{{ color }}</var-option
          >
        </var-select>
      </label>
      <var-button
        native-type="submit"
        type="primary"
        :disabled="busy || !validName(newTag.name)"
        >{{ t("create", { defaultValue: "Create" }) }}</var-button
      >
    </form>
    <article v-for="tag in tags" :key="tag.id" class="tag-row">
      <strong>{{ tag.name }}</strong>
      <label
        >{{ t("display_name", { defaultValue: "Display name" }) }}
        <var-input
          v-model="edited[tag.id].display_name"
          :aria-label="`${t('display_name', { defaultValue: 'Display name' })} ${tag.name}`"
        />
      </label>
      <label
        >{{ t("summary", { defaultValue: "Summary" }) }}
        <var-input
          v-model="edited[tag.id].summary"
          :aria-label="`${t('summary', { defaultValue: 'Summary' })} ${tag.name}`"
        />
      </label>
      <label
        >{{ t("color", { defaultValue: "Color" }) }}
        <var-select
          v-model="edited[tag.id].color"
          :aria-label="`${t('color', { defaultValue: 'Color' })} ${tag.name}`"
        >
          <template #selected>{{ edited[tag.id].color }}</template>
          <var-option
            v-for="color in colors"
            :key="color"
            :value="color"
            :label="color"
            >{{ color }}</var-option
          >
        </var-select>
      </label>
      <div class="actions">
        <var-button
          type="primary"
          :disabled="busy || !isEdited(tag.id)"
          @click="save(tag.id)"
          >{{ t("save", { defaultValue: "Save" }) }}</var-button
        >
        <var-button
          :type="tag.deleted ? 'primary' : 'danger'"
          :disabled="busy"
          @click="toggle(tag.id, !tag.deleted)"
          >{{
            t(tag.deleted ? "restore" : "delete", {
              defaultValue: tag.deleted ? "Restore" : "Delete",
            })
          }}</var-button
        >
      </div>
    </article>
  </SpacedVarCard>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from "vue";
import type {
  CommunityTag,
  GetCommunityResponse,
  TagColor,
} from "lemmy-js-client";
import SpacedVarCard from "./SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { lemmyApi, requestError } from "../services/api";

const props = defineProps<{ community: GetCommunityResponse }>();
const { t } = useLocalization();
const colors: TagColor[] = [
  "color01",
  "color02",
  "color03",
  "color04",
  "color05",
  "color06",
  "color07",
  "color08",
  "color09",
  "color10",
];
const tags = ref<CommunityTag[]>([]);
const edited = reactive<
  Record<number, { display_name: string; summary: string; color: TagColor }>
>({});
const newTag = reactive<{
  name: string;
  display_name: string;
  summary: string;
  color: TagColor;
}>({ name: "", display_name: "", summary: "", color: "color01" });
const busy = ref(false);
const error = ref("");
const notice = ref("");
watch(
  () => props.community.community_view.tags,
  value => {
    tags.value = [...value];
    for (const tag of value)
      edited[tag.id] = {
        display_name: tag.display_name ?? "",
        summary: tag.summary ?? "",
        color: tag.color,
      };
  },
  { immediate: true },
);
function validName(name: string) {
  return /^[\p{L}\d_]{3,}$/u.test(name);
}
function isEdited(id: number) {
  const tag = tags.value.find(item => item.id === id);
  const form = edited[id];
  return Boolean(
    tag &&
    form &&
    (form.display_name !== (tag.display_name ?? "") ||
      form.summary !== (tag.summary ?? "") ||
      form.color !== tag.color),
  );
}
async function refresh() {
  const result = await lemmyApi.getCommunity({
    name: props.community.community_view.community.name,
  });
  if (result.state !== "success") throw requestError(result);
  tags.value = [...result.data.community_view.tags];
  for (const tag of tags.value)
    edited[tag.id] = {
      display_name: tag.display_name ?? "",
      summary: tag.summary ?? "",
      color: tag.color,
    };
}
async function run(action: () => Promise<unknown>, message: string) {
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const result = (await action()) as { state?: string };
    if (result.state !== "success") throw requestError(result as never);
    await refresh();
    notice.value = message;
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : "Unable to update community tags.";
  } finally {
    busy.value = false;
  }
}
async function create() {
  if (!validName(newTag.name)) {
    error.value = t("community_reqs", {
      defaultValue:
        "Enter a valid tag name with at least three letters, numbers, or underscores.",
    });
    return;
  }
  await run(
    () =>
      lemmyApi.createCommunityTag({
        community_id: props.community.community_view.community.id,
        name: newTag.name.trim(),
        display_name: newTag.display_name.trim() || undefined,
        summary: newTag.summary.trim() || undefined,
        color: newTag.color,
      }),
    t("community_tag_created", { defaultValue: "Tag created." }),
  );
  if (!error.value)
    Object.assign(newTag, {
      name: "",
      display_name: "",
      summary: "",
      color: "color01",
    });
}
async function save(id: number) {
  const value = edited[id];
  await run(
    () =>
      lemmyApi.editCommunityTag({
        tag_id: id,
        display_name: value.display_name.trim() || undefined,
        summary: value.summary.trim() || undefined,
        color: value.color,
      }),
    t("community_tag_edited", { defaultValue: "Tag updated." }),
  );
}
async function toggle(id: number, remove: boolean) {
  await run(
    () => lemmyApi.deleteCommunityTag({ tag_id: id, delete: remove }),
    t(remove ? "community_tag_deleted" : "community_tag_restored", {
      defaultValue: remove ? "Tag deleted." : "Tag restored.",
    }),
  );
}
</script>

<style scoped>
.tag-card,
.tag-form,
.tag-row {
  display: grid;
  gap: 1rem;
}
.tag-form {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  align-items: end;
}
.tag-form label,
.tag-row label {
  display: grid;
  gap: 0.4rem;
}
.tag-row {
  padding-block: 1rem;
  border-bottom: 1px solid var(--color-outline, #8884);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
</style>
