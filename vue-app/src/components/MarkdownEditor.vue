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
        <var-button
          v-for="tool in formatTools"
          :key="tool"
          native-type="button"
          size="small"
          :disabled="disabled"
          :aria-label="t(tool)"
          :title="t(tool)"
          @mousedown.prevent
          @click="format(tool)"
          ><svg class="format-icon" aria-hidden="true">
            <use
              :href="`/assets/symbols.svg#icon-${tool === 'quote' ? 'format_quote' : tool === 'spoiler' ? 'alert-triangle' : tool}`"
            /></svg
        ></var-button>
        <var-button
          v-if="emojiEnabled"
          ref="emojiTrigger"
          native-type="button"
          size="small"
          :disabled="disabled"
          :title="t('emoji', { defaultValue: 'Emoji' })"
          :aria-label="t('emoji', { defaultValue: 'Emoji' })"
          @mousedown.prevent
          @click="openEmojiPicker"
          ><svg class="format-icon" aria-hidden="true">
            <use :href="'/assets/symbols.svg#icon-smile'" /></svg
        ></var-button>
        <var-uploader
          v-if="uploadsEnabled"
          ref="uploader"
          style="display: none"
          :model-value="[]"
          accept="image/*,video/*"
          multiple
          hide-list
          :disabled="disabled || uploadDisabled || uploading"
          :on-before-filter="filterUploads"
          :aria-label="t('upload_image')"
        />
        <var-button
          v-if="uploadsEnabled"
          native-type="button"
          size="small"
          :disabled="disabled || uploadDisabled || uploading"
          :title="t('upload_image', { defaultValue: 'Upload image or video' })"
          :aria-label="
            t('upload_image', { defaultValue: 'Upload image or video' })
          "
          @mousedown.prevent
          @click="uploader?.chooseFile()"
          ><var-icon name="image" aria-hidden="true"
        /></var-button>
        <var-link
          href="https://join-lemmy.org/docs/en/users/02-media.html"
          target="_blank"
          rel="noopener noreferrer"
          :title="t('formatting_help')"
          :aria-label="t('formatting_help')"
          ><var-icon name="help-circle-outline" aria-hidden="true"
        /></var-link>
      </div>
      <var-popup
        v-if="emojiEnabled"
        v-model:show="emojiPickerOpen"
        position="center"
        @closed="restoreEmojiFocus"
      >
        <div
          class="emoji-panel"
          role="dialog"
          aria-modal="true"
          :aria-label="t('emoji')"
        >
          <div class="emoji-options">
            <var-button
              v-for="emoji in standardEmojis"
              :key="emoji"
              native-type="button"
              text
              @click="selectEmoji(emoji)"
              >{{ emoji }}</var-button
            >
            <var-button
              v-for="emoji in customEmojis"
              :key="emoji.custom_emoji.id"
              native-type="button"
              text
              :title="emoji.custom_emoji.shortcode"
              @click="selectCustomEmoji(emoji)"
            >
              <img
                :src="emoji.custom_emoji.image_url"
                :alt="emoji.custom_emoji.alt_text"
              />
            </var-button>
          </div>
          <div ref="emojiPickerRoot"></div>
          <p v-if="emojiPickerError" role="alert">{{ emojiPickerError }}</p>
          <var-button native-type="button" @click="emojiPickerOpen = false">{{
            t("close")
          }}</var-button>
        </div>
      </var-popup>
      <var-input
        :model-value="model"
        textarea
        :autosize="{ minRows: rows, maxRows: 24 }"
        :aria-label="label"
        :disabled="disabled"
        :maxlength="maxLength"
        @update:model-value="setValue"
        @paste="pasteMedia"
        @keydown="handleShortcut"
      />
      <p v-if="uploading" role="status">
        {{ t("uploading", { defaultValue: "Uploading…" }) }}
        {{ uploadedCount }}/{{ uploadTotal }}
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
import {
  computed,
  nextTick,
  onMounted,
  onBeforeUnmount,
  ref,
  watch,
} from "vue";
import type { CustomEmojiView } from "lemmy-js-client";
import type { VarFile } from "@varlet/ui";
import MarkdownContent from "./MarkdownContent.vue";
import { useLocalization } from "../composables/useLocalization";
import { lemmyApi } from "../services/api";
import { uploadImage } from "../services/media";
import { currentUser } from "../services/session";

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
const uploader = ref<{ chooseFile: () => void }>();
const emojiPickerRoot = ref<HTMLElement>();
const emojiPickerOpen = ref(false);
const emojiTrigger = ref<{ $el: HTMLElement }>();
let emojiSelected = false;
const emojiPickerError = ref("");
let emojiPickerLoading = false;
const customEmojis = ref<CustomEmojiView[]>([]);
const uploading = ref(false);
const uploadedCount = ref(0);
const uploadTotal = ref(0);
const uploadError = ref("");
const standardEmojis = ["😀", "🙂", "😂", "🎉", "❤️", "👍", "👎", "🚀"];
const formatTools = [
  "bold",
  "italic",
  "link",
  "header",
  "strikethrough",
  "quote",
  "list",
  "code",
  "subscript",
  "superscript",
  "spoiler",
] as const;
type FormatTool = (typeof formatTools)[number];
// Scope drafts to the signed-in account so one browser user never restores
// another account's private message or post drafts.
const draftKey = computed(() =>
  props.contextKey
    ? `lemmyms:markdown-draft:${currentUser.value?.local_user_view.person.id ?? "anonymous"}:${props.contextKey}`
    : undefined,
);
let mounted = false;
let tribute:
  | { attach: (element: Element) => void; detach: (element: Element) => void }
  | undefined;
