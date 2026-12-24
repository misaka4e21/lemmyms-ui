<template>
  <var-popup
    :show="modelValue"
    position="center"
    @update:show="$emit('update:modelValue', $event)"
  >
    <SpacedVarCard
      class="remote-follow-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="remote-follow-title"
    >
      <template #title>
        <span id="remote-follow-title">{{
          t("remote_follow_modal_title", {
            defaultValue: "Follow from your instance",
          })
        }}</span>
      </template>
      <form class="remote-follow-form" @submit.prevent="submit">
        <label>
          {{
            t("remote_follow_prompt", {
              defaultValue:
                "Enter the domain of the instance where you have an account.",
            })
          }}
          <var-input
            v-model="instance"
            :hint="false"
            inputmode="url"
            placeholder="instance.example"
            autocomplete="url"
          />
        </label>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <div class="remote-follow-actions">
          <var-button
            type="primary"
            native-type="submit"
            :disabled="!instance.trim()"
          >
            {{ t("fetch_community", { defaultValue: "Continue" }) }}
          </var-button>
          <var-button
            type="default"
            native-type="button"
            @click="$emit('update:modelValue', false)"
          >
            {{ t("cancel") }}
          </var-button>
        </div>
      </form>
    </SpacedVarCard>
  </var-popup>
</template>

<script setup lang="ts">
import { ref } from "vue";
import SpacedVarCard from "./SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";

const props = defineProps<{ modelValue: boolean; apId?: string }>();
defineEmits<{ "update:modelValue": [value: boolean] }>();

const { t } = useLocalization();
const instance = ref("");
const error = ref("");
const instancePattern = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;

function submit() {
  if (!props.apId) {
    error.value = t("remote_follow_invalid_instance", {
      instance: instance.value,
      defaultValue: "This community does not expose a federated address.",
    });
    return;
  }
  const withoutProtocol = instance.value
    .trim()
    .replace(/^https:\/\//i, "")
    .replace(/\/$/, "");
  if (!instancePattern.test(withoutProtocol)) {
    error.value = t("remote_follow_invalid_instance", {
      instance: withoutProtocol,
      defaultValue: "Enter a valid instance domain.",
    });
    return;
  }
  if (withoutProtocol.toLowerCase() === window.location.host.toLowerCase()) {
    error.value = t("remote_follow_local_instance", {
      defaultValue: "Choose an instance other than this one.",
    });
    return;
  }
  // Rebuild the URL from the validated hostname so user-supplied paths,
  // query strings, userinfo or fragments can never be carried over.
  const base = `https://${withoutProtocol}`;
  window.location.assign(
    `${base.replace(/\/$/, "")}/activitypub/externalInteraction?uri=${encodeURIComponent(
      props.apId,
    )}`,
  );
}
</script>

<style scoped>
.remote-follow-dialog {
  width: min(26rem, calc(100vw - 2rem));
}
.remote-follow-form {
  display: grid;
  gap: var(--space-3);
}
.remote-follow-form label {
  display: grid;
  gap: var(--space-2);
}
.remote-follow-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.error {
  margin: 0;
  color: var(--color-danger);
}
</style>
