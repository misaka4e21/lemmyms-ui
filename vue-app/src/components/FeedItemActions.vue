<template>
  <div
    v-if="currentUser"
    class="feed-item-actions"
    :class="{ 'feed-item-actions--compact': compact }"
  >
    <div v-if="compact" class="compact-actions">
      <var-button
        v-if="canUpvote"
        type="default"
        text
        round
        :disabled="voteDisabled"
        :aria-label="t('upvote', { defaultValue: 'Upvote' })"
        :aria-pressed="voteState.voted && voteState.up === true"
        @click="vote(true)"
      >
        <var-icon name="arrow-up" aria-hidden="true" />
      </var-button>
      <span v-if="showScore" class="compact-score">{{ score }}</span>
      <var-button
        v-if="canDownvote"
        type="default"
        text
        round
        :disabled="voteDisabled"
        :aria-label="t('downvote', { defaultValue: 'Downvote' })"
        :aria-pressed="voteState.voted && voteState.up === false"
        @click="vote(false)"
      >
        <var-icon name="arrow-down" aria-hidden="true" />
      </var-button>
      <var-button
        type="default"
        text
        round
        :disabled="busy"
        :aria-label="
          saved
            ? t('unsave', { defaultValue: 'Unsave' })
            : t('save', { defaultValue: 'Save' })
        "
        @click="saveItem"
      >
        <var-icon
          :name="saved ? 'bookmark' : 'bookmark-outline'"
          aria-hidden="true"
        />
      </var-button>
      <var-menu trigger="click" placement="bottom-end" :offset-y="6">
        <var-button
          type="default"
          text
          round
          :aria-label="t('more', { defaultValue: 'More' })"
        >
          <var-icon name="dots-vertical" aria-hidden="true" />
        </var-button>
        <template #menu>
          <div class="feed-action-menu">
            <slot name="more" />
            <var-button
              v-if="isPost"
              type="default"
              text
              :disabled="busy"
              @click="hidePost"
              >{{
                hidden
                  ? t("unhide", { defaultValue: "Unhide" })
                  : t("hide", { defaultValue: "Hide" })
              }}</var-button
            >
            <var-button
              type="default"
              text
              :disabled="busy"
              @click="reportOpen = true"
              >{{ t("report", { defaultValue: "Report" }) }}</var-button
            >
            <var-button
              type="default"
              text
              :disabled="busy"
              @click="togglePersonBlock"
              >{{
                blockedPerson
                  ? t("unblock_user", { defaultValue: "Unblock user" })
                  : t("block_user", { defaultValue: "Block user" })
              }}</var-button
            >
            <var-button
              type="default"
              text
              :disabled="busy"
              @click="toggleCommunityBlock"
              >{{
                blockedCommunity
                  ? t("unblock_community", {
                      defaultValue: "Unblock community",
                    })
                  : t("block_community", {
                      defaultValue: "Block community",
                    })
              }}</var-button
            >
            <var-button
              v-if="item.can_mod"
              type="default"
              text
              @click="moderationOpen = true"
              >{{ t("moderation", { defaultValue: "Moderation" }) }}</var-button
            >
          </div>
        </template>
      </var-menu>
    </div>
    <div v-else class="user-actions">
      <var-button
        v-if="
          voteEnabled(
            item.community,
            currentUser,
            isPost ? 'post' : 'comment',
            true,
          )
        "
        :disabled="voteDisabled"
        :aria-pressed="voteState.voted && voteState.up === true"
        @click="vote(true)"
        >{{ t("upvote", { defaultValue: "Upvote" }) }}</var-button
      >
      <var-button
        v-if="
          voteEnabled(
            item.community,
            currentUser,
            isPost ? 'post' : 'comment',
            false,
          )
        "
        :disabled="voteDisabled"
        :aria-pressed="voteState.voted && voteState.up === false"
        @click="vote(false)"
        >{{ t("downvote", { defaultValue: "Downvote" }) }}</var-button
      >
      <var-button :disabled="busy" @click="saveItem">{{
        saved
          ? t("unsave", { defaultValue: "Unsave" })
          : t("save", { defaultValue: "Save" })
      }}</var-button>
      <var-button v-if="isPost" :disabled="busy" @click="hidePost">{{
        hidden
          ? t("unhide", { defaultValue: "Unhide" })
          : t("hide", { defaultValue: "Hide" })
      }}</var-button>
      <var-button :disabled="busy" @click="reportOpen = !reportOpen">{{
        t("report", { defaultValue: "Report" })
      }}</var-button>
      <var-button :disabled="busy" @click="togglePersonBlock">{{
        blockedPerson
          ? t("unblock_user", { defaultValue: "Unblock user" })
          : t("block_user", { defaultValue: "Block user" })
      }}</var-button>
      <var-button :disabled="busy" @click="toggleCommunityBlock">{{
        blockedCommunity
          ? t("unblock_community", { defaultValue: "Unblock community" })
          : t("block_community", { defaultValue: "Block community" })
      }}</var-button>
    </div>
    <form v-if="reportOpen" class="action-form" @submit.prevent="report">
      <label
        >{{ t("reason", { defaultValue: "Reason" }) }}
        <var-input
          v-model="reportReason"
          textarea
          :aria-label="t('report_reason', { defaultValue: 'Report reason' })"
        />
      </label>
      <var-button
        native-type="submit"
        type="primary"
        :disabled="busy || !reportReason.trim()"
        >{{ t("submit", { defaultValue: "Submit" }) }}</var-button
      >
    </form>
    <section
      v-if="item.can_mod && (!compact || moderationOpen)"
      class="moderator-actions"
      :aria-label="t('moderation', { defaultValue: 'Moderation' })"
    >
      <label
        >{{ t("reason", { defaultValue: "Reason" }) }}
        <var-input
          v-model="moderationReason"
          :aria-label="
            t('moderation_reason', { defaultValue: 'Moderation reason' })
          "
        />
      </label>
      <template v-if="isPost">
        <var-button :disabled="busy" @click="moderate('lock')"
          >{{
            locked
              ? t("unlock", { defaultValue: "Unlock" })
              : t("lock", { defaultValue: "Lock" })
          }}
          {{ t("post") }}</var-button
        >
        <var-button :disabled="busy" @click="moderate('remove')"
          >{{
            removed
              ? t("restore", { defaultValue: "Restore" })
              : t("remove", { defaultValue: "Remove" })
          }}
          {{ t("post") }}</var-button
        >
        <var-button :disabled="busy" @click="featurePost"
          >{{
            featured
              ? t("unfeature", { defaultValue: "Unpin" })
              : t("feature", { defaultValue: "Pin" })
          }}
          {{ t("community") }}</var-button
        >
      </template>
      <template v-else>
        <var-button :disabled="busy" @click="moderate('lock')"
          >{{
            locked
              ? t("unlock", { defaultValue: "Unlock" })
              : t("lock", { defaultValue: "Lock" })
          }}
          {{ t("comment") }}</var-button
        >
        <var-button :disabled="busy" @click="moderate('remove')"
          >{{
            removed
              ? t("restore", { defaultValue: "Restore" })
              : t("remove", { defaultValue: "Remove" })
          }}
          {{ t("comment") }}</var-button
        >
        <var-button :disabled="busy" @click="distinguish">{{
          distinguished
            ? t("undistinguish", { defaultValue: "Unmark moderator" })
            : t("distinguish", { defaultValue: "Distinguish" })
        }}</var-button>
      </template>
    </section>
    <p v-if="error" role="alert">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { CommentView, PostView } from "lemmy-js-client";