let tributeElement: HTMLTextAreaElement | undefined;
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
function format(tool: FormatTool) {
  if (props.disabled) return;
  const textarea = editorRoot.value?.querySelector("textarea");
  const start = textarea?.selectionStart ?? model.value.length;
  const end = textarea?.selectionEnd ?? start;
  let selected = model.value.slice(start, end);
  let before = "",
    after = "";
  switch (tool) {
    case "bold":
      before = after = "**";
      break;
    case "italic":
      before = after = "*";
      break;
    case "link":
      before = "[";
      after = "]()";
      break;
    case "header":
      before = "#";
      break;
    case "strikethrough":
      before = after = "~~";
      break;
    case "quote":
      before = ">";
      break;
    case "list":
      before = selected ? "- " : "-";
      break;
    case "code":
      before = selected.includes("\n") ? "```\n" : "`";
      after = selected.includes("\n") ? "\n```" : "`";
      break;
    case "subscript":
      before = after = "~";
      selected = selected.replaceAll(" ", "\\ ");
      break;
    case "superscript":
      before = after = "^";
      selected = selected.replaceAll(" ", "\\ ");
      break;
    case "spoiler":
      before = `\n::: spoiler ${t("spoiler")}\n`;
      after = "\n:::\n";
      break;
  }
  const content = selected || (after && tool !== "link" ? "___" : "");
  const replacement = `${before}${content}${after}`;
  model.value = `${model.value.slice(0, start)}${replacement}${model.value.slice(end)}`;
  requestAnimationFrame(() => {
    textarea?.focus();
    if (tool === "link") {
      const position = selected ? start + replacement.length - 1 : start + 1;
      textarea?.setSelectionRange(position, position);
    } else {
      const selectionStart = start + before.length;
      textarea?.setSelectionRange(
        selectionStart,
        selectionStart + content.length,
      );
    }
  });
}
function handleShortcut(event: KeyboardEvent) {
  if (!(event.ctrlKey || event.metaKey)) return;
  if (event.key === "Enter") {
    if (!props.disabled) {
      event.preventDefault();
      editorRoot.value?.closest("form")?.requestSubmit();
    }
    return;
  }
  const shortcuts: Record<string, FormatTool> = {
    b: "bold",
    i: "italic",
    k: "link",
    e: "code",
    "8": "list",
    s: "spoiler",
    ".": "quote",
  };
  if (event.key.toLowerCase() === "p") {
    event.preventDefault();
    mode.value = "preview";
  } else {
    const tool = shortcuts[event.key.toLowerCase()];
    if (tool) {
      event.preventDefault();
      format(tool);
    }
  }
}
function insertCustomEmoji(emoji: CustomEmojiView) {
  insertAtCursor(
    `![${emoji.custom_emoji.alt_text}](${emoji.custom_emoji.image_url} "emoji ${emoji.custom_emoji.shortcode}")`,
  );
}
function selectEmoji(emoji: string) {
  emojiSelected = true;
  emojiPickerOpen.value = false;
  insertAtCursor(emoji);
}
function selectCustomEmoji(emoji: CustomEmojiView) {
  emojiSelected = true;
  emojiPickerOpen.value = false;
  insertCustomEmoji(emoji);
}
function restoreEmojiFocus() {
  if (!emojiSelected) emojiTrigger.value?.$el.focus();
  emojiSelected = false;
}
async function openEmojiPicker() {
  emojiSelected = false;
  emojiPickerOpen.value = true;
  await nextTick();
  if (emojiPickerLoading || emojiPickerRoot.value?.childElementCount) return;
  emojiPickerLoading = true;
  try {
    const [{ Picker }, data] = await Promise.all([
      import("emoji-mart"),
      import("../../../src/assets/emojis.json"),
    ]);
    await nextTick();
    emojiPickerRoot.value?.appendChild(
      new Picker({
        data: data.default,
        onEmojiSelect: (emoji: { native?: string }) => {
          if (emoji.native) selectEmoji(emoji.native);
        },
      }) as unknown as HTMLElement,
    );
  } catch {
    emojiPickerError.value = t("action_failed", {
      defaultValue: "Unable to load emoji picker.",
    });
  } finally {
    emojiPickerLoading = false;
  }
}
async function setupAutocomplete() {
  if (!mounted || mode.value !== "write") return;
  const textarea = editorRoot.value?.querySelector("textarea");
  if (!textarea || tributeElement === textarea) return;
  try {
    const [{ default: Tribute }, data] = await Promise.all([
      import("tributejs"),
      import("../../../src/assets/emojis.json"),
    ]);
    if (
      !mounted ||
      mode.value !== "write" ||
      editorRoot.value?.querySelector("textarea") !== textarea
    )
      return;
    if (tribute && tributeElement) tribute.detach(tributeElement);
    const emojis = Object.values(data.default.emojis).flatMap(emoji =>
      emoji.skins[0]?.native
        ? [{ key: emoji.id, value: emoji.skins[0].native }]
        : [],
    );
    const escape = (text: string) =>
      text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
    tribute = new Tribute({
      collection: [
        {
          trigger: ":",
          menuShowMinLength: 2,
          autocompleteMode: true,
          values: (
            text: string,
            done: (values: Array<{ key: string; value: string }>) => void,
          ) =>
            done(
              [
                ...emojis,
                ...customEmojis.value.map(item => ({
                  key: item.custom_emoji.shortcode,
                  value: `![${item.custom_emoji.alt_text}](${item.custom_emoji.image_url} "emoji ${item.custom_emoji.shortcode}")`,
                })),
              ].filter(item =>
                item.key.toLowerCase().includes(text.toLowerCase()),
              ),
            ),
          menuItemTemplate: item => escape(String(item.original.key)),
          selectTemplate: item => String(item.original.value),
        },
        {
          trigger: "@",
          menuShowMinLength: 2,
          autocompleteMode: true,
          values: (
            text: string,
            done: (values: Array<{ key: string }>) => void,
          ) => {
            void lemmyApi
              .listPersons({
                search_term: text,
                sort: "comment_score",
                type_: "all",
              })
              .then(result =>
                done(
                  result.state === "success"
                    ? result.data.items.map(item => ({
                        key: `@${item.person.name}@${new URL(item.person.ap_id).host}`,
                      }))
                    : [],
                ),
              )
              .catch(() => done([]));
          },
          menuItemTemplate: item => escape(String(item.original.key)),
          selectTemplate: item => String(item.original.key),
        },
        {
          trigger: "!",
          menuShowMinLength: 2,
          autocompleteMode: true,
          values: (
            text: string,
            done: (values: Array<{ key: string }>) => void,
          ) => {
            void lemmyApi
              .listCommunities({
                search_term: text,
                sort: "active_monthly",
                type_: "all",
                search_title_only: true,
              })
              .then(result =>
                done(
                  result.state === "success"
                    ? result.data.items.map(item => ({
                        key: `!${item.community.name}@${new URL(item.community.ap_id).host}`,
                      }))
                    : [],
                ),
              )
              .catch(() => done([]));
          },
          menuItemTemplate: item => escape(String(item.original.key)),
          selectTemplate: item => String(item.original.key),
        },
      ],
    });
    tribute.attach(textarea);
    tributeElement = textarea;
    textarea.addEventListener("tribute-replaced", syncAutocomplete);
  } catch {
    /* The editor remains usable if autocomplete cannot load. */
  }
}
function syncAutocomplete() {
  if (tributeElement) model.value = tributeElement.value;
}
async function upload(files: File[]) {
  if (!props.uploadsEnabled || props.uploadDisabled || uploading.value) return;
  if (files.length > 20) {
    uploadError.value = t("too_many_images_upload", {
      count: 20,
      formattedCount: 20,
    });
    return;
  }
  const textarea = editorRoot.value?.querySelector("textarea");
  let start = textarea?.selectionStart ?? model.value.length;
  let end = textarea?.selectionEnd ?? start;
  uploading.value = true;
  uploadError.value = "";
  uploadedCount.value = 0;
  uploadTotal.value = files.length;
  try {
    for (const file of files) {
      const url = await uploadImage(file);
      const markdown = `![${file.name.replace(/[\[\]]/g, "")}](${url})`;
      insertAtCursor(markdown, { start, end });
      start += markdown.length;
      end = start;
      uploadedCount.value++;
    }
  } catch (cause) {
    uploadError.value =
      cause instanceof Error ? cause.message : "Upload failed.";
  } finally {
    uploading.value = false;
  }
}
function filterUploads(items: VarFile[]) {
  const files = items.flatMap(item => (item.file ? [item.file] : []));
  if (files.length) void upload(files);
  return [];
}
function pasteMedia(event: ClipboardEvent) {
  if (!props.uploadsEnabled || props.uploadDisabled) return;
  const files = Array.from(event.clipboardData?.files ?? []).filter(
    item => item.type.startsWith("image/") || item.type.startsWith("video/"),
  );
  if (files.length) {
    event.preventDefault();
    void upload(files);
  }
}
function clearDraft() {
  try {
    if (draftKey.value) localStorage.removeItem(draftKey.value);
  } catch {
    // Storage can be disabled by browser privacy settings.
  }
}
defineExpose({ clearDraft });
onMounted(() => {
  mounted = true;
  void setupAutocomplete();
  try {
    if (draftKey.value && !model.value)
      model.value = localStorage.getItem(draftKey.value) ?? "";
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
watch(mode, async value => {
  if (value === "preview" && tribute && tributeElement) {
    tributeElement.removeEventListener("tribute-replaced", syncAutocomplete);
    tribute.detach(tributeElement);
    tributeElement = undefined;
  } else if (value === "write") {
    await nextTick();
    void setupAutocomplete();
  }
});
watch(
  model,
  value => {
    if (!mounted || !draftKey.value) return;
    try {
      if (value) localStorage.setItem(draftKey.value, value);
      else localStorage.removeItem(draftKey.value);
    } catch {
      // Draft persistence is best effort; composing remains available.
    }
  },
  { flush: "sync" },
);
onBeforeUnmount(() => {
  mounted = false;
  if (tribute && tributeElement) {
    tributeElement.removeEventListener("tribute-replaced", syncAutocomplete);
    tribute.detach(tributeElement);
  }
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
  border-radius: var(--radius-md);
  background: var(--color-surface-container-low);
}
.editor-tools,
.emoji-options {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.format-icon {
  width: 1.15rem;
  height: 1.15rem;
  fill: currentColor;
}
.emoji-panel {
  max-width: min(94vw, 26rem);
  max-height: 85vh;
  overflow: auto;
  padding: 0.75rem;
  background: var(--surface-card);
}
.emoji-options {
  padding: 0.5rem;
  background: var(--color-surface-container);
}
.emoji-options img {
  width: 1.25rem;
  height: 1.25rem;
  object-fit: contain;
}
.upload-error {
  color: var(--color-danger);
}
.empty-preview {
  color: var(--color-on-surface-variant);
}
</style>
