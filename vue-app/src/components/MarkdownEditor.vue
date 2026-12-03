<template>
  <fieldset class="markdown-editor">
    <legend>{{ label }}</legend>
    <var-tabs v-model:active="mode" :aria-label="label">
      <var-tab name="write">
        {{ t("write", { defaultValue: "Write" }) }}
      </var-tab>
      <var-tab name="preview">
        {{ t("preview", { defaultValue: "Preview" }) }}
      </var-tab>
    </var-tabs>
    <div v-if="mode === 'write'" ref="editorRoot" class="editor-input">
      <div class="editor-tools">
        <details v-if="emojiEnabled" class="emoji-picker">
          <summary>{{ t("emoji", { defaultValue: "Emoji" }) }}</summary>
          <div class="emoji-options">
            <button
              v-for="emoji in standardEmojis"
              :key="emoji"
              type="button"
              @click="insertAtCursor(emoji)"
            >
              {{ emoji }}
            </button>
            <button
              v-for="emoji in customEmojis"
              :key="emoji.custom_emoji.id"
              type="button"
              :title="emoji.custom_emoji.shortcode"
              @click="insertCustomEmoji(emoji)"
            >
              <img
                :src="emoji.custom_emoji.image_url"
                :alt="emoji.custom_emoji.alt_text"
              />
            </button>
          </div>
        </details>
        <label v-if="uploadsEnabled" class="upload-control">
          {{ t("upload_image", { defaultValue: "Upload image or video" }) }}
          <input
            type="file"
            accept="image/*,video/*"
            :disabled="uploadDisabled || uploading"
            @change="uploadSelected"
          />
        </label>
      </div>
      <var-input
        :model-value="model"
        textarea
        :autosize="{ minRows: rows, maxRows: 24 }"
        :aria-label="label"
        :disabled="disabled"
        :maxlength="maxLength"
        @update:model-value="setValue"
        @paste="pasteMedia"
      />
      <p v-if="uploading" role="status">
        {{ t("uploading", { defaultValue: "Uploading…" }) }}
      </p>
      <p v-if="uploadError" class="upload-error" role="alert">
        {{ uploadError }}
      </p>
    </div>
    <div
      v-else
      class="markdown-preview"
      role="tabpanel"
      :aria-label="t('preview', { defaultValue: 'Preview' })"
    >
      <MarkdownContent v-if="model.trim()" class="markdown" :source="model" />
      <p v-else class="empty-preview">
        {{
          t("nothing_to_preview", { defaultValue: "Nothing to preview yet." })
        }}
      </p>
    </div>
  </fieldset>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from "vue";
import type { CustomEmojiView } from "lemmy-js-client";
import MarkdownContent from "./MarkdownContent.vue";
import { useLocalization } from "../composables/useLocalization";
import { lemmyApi } from "../services/api";
import { uploadImage } from "../services/media";

const props = withDefaults(
  defineProps<{
    label: string;
    rows?: number;
    contextKey?: string;
    emojiEnabled?: boolean;
    uploadsEnabled?: boolean;
    uploadDisabled?: boolean;
    disabled?: boolean;
    maxLength?: number;
  }>(),
  {
    rows: 4,
    contextKey: undefined,
    emojiEnabled: false,
    uploadsEnabled: false,
    uploadDisabled: false,
    disabled: false,
  },
);
const model = defineModel<string>({ default: "" });
const { t } = useLocalization();
const mode = ref<"write" | "preview">("write");
const editorRoot = ref<HTMLElement>();
const customEmojis = ref<CustomEmojiView[]>([]);
const uploading = ref(false);
const uploadError = ref("");
const standardEmojis = ["😀", "🙂", "😂", "🎉", "❤️", "👍", "👎", "🚀"];
const draftKey = props.contextKey
  ? `lemmyms:markdown-draft:${props.contextKey}`
  : undefined;
