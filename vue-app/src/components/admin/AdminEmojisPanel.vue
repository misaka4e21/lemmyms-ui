<template>
  <SpacedVarCard id="custom-emojis" class="settings-card">
    <template #title>{{
      t("emojis", { defaultValue: "Custom emojis" })
    }}</template>
    <form class="emoji-form" @submit.prevent="saveEmoji">
      <label
        >{{ t("shortcode", { defaultValue: "Shortcode" })
        }}<var-input
          v-model="emojiForm.shortcode"
          :hint="false"
          placeholder="wave"
      /></label>
      <label
        >{{ t("category", { defaultValue: "Category" })
        }}<var-input v-model="emojiForm.category"
      /></label>
      <ImageUploadPicker
        v-model="emojiImageFiles"
        :label="t('upload_image', { defaultValue: 'Upload image' })"
      />
      <label
        >{{ t("image_url", { defaultValue: "Image URL" })
        }}<var-input v-model="emojiForm.image_url"
      /></label>
      <label
        >{{ t("alt_text", { defaultValue: "Alt text" })
        }}<var-input v-model="emojiForm.alt_text"
      /></label>
      <label
        >{{ t("keywords", { defaultValue: "Keywords (comma separated)" })
        }}<var-input v-model="emojiKeywords"
      /></label>
      <var-button
        type="primary"
        native-type="submit"
        :disabled="
          busy ||
          !emojiForm.shortcode.trim() ||
          !emojiForm.image_url.trim() ||
          !emojiForm.category.trim()
        "
        >{{
          editingEmoji
            ? t("save")
            : t("create", { defaultValue: "Create emoji" })
        }}</var-button
      >
      <var-button
        v-if="editingEmoji"
        type="default"
        :disabled="busy"
        @click="clearEmojiForm"
        >{{ t("cancel") }}</var-button
      >
    </form>
    <p v-if="emojiError" class="error" role="alert">{{ emojiError }}</p>
    <div class="emoji-list">
      <article
        v-for="item in emojis"
        :key="item.custom_emoji.id"
        class="emoji-item"
      >
        <VarletImage
          class="emoji-image"
          :src="item.custom_emoji.image_url"
          :alt="item.custom_emoji.alt_text"
        />
        <div>
          <strong>:{{ item.custom_emoji.shortcode }}:</strong
          ><span>{{ item.custom_emoji.category }}</span>
        </div>
        <var-button
          type="default"
          size="small"
          :disabled="busy"
          @click="editEmoji(item)"
          >{{ t("edit") }}</var-button
        >
        <var-button
          type="danger"
          size="small"
          :disabled="busy"
          @click="deleteEmoji(item.custom_emoji.id)"
          >{{ t("delete") }}</var-button
        >
      </article>
    </div>
  </SpacedVarCard>
</template>

<script setup lang="ts">
import { toRefs } from "vue";

import ImageUploadPicker from "../ImageUploadPicker.vue";
import SpacedVarCard from "../SpacedVarCard.vue";
import VarletImage from "../VarletImage.vue";
import { useLocalization } from "../../composables/useLocalization";
import type { AdminSettingsApi, AdminSettingsState } from "./useAdminSettings";

const props = defineProps<{
  settings: AdminSettingsState;
  api: AdminSettingsApi;
}>();
const {
  busy,
  editingEmoji,
  emojiError,
  emojiForm,
  emojiImageFiles,
  emojiKeywords,
  emojis,
  notice,
} = toRefs(props.settings);
const { clearEmojiForm, deleteEmoji, editEmoji, saveEmoji } = props.api;
const { t } = useLocalization();
</script>
