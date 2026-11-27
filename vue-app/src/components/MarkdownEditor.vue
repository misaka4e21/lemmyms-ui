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
    <var-input
      v-if="mode === 'write'"
      :model-value="model"
      textarea
      :autosize="{ minRows: rows, maxRows: 24 }"
      :aria-label="label"
      @update:model-value="setValue"
    />
    <div
      v-else
      class="markdown-preview"
      role="tabpanel"
      :aria-label="t('preview', { defaultValue: 'Preview' })"
    >
      <MarkdownContent
        v-if="model.trim()"
        class="markdown"
        :source="model"
      />
      <p v-else class="empty-preview">
        {{
          t("nothing_to_preview", { defaultValue: "Nothing to preview yet." })
        }}
      </p>
    </div>
  </fieldset>
</template>

<script setup lang="ts">
import { ref } from "vue";
import MarkdownContent from "./MarkdownContent.vue";
import { useLocalization } from "../composables/useLocalization";

withDefaults(defineProps<{ label: string; rows?: number }>(), { rows: 4 });
const model = defineModel<string>({ default: "" });
const { t } = useLocalization();
const mode = ref<"write" | "preview">("write");
function setValue(value: string | number | Array<string | number>) {
  model.value = String(value);
}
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
.empty-preview {
  color: var(--color-on-surface-variant);
}
</style>