let mounted = false;
function setValue(value: string | number | Array<string | number>) {
  model.value = String(value);
}
function insertAtCursor(value: string, range?: { start: number; end: number }) {
  const textarea = editorRoot.value?.querySelector("textarea");
  const start = range?.start ?? textarea?.selectionStart ?? model.value.length;
  const end = range?.end ?? textarea?.selectionEnd ?? start;
  model.value = `${model.value.slice(0, start)}${value}${model.value.slice(end)}`;
  requestAnimationFrame(() => {
    textarea?.focus();
    textarea?.setSelectionRange(start + value.length, start + value.length);
  });
}
function insertCustomEmoji(emoji: CustomEmojiView) {
  insertAtCursor(
    `![${emoji.custom_emoji.alt_text}](${emoji.custom_emoji.image_url} "emoji ${emoji.custom_emoji.shortcode}")`,
  );
}
async function upload(file: File) {
  if (!props.uploadsEnabled || props.uploadDisabled || uploading.value) return;
  const textarea = editorRoot.value?.querySelector("textarea");
  const range = {
    start: textarea?.selectionStart ?? model.value.length,
    end:
      textarea?.selectionEnd ?? textarea?.selectionStart ?? model.value.length,
  };
  uploading.value = true;
  uploadError.value = "";
  try {
    const url = await uploadImage(file);
    insertAtCursor(`![${file.name.replace(/[\[\]]/g, "")}](${url})`, range);
  } catch (cause) {
    uploadError.value =
      cause instanceof Error ? cause.message : "Upload failed.";
  } finally {
    uploading.value = false;
  }
}
function uploadSelected(event: Event) {
  const input = event.currentTarget as HTMLInputElement;
  const file = input.files?.[0];
  if (file) void upload(file);
  input.value = "";
}
function pasteMedia(event: ClipboardEvent) {
  if (!props.uploadsEnabled || props.uploadDisabled) return;
  const file = Array.from(event.clipboardData?.files ?? []).find(
    item => item.type.startsWith("image/") || item.type.startsWith("video/"),
  );
  if (file) {
    event.preventDefault();
    void upload(file);
  }
}
function clearDraft() {
  try {
    if (draftKey) localStorage.removeItem(draftKey);
  } catch {
    // Storage can be disabled by browser privacy settings.
  }
}
defineExpose({ clearDraft });
onMounted(() => {
  mounted = true;
  try {
    if (draftKey && !model.value)
      model.value = localStorage.getItem(draftKey) ?? "";
  } catch {
    // Keep the editor usable when storage is unavailable.
  }
  if (props.emojiEnabled) {
    void lemmyApi
      .listCustomEmojis({})
      .then(result => {
        if (result.state === "success")
          customEmojis.value = result.data.custom_emojis;
      })
      .catch(() => undefined);
  }
});
watch(
  model,
  value => {
    if (!mounted || !draftKey) return;
    try {
      if (value) localStorage.setItem(draftKey, value);
      else localStorage.removeItem(draftKey);
    } catch {
      // Draft persistence is best effort; composing remains available.
    }
  },
  { flush: "sync" },
);
onBeforeUnmount(() => {
  mounted = false;
});
</script>

<style scoped>
.markdown-editor {
  min-width: 0;
  display: grid;
  gap: 0.5rem;
  border: 0;
  padding: 0;
  margin: 0;
}
.markdown-editor legend {
  font-weight: 600;
}
.markdown-preview {
  min-height: 7rem;
  padding: 0.75rem;
  overflow-wrap: anywhere;
  border-radius: 0.5rem;
  background: var(--color-surface-container-low);
}
.editor-tools,
.emoji-options {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.emoji-picker summary,
.upload-control {
  cursor: pointer;
  color: var(--color-on-surface-variant);
}
.emoji-options {
  padding: 0.5rem;
  background: var(--color-surface-container);
}
.emoji-options button {
  border: 0;
  background: transparent;
  font-size: 1.25rem;
}
.emoji-options img {
  width: 1.25rem;
  height: 1.25rem;
  object-fit: contain;
}
.upload-control input {
  max-width: 13rem;
  margin-inline-start: 0.4rem;
}
.upload-error {
  color: var(--color-danger);
}
.empty-preview {
  color: var(--color-on-surface-variant);
}
</style>