import { useRouter } from "vue-router";
import { useLocalization } from "../composables/useLocalization";
import { reloadCurrentRoute } from "../router";
import { currentUser, effectiveUserPreferences } from "../services/session";
import { lemmyApi, requestError } from "../services/api";
import { refreshUnreadCounts } from "../services/unread";
import { voteEnabled } from "../services/voting";

const props = withDefaults(
  defineProps<{ item: PostView | CommentView; compact?: boolean }>(),
  { compact: false },
);
const { t } = useLocalization();
const router = useRouter();
const isPost = computed(() => !("comment" in props.item));
const canUpvote = computed(() =>
  voteEnabled(
    props.item.community,
    currentUser.value,
    isPost.value ? "post" : "comment",
    true,
  ),
);
const canDownvote = computed(() =>
  voteEnabled(
    props.item.community,
    currentUser.value,
    isPost.value ? "post" : "comment",
    false,
  ),
);
const score = computed(() =>
  isPost.value
    ? (props.item as PostView).post.score
    : (props.item as CommentView).comment.score,
);
const showScore = computed(() => effectiveUserPreferences.value.show_scores);
const busy = ref(false);
const voteDisabled = computed(
  () =>
    busy.value ||
    Boolean(
      currentUser.value?.local_user_view.banned ||
      props.item.community_actions?.received_ban_at,
    ),
);
const error = ref("");
const reportOpen = ref(false);
const moderationOpen = ref(false);
const reportReason = ref("");
const moderationReason = ref("");
const saved = ref(
  Boolean(
    "comment" in props.item
      ? props.item.comment_actions?.saved_at
      : props.item.post_actions?.saved_at,
  ),
);
const voteState = ref<{ voted: boolean; up?: boolean }>({
  voted: Boolean(
    ("comment" in props.item
      ? props.item.comment_actions
      : props.item.post_actions
    )?.voted_at,
  ),
  up: ("comment" in props.item
    ? props.item.comment_actions
    : props.item.post_actions
  )?.vote_is_upvote,
});
const hidden = ref(
  Boolean(
    isPost.value &&
    "post_actions" in props.item &&
    props.item.post_actions?.hidden_at,
  ),
);
const locked = ref(
  Boolean(
    isPost.value
      ? (props.item as PostView).post.locked
      : (props.item as CommentView).comment.locked,
  ),
);
const removed = ref(
  Boolean(
    isPost.value
      ? (props.item as PostView).post.removed
      : (props.item as CommentView).comment.removed,
  ),
);
const featured = ref(
  Boolean(isPost.value && (props.item as PostView).post.featured_community),
);
const distinguished = ref(
  Boolean(!isPost.value && (props.item as CommentView).comment.distinguished),
);
const blockedPerson = ref(Boolean(props.item.person_actions?.blocked_at));
const blockedCommunity = ref(Boolean(props.item.community_actions?.blocked_at));

