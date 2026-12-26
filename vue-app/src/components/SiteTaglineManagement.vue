<template>
  <SpacedVarCard class="settings-card">
    <template #title>{{
      t("taglines", { defaultValue: "Taglines" })
    }}</template>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="notice" role="status">{{ notice }}</p>
    <p v-if="listLoading && !hasLoaded" role="status">
      {{ t("loading", { defaultValue: "Loading taglines…" }) }}
    </p>
    <p v-else-if="!items.length" class="hint">
      {{ t("no_taglines", { defaultValue: "No taglines yet." }) }}
    </p>
    <form class="tagline-form" @submit.prevent="create">
      <MarkdownEditor
        v-model="newContent"
        :label="t('create_tagline', { defaultValue: 'New tagline' })"
        context-key="tagline:create"
      />
      <var-button type="primary" native-type="submit" :disabled="busy">
        {{ t("create", { defaultValue: "Create" }) }}
      </var-button>
    </form>
    <article v-for="item in items" :key="item.id" class="tagline-row">
      <MarkdownEditor
        v-model="editedContent[item.id]"
        :label="t('tagline', { defaultValue: 'Tagline' })"
        :context-key="`tagline:${item.id}`"
      />
      <div class="actions">
        <var-button
          type="primary"
          :disabled="
            busy ||
            !isValid(editedContent[item.id]) ||
            editedContent[item.id] === item.content
          "
          @click="edit(item.id)"
        >
          {{ t("save", { defaultValue: "Save" }) }}
        </var-button>
        <var-button type="danger" :disabled="busy" @click="remove(item.id)">
          {{ t("delete", { defaultValue: "Delete" }) }}
        </var-button>
      </div>
    </article>
    <CursorPagination
      :previous="prevPage"
      :next="nextPage"
      :loading="listLoading"
      :error="listError"
      @change="onPageChange"
      @retry="retry"
    />
  </SpacedVarCard>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from "vue";
import type { Tagline } from "lemmy-js-client";

import { useCursorList } from "../composables/useCursorList";
import CursorPagination from "./CursorPagination.vue";
import MarkdownEditor from "./MarkdownEditor.vue";
import SpacedVarCard from "./SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { lemmyApi, requestError } from "../services/api";

const { t } = useLocalization();
const editedContent = reactive<Record<number, string>>({});
const newContent = ref("");
const busy = ref(false);
const error = ref("");
const notice = ref("");

const {
  items,
  prevPage,
  nextPage,
  cursor,
  loading: listLoading,
  error: listError,
  hasLoaded,
  load,
  retry,
} = useCursorList<Tagline>({
  fetchPage: async pageCursor => {
    const result = await lemmyApi.listTaglines({
      page_cursor: pageCursor,
      limit: 20,
    });
    if (result.state !== "success") throw requestError(result);
    return result.data;
  },
  failureMessage: cause =>
    cause instanceof Error
      ? cause.message
      : t("load_failed", { defaultValue: "Unable to load taglines." }),
});

watch(
  items,
  value => {
    for (const item of value) {
      if (editedContent[item.id] === undefined)
        editedContent[item.id] = item.content;
    }
  },
  { immediate: true, flush: "sync" },
);

function onPageChange(nextCursor?: string, options?: { append?: boolean }) {
  void load(nextCursor, { append: options?.append === true });
}

function isValid(content?: string) {
  return Boolean(content?.trim());
}

async function mutate(action: () => Promise<unknown>, successMessage: string) {
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const result = (await action()) as { state?: string };
    if (result.state !== "success") throw requestError(result as never);
    notice.value = successMessage;
    await load(cursor.value);
    return true;
  } catch (cause) {
    error.value =
      cause instanceof Error ? cause.message : "Unable to save tagline.";
    return false;
  } finally {
    busy.value = false;
  }
}

async function create() {
  if (!isValid(newContent.value)) {
    error.value = t("tagline_required", {
      defaultValue: "Enter tagline content.",
    });
    return;
  }
  const saved = await mutate(
    () => lemmyApi.createTagline({ content: newContent.value }),
    t("tagline_created", { defaultValue: "Tagline created." }),
  );
  if (saved) newContent.value = "";
}

async function edit(id: number) {
  const content = editedContent[id] ?? "";
  if (!isValid(content)) {
    error.value = t("tagline_required", {
      defaultValue: "Enter tagline content.",
    });
    return;
  }
  await mutate(
    () => lemmyApi.editTagline({ id, content }),
    t("tagline_updated", { defaultValue: "Tagline updated." }),
  );
}

async function remove(id: number) {
  await mutate(
    () => lemmyApi.deleteTagline({ id }),
    t("tagline_deleted", { defaultValue: "Tagline deleted." }),
  );
}

onMounted(() => void load());
</script>

<style scoped>
.settings-card,
.tagline-form,
.tagline-row {
  display: grid;
  gap: 1rem;
}
.tagline-row {
  padding-block: 1rem;
  border-bottom: 1px solid var(--divider);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
</style>
