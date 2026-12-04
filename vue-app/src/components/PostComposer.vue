<template>
  <aside
    v-if="postComposer"
    class="post-composer"
    :class="{ minimized: !postComposer.visible }"
    :aria-label="t('create_post')"
  >
    <header class="composer-header">
      <strong ref="composerTitle" tabindex="-1">{{ t("create_post") }}</strong>
      <div class="composer-controls">
        <var-button
          native-type="button"
          text
          size="small"
          :title="
            postComposer.visible
              ? t('minimize', { defaultValue: 'Minimize' })
              : t('expand', { defaultValue: 'Expand' })
          "
          :aria-label="
            postComposer.visible
              ? t('minimize', { defaultValue: 'Minimize' })
              : t('expand', { defaultValue: 'Expand' })
          "
          @click="toggle"
        >
          <var-icon :name="postComposer.visible ? 'minus' : 'chevron-up'" />
        </var-button>
        <var-button
          native-type="button"
          text
          size="small"
          :title="t('close')"
          :aria-label="t('close')"
          :disabled="busy"
          @click="discard"
          ><var-icon name="window-close"
        /></var-button>
      </div>
    </header>
    <div v-show="postComposer.visible" class="composer-content">
      <p v-if="postComposer.differentContext" role="status">
        {{
          t("existing_post_draft", {
            defaultValue:
              "An existing post draft is open. Finish or discard it before starting another post.",
          })
        }}
      </p>
      <p v-if="postComposer.loading" role="status">{{ t("loading") }}</p>
      <div v-else-if="postComposer.error">
        <p role="alert">{{ postComposer.error }}</p>
        <var-button native-type="button" @click="retryPostComposer(router)">{{
          t("try_again")
        }}</var-button>
      </div>
      <PostForm
        v-else-if="postComposer.data"
        :composer-data="postComposer.data"
        @created="created"
        @busy-change="busy = $event"
        @valid-change="valid = $event"
      />
    </div>
    <footer
      v-if="postComposer.visible && postComposer.data"
      class="composer-footer"
    >
      <var-button
        native-type="submit"
        form="post-composer-form"
        type="primary"
        :disabled="busy || !valid"
        >{{ busy ? t("loading") : t("create_post") }}</var-button
      >
    </footer>
  </aside>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useLocalization } from "../composables/useLocalization";
import { confirmWithVarlet } from "../services/confirmation";
import { postComposer, retryPostComposer } from "../services/postComposer";
import PostForm from "../views/PostForm.vue";
const router = useRouter();
const { t } = useLocalization();
const busy = ref(false);
const valid = ref(false);
const composerTitle = ref<HTMLElement>();
let previousFocus: HTMLElement | null = null;
watch(
  () => postComposer.value?.visible,
  async (visible, wasVisible) => {
    if (visible && wasVisible === undefined) {
      previousFocus =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      await nextTick();
      composerTitle.value?.focus();
    } else if (visible === undefined && previousFocus?.isConnected) {
      previousFocus.focus();
      previousFocus = null;
    }
  },
);
function toggle() {
  if (postComposer.value)
    postComposer.value = {
      ...postComposer.value,
      visible: !postComposer.value.visible,
    };
}
async function discard() {
  if (
    postComposer.value?.data &&
    !(await confirmWithVarlet(
      t("discard_draft_confirm", { defaultValue: "Discard this post draft?" }),
      t("discard", { defaultValue: "Discard" }),
      t("cancel"),
    ))
  )
    return;
  try {
    localStorage.removeItem("lemmyms:markdown-draft:post:create");
  } catch {
    // The editor can still close when browser storage is unavailable.
  }
  postComposer.value = undefined;
}
async function created(id: number) {
  postComposer.value = undefined;
  await router.push(`/post/${id}`);
}
</script>

<style scoped>
.post-composer {
  position: fixed;
  z-index: 20;
  bottom: 0;
  right: 2rem;
  width: min(58rem, calc(100vw - 4rem));
  height: min(68vh, 48rem);
  display: flex;
  flex-direction: column;
  background: var(--color-surface, #fff);
  border: 1px solid var(--color-outline-variant, #ddd);
  border-radius: 0.9rem 0.9rem 0 0;
  box-shadow: 0 -8px 32px #0003;
}
.post-composer.minimized {
  height: auto;
  width: min(24rem, calc(100vw - 2rem));
}
.composer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.65rem 1rem;
  border-bottom: 1px solid var(--color-outline-variant, #ddd);
}
.composer-controls {
  display: flex;
}
.composer-content {
  overflow: auto;
  padding: 1rem;
  flex: 1;
}
.composer-footer {
  display: flex;
  justify-content: flex-end;
  padding: 0.65rem 1rem;
  border-top: 1px solid var(--color-outline-variant, #ddd);
}
.composer-content :deep(.form-page) {
  max-width: none;
}
@media (max-width: 48rem) {
  .post-composer {
    right: 0;
    width: 100%;
    height: 85dvh;
    border-radius: 0.75rem 0.75rem 0 0;
  }
  .post-composer.minimized {
    right: 0.5rem;
  }
}
</style>