watch(
  () => props.item,
  item => {
    const actions =
      "comment" in item ? item.comment_actions : item.post_actions;
    saved.value = Boolean(actions?.saved_at);
    voteState.value = {
      voted: Boolean(actions?.voted_at),
      up: actions?.vote_is_upvote,
    };
    hidden.value = Boolean(
      "post_actions" in item && item.post_actions?.hidden_at,
    );
    locked.value = "comment" in item ? item.comment.locked : item.post.locked;
    removed.value =
      "comment" in item ? item.comment.removed : item.post.removed;
    featured.value = Boolean("post" in item && item.post.featured_community);
    distinguished.value = Boolean(
      "comment" in item && item.comment.distinguished,
    );
    blockedPerson.value = Boolean(item.person_actions?.blocked_at);
    blockedCommunity.value = Boolean(item.community_actions?.blocked_at);
  },
);

async function run(action: () => Promise<unknown>, onSuccess?: () => void) {
  busy.value = true;
  error.value = "";
  try {
    const result = (await action()) as { state?: string };
    if (result.state !== "success") throw requestError(result as never);
    onSuccess?.();
    void reloadCurrentRoute(router);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : "Unable to complete this action.";
  } finally {
    busy.value = false;
  }
}
async function vote(up: boolean) {
  const is_upvote =
    voteState.value.voted && voteState.value.up === up ? undefined : up;
  if (isPost.value) {
    const item = props.item as PostView;
    await run(
      () => lemmyApi.likePost({ post_id: item.post.id, is_upvote }),
      () => {
        voteState.value = { voted: is_upvote !== undefined, up: is_upvote };
      },
    );
  } else {
    const item = props.item as CommentView;
    await run(
      () => lemmyApi.likeComment({ comment_id: item.comment.id, is_upvote }),
      () => {
        voteState.value = { voted: is_upvote !== undefined, up: is_upvote };
      },
    );
  }
}
async function saveItem() {
  if (isPost.value) {
    const item = props.item as PostView;
    await run(
      () => lemmyApi.savePost({ post_id: item.post.id, save: !saved.value }),
      () => {
        saved.value = !saved.value;
      },
    );
  } else {
    const item = props.item as CommentView;
    await run(
      () =>
        lemmyApi.saveComment({
          comment_id: item.comment.id,
          save: !saved.value,
        }),
      () => {
        saved.value = !saved.value;
      },
    );
  }
}
async function hidePost() {
  const item = props.item as PostView;
  await run(
    () => lemmyApi.hidePost({ post_id: item.post.id, hide: !hidden.value }),
    () => {
      hidden.value = !hidden.value;
    },
  );
}
async function report() {
  if (isPost.value) {
    const item = props.item as PostView;
    await run(
      () =>
        lemmyApi.createPostReport({
          post_id: item.post.id,
          reason: reportReason.value.trim(),
        }),
      () => {
        reportOpen.value = false;
        reportReason.value = "";
        void refreshUnreadCounts().catch(() => undefined);
      },
    );
  } else {
    const item = props.item as CommentView;
    await run(
      () =>
        lemmyApi.createCommentReport({
          comment_id: item.comment.id,
          reason: reportReason.value.trim(),
        }),
      () => {
        reportOpen.value = false;
        reportReason.value = "";
        void refreshUnreadCounts().catch(() => undefined);
      },
    );
  }
}
async function togglePersonBlock() {
  const item = props.item as PostView | CommentView;
  await run(
    () =>
      lemmyApi.blockPerson({
        person_id: item.creator.id,
        block: !blockedPerson.value,
      }),
    () => {
      blockedPerson.value = !blockedPerson.value;
    },
  );
}
async function toggleCommunityBlock() {
  const item = props.item as PostView | CommentView;
  await run(
    () =>
      lemmyApi.blockCommunity({
        community_id: item.community.id,
        block: !blockedCommunity.value,
      }),
    () => {
      blockedCommunity.value = !blockedCommunity.value;
    },
  );
}
async function moderate(kind: "lock" | "remove") {
  if (isPost.value) {
    const item = props.item as PostView;
    const next = kind === "lock" ? !locked.value : !removed.value;
    await run(
      () =>
        kind === "lock"
          ? lemmyApi.lockPost({
              post_id: item.post.id,
              locked: next,
              reason: moderationReason.value,
            })
          : lemmyApi.removePost({
              post_id: item.post.id,
              removed: next,
              reason: moderationReason.value,
            }),
      () => {
        if (kind === "lock") locked.value = next;
        else removed.value = next;
      },
    );
  } else {
    const item = props.item as CommentView;
    const next = kind === "lock" ? !locked.value : !removed.value;
    await run(
      () =>
        kind === "lock"
          ? lemmyApi.lockComment({
              comment_id: item.comment.id,
              locked: next,
              reason: moderationReason.value,
            })
          : lemmyApi.removeComment({
              comment_id: item.comment.id,
              removed: next,
              reason: moderationReason.value,
            }),
      () => {
        if (kind === "lock") locked.value = next;
        else removed.value = next;
      },
    );
  }
}
async function featurePost() {
  const item = props.item as PostView;
  await run(
    () =>
      lemmyApi.featurePost({
        post_id: item.post.id,
        featured: !featured.value,
        feature_type: "community",
      }),
    () => {
      featured.value = !featured.value;
    },
  );
}
async function distinguish() {
  const item = props.item as CommentView;
  await run(
    () =>
      lemmyApi.distinguishComment({
        comment_id: item.comment.id,
        distinguished: !distinguished.value,
      }),
    () => {
      distinguished.value = !distinguished.value;
    },
  );
}
</script>

<style scoped>
.feed-item-actions,
.user-actions,
.moderator-actions,
.action-form {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}
.feed-item-actions {
  flex-direction: column;
  align-items: stretch;
}
.compact-actions {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}
.compact-actions :deep(.var-button) {
  width: 2.25rem;
  min-width: 2.25rem;
  height: 2.25rem;
  padding: 0;
}
.compact-score {
  min-width: 1.5rem;
  color: var(--text-secondary);
  font-size: var(--font-size-body-2);
  text-align: center;
}
.feed-action-menu {
  display: grid;
  gap: var(--space-1);
  width: min(16rem, calc(100vw - 2rem));
  padding: var(--space-2);
}
.feed-action-menu :deep(.var-button) {
  justify-content: flex-start;
}
.moderator-actions {
  padding-top: 0.5rem;
  border-top: 1px solid var(--color-outline, #8884);
}
.moderator-actions label,
.action-form label {
  display: grid;
  gap: 0.3rem;
}
.action-form {
  width: 100%;
}
.feed-item-actions [role="alert"] {
  color: var(--color-danger, #b00020);
  margin: 0;
}
</style>
