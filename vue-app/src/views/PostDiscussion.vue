<template>
  <section v-if="postView" class="discussion" aria-labelledby="page-title">
    <header class="post-heading">
      <div>
        <p class="eyebrow">
          <RouterLink :to="`/c/${postView.community.name}`">{{
            postView.community.title
          }}</RouterLink>
        </p>
        <h1 id="page-title" tabindex="-1">{{ postView.post.name }}</h1>
        <p class="byline">
          <RouterLink
            class="creator-avatar-link"
            :to="`/u/${postView.creator.name}`"
            :aria-label="personIdentity(postView.creator)"
          >
            <UserAvatar
              :src="postView.creator.avatar ?? undefined"
              :text="postView.creator.name.slice(0, 1)"
              size="normal"
            />
          </RouterLink>
          <RouterLink :to="`/u/${postView.creator.name}`">{{
            personIdentity(postView.creator)
          }}</RouterLink>
          <span v-if="effectiveUserPreferences.show_scores">
            · {{ postView.post.score }}
            {{ t("points", { defaultValue: "points" }) }}
          </span>
          <VoteCounts
            :upvotes="postView.post.upvotes"
            :downvotes="postView.post.downvotes"
            :show-upvotes="effectiveUserPreferences.show_upvotes"
            :show-downvotes="shouldShowDownvotes(postView.creator.id)"
          />
          ·
          {{ postView.post.comments }} {{ t("comments") }} ·
          <time :datetime="postView.post.published_at">{{
            formatDateTime(postView.post.published_at)
          }}</time>
        </p>
      </div>
    </header>

    <SpacedVarCard class="post-body">
      <VoteDetails kind="post" :id="postView.post.id" />
      <NotificationSettings
        v-if="myUser"
        kind="post"
        :id="postView.post.id"
        :initial-mode="postView.post_actions?.notifications"
      />
      <var-button
        v-if="
          (postView.post.nsfw || postView.community.nsfw) &&
          !effectiveUserPreferences.show_nsfw &&
          !showSensitive
        "
        type="default"
        @click="showSensitive = true"
        >{{
          t("show_nsfw", { defaultValue: "Show sensitive content" })
        }}</var-button
      >
      <div v-else>
        <p v-if="postView.post.url">
          <a
            :href="postView.post.url"
            :target="
              effectiveUserPreferences.open_links_in_new_tab
                ? '_blank'
                : '_self'
            "
            rel="noopener noreferrer nofollow"
            >{{ postView.post.url }}</a
          >
        </p>
        <MarkdownContent
          v-if="postView.post.body"
          class="markdown"
          :source="postView.post.body"
          :sensitive="postView.post.nsfw || postView.community.nsfw"
        />
        <video
          v-if="
            videoSource &&
            effectiveUserPreferences.show_media &&
            !adultConsentRequired
          "
          controls
          :aria-label="postView.post.alt_text || postView.post.name"
          @loadstart="restoreMediaPreferences"
          @play="restoreMediaPreferences"
          @volumechange="saveMediaPreferences"
        >
          <source :src="videoSource" />
        </video>
        <audio
          v-else-if="
            audioSource &&
            effectiveUserPreferences.show_media &&
            !adultConsentRequired
          "
          controls
          :aria-label="postView.post.alt_text || postView.post.name"
          @loadstart="restoreMediaPreferences"
          @play="restoreMediaPreferences"
          @volumechange="saveMediaPreferences"
        >
          <source :src="audioSource" />
        </audio>
        <iframe
          v-else-if="
            iframeSource &&
            effectiveUserPreferences.show_media &&
            !adultConsentRequired
          "
          :src="iframeSource"
          :title="t('video_embed', { defaultValue: 'Embedded video' })"
          sandbox="allow-same-origin allow-scripts"
          allowfullscreen
          referrerpolicy="strict-origin-when-cross-origin"
        />
        <VarletImage
          v-if="
            postView.post.thumbnail_url && effectiveUserPreferences.show_media
          "
          class="post-image"
          :src="postView.post.thumbnail_url"
          :preview-src="postView.post.url"
          :alt="postView.post.alt_text || postView.post.name"
          :sensitive="postView.post.nsfw || postView.community.nsfw"
        />
      </div>
      <div class="actions">
        <template v-if="myUser">
          <RouterLink
            :to="{
              path: '/create_post',
              query: { crossPostId: postView.post.id },
            }"
          >
            <var-button type="default" :disabled="busy">
              {{ t("cross_post", { defaultValue: "Cross-post" }) }}
            </var-button>
          </RouterLink>
          <var-button type="default" :disabled="busy" @click="votePost(true)">{{
            t("upvote", { defaultValue: "Upvote" })
          }}</var-button>
          <var-button
            type="default"
            :disabled="busy"
            @click="votePost(false)"
            >{{ t("downvote", { defaultValue: "Downvote" }) }}</var-button
          >
          <var-button type="default" :disabled="busy" @click="savePost">{{
            postView.post_actions?.saved_at
              ? t("unsave", { defaultValue: "Unsave" })
              : t("save", { defaultValue: "Save" })
          }}</var-button>
          <var-button
            type="default"
            :disabled="busy"
            @click="
              postView.post_actions?.hidden_at
                ? hidePost(false)
                : hidePost(true)
            "
            >{{
              postView.post_actions?.hidden_at
                ? t("unhide", { defaultValue: "Unhide" })
                : t("hide", { defaultValue: "Hide" })
            }}</var-button
          >
          <var-button
            v-if="isPostOwner || postView.can_mod"
            type="default"
            @click="editingPost = !editingPost"
            >{{
              t(isPostOwner ? "edit" : "edit_as_mod", { defaultValue: "Edit" })
            }}</var-button
          >
          <var-button
            v-if="isPostOwner"
            type="danger"
            :disabled="busy"
            @click="deletePost"
            >{{ t("delete") }}</var-button
          >
          <var-button
            type="default"
            @click="reportTarget = reportTarget ? '' : 'post'"
            >{{ t("report") }}</var-button
          >
        </template>
        <RouterLink v-else to="/login">{{
          t("login", { defaultValue: "Log in" })
        }}</RouterLink>
      </div>
      <section
        v-if="postView.can_mod"
        class="moderation-actions"
        :aria-label="t('moderation', { defaultValue: 'Moderation' })"
      >
        <label class="field"
          >{{ t("reason", { defaultValue: "Reason" })
          }}<var-input v-model="moderationReason"
        /></label>
        <var-button
          type="default"
          :disabled="busy"
          @click="moderatePost('lock')"
          >{{
            postView.post.locked
              ? t("unlock", { defaultValue: "Unlock" })
              : t("lock", { defaultValue: "Lock" })
          }}
          {{ t("post") }}</var-button
        >
        <var-button
          type="default"
          :disabled="busy"
          @click="moderatePost('remove')"
          >{{
            postView.post.removed
              ? t("restore", { defaultValue: "Restore" })
              : t("remove")
          }}
          {{ t("post") }}</var-button
        >
        <var-button
          type="default"
          :disabled="busy"
          @click="moderatePost('feature-community')"
          >{{
            postView.post.featured_community
              ? t("unfeature", { defaultValue: "Unpin" })
              : t("feature", { defaultValue: "Pin" })
          }}
          {{ t("community") }}</var-button
        >
        <var-button
          v-if="myUser?.local_user_view.local_user?.admin"
          type="default"
          :disabled="busy"
          @click="moderatePost('feature-local')"
          >{{
            postView.post.featured_local
              ? t("unfeature", { defaultValue: "Unpin" })
              : t("feature", { defaultValue: "Pin" })
          }}
          {{ t("site", { defaultValue: "site" }) }}</var-button
        >
        <var-button
          type="default"
          :disabled="busy || !moderationReason.trim()"
          @click="warnPostCreator"
          >{{ t("warn_user", { defaultValue: "Warn author" }) }}</var-button
        >
        <var-button
          v-if="!postView.creator_is_moderator"
          type="default"
          :disabled="busy"
          @click="banPostCreator"
          >{{
            postView.creator_banned_from_community
              ? t("unban_from_community", {
                  defaultValue: "Unban from community",
                })
              : t("ban_from_community", { defaultValue: "Ban from community" })
          }}</var-button
        >
        <var-button
          v-if="myUser?.local_user_view.local_user?.admin"
          type="danger"
          :disabled="busy || !moderationReason.trim()"
          @click="purgePost"
          >{{ t("purge_post", { defaultValue: "Purge post" }) }}</var-button
        >
        <var-button
          v-if="
            myUser?.local_user_view.local_user?.admin &&
            !postView.creator_is_admin
          "
          type="default"
          :disabled="busy"
          @click="
            banPersonFromSite(postView.creator.id, postView.creator_banned)
          "
          >{{
            postView.creator_banned
              ? t("unban_from_site", { defaultValue: "Unban from site" })
              : t("ban_from_site", { defaultValue: "Ban from site" })
          }}</var-button
        >
      </section>
      <form v-if="editingPost" class="editor" @submit.prevent="savePostEdit">
        <template v-if="isPostOwner">
          <LocalizedTextField v-model="postName" label-key="title" />
          <LocalizedTextField v-model="postUrl" label-key="url" />
          <MarkdownEditor
            :key="`post-edit:${postView.post.id}`"
            v-model="postBody"
            :label="t('body', { defaultValue: 'Body' })"
            :context-key="`post:${postView.post.id}:edit`"
            emoji-enabled
            uploads-enabled
            :upload-disabled="
              discussion?.site?.site_view?.local_site?.image_upload_disabled ??
              false
            "
          />
          <LocalizedTextField v-model="postAltText" label-key="alt_text" />
          <LocalizedTextField
            v-model="postThumbnail"
            label-key="custom_thumbnail_url"
          />
          <LocalizedSelect
            v-if="siteLanguages.length"
            :label="t('language', { defaultValue: 'Language' })"
            :model-value="postLanguageId"
            :options="siteLanguages"
            @update:model-value="selectPostLanguage"
          />
          <label class="field"
            >{{
              t("scheduled_publish_time", {
                defaultValue: "Schedule publication",
              })
            }}<var-input
              v-model="postScheduledAt"
              placeholder="YYYY-MM-DDTHH:mm"
          /></label>
        </template>
        <label class="field">
          <var-checkbox v-model="postNsfw" />
          {{ t("nsfw", { defaultValue: "Adult content" }) }}
        </label>
        <LocalizedSelect
          v-if="availablePostTags.length"
          :label="t('tags', { defaultValue: 'Tags' })"
          :model-value="postTags"
          :options="availablePostTags"
          multiple
          @update:model-value="selectPostTags"
        />
        <var-button native-type="submit" type="primary" :disabled="busy">{{
          t("save")
        }}</var-button>
      </form>
      <form
        v-if="reportTarget === 'post'"
        class="editor"
        @submit.prevent="reportPost"
      >
        <label
          >{{ t("reason", { defaultValue: "Reason" })
          }}<var-input v-model="reportReason" textarea
        /></label>
        <var-button native-type="submit" type="primary" :disabled="busy">{{
          t("submit")
        }}</var-button>
      </form>
    </SpacedVarCard>

    <SpacedVarCard
      v-for="crossPost in discussion?.post.cross_posts ?? []"
      :key="crossPost.post.id"
      class="cross-post"
    >
      <template #title>{{
        t("cross_post", { defaultValue: "Also posted to" })
      }}</template>
      <RouterLink :to="`/post/${crossPost.post.id}`">{{
        crossPost.post.name
      }}</RouterLink>
      <span>
        ·
        <RouterLink :to="`/c/${crossPost.community.name}`">{{
          crossPost.community.title
        }}</RouterLink></span
      >
    </SpacedVarCard>

    <section class="comment-section" aria-labelledby="comments-title">
      <header class="comment-heading">
        <h2 id="comments-title">{{ t("comments") }} ({{ comments.length }})</h2>
        <LocalizedSelect
          :label="t('view', { defaultValue: 'View' })"
          :model-value="commentView"
          :options="commentViews"
          @update:model-value="setCommentView"
        />
        <LocalizedSelect
          :label="t('sort')"
          :model-value="value('sort', 'old')"
          :options="sortOptions"
          @update:model-value="setSort"
        />
      </header>
      <form
        v-if="myUser"
        class="editor reply-editor"
        @submit.prevent="createComment()"
      >
        <MarkdownEditor
          v-model="newComment"
          :label="t('add_comment', { defaultValue: 'Add a comment' })"
          :context-key="`comment:${postView.post.id}:new`"
          emoji-enabled
          uploads-enabled
          :upload-disabled="
            discussion?.site?.site_view?.local_site?.image_upload_disabled ??
            false
          "
        />
        <LocalizedSelect
          v-if="commentLanguages.length"
          :label="t('language', { defaultValue: 'Language' })"
          :model-value="newCommentLanguage"
          :options="commentLanguages"
          @update:model-value="selectNewCommentLanguage"
        />
        <var-button
          native-type="submit"
          type="primary"
          :disabled="busy || !newComment.trim()"
          >{{ t("reply") }}</var-button
        >
      </form>
      <SpacedVarCard v-else
        ><RouterLink to="/login">{{
          t("login_to_comment", {
            defaultValue: "Log in to join the discussion",
          })
        }}</RouterLink></SpacedVarCard
      >
      <CursorPagination
        :previous="discussion?.comments.prev_page"
        :next="discussion?.comments.next_page"
        @change="updateCursor"
      >
        <SpacedVarCard
          v-for="item in visibleComments"
          :id="`comment-${item.comment.id}`"
          :key="item.comment.id"
          class="comment-card"
          :class="{ focused: item.comment.id === focusCommentId }"
          :style="{
            '--depth':
              commentView === 'tree'
                ? Math.min(depth(item.comment.path), 7)
                : 0,
          }"
        >
          <header class="comment-meta">
            <RouterLink
              class="creator-avatar-link"
              :to="`/u/${item.creator.name}`"
              :aria-label="personIdentity(item.creator)"
            >
              <UserAvatar
                :src="item.creator.avatar ?? undefined"
                :text="item.creator.name.slice(0, 1)"
                size="small"
              />
            </RouterLink>
            <RouterLink :to="`/u/${item.creator.name}`">{{
              personIdentity(item.creator)
            }}</RouterLink>
            <span v-if="effectiveUserPreferences.show_scores">
              · {{ item.comment.score }}
              {{ t("points", { defaultValue: "points" }) }}
            </span>
            <VoteCounts
              :upvotes="item.comment.upvotes"
              :downvotes="item.comment.downvotes"
              :show-upvotes="effectiveUserPreferences.show_upvotes"
              :show-downvotes="shouldShowDownvotes(item.creator.id)"
            />
            <span v-if="item.comment.distinguished" class="badge">{{
              t("moderator", { defaultValue: "Moderator" })
            }}</span>
            <time :datetime="item.comment.published_at">{{
              formatDateTime(item.comment.published_at)
            }}</time>
            <var-button
              v-if="hasReplies(item)"
              type="default"
              text
              size="small"
              :aria-expanded="!collapsedComments.has(item.comment.id)"
              @click="toggleComment(item.comment.id)"
              >{{
                collapsedComments.has(item.comment.id)
                  ? t("expand", { defaultValue: "Expand replies" })
                  : t("collapse", { defaultValue: "Collapse replies" })
              }}</var-button
            >
            <var-button
              v-if="hasMoreReplies(item)"
              type="default"
              text
              size="small"
              :disabled="loadingReplies.has(item.comment.id)"
              @click="loadReplies(item)"
              >{{
                loadingReplies.has(item.comment.id)
                  ? t("loading")
                  : t("load_replies", { defaultValue: "Load replies" })
              }}</var-button
            >
            <RouterLink
              class="comment-permalink"
              :to="`/post/${item.comment.post_id}/${item.comment.id}`"
              >{{ t("permalink", { defaultValue: "Permalink" }) }}</RouterLink
            >
          </header>
          <div
            v-if="item.comment.deleted || item.comment.removed"
            class="removed-comment"
          >
            {{
              item.comment.deleted
                ? t("deleted", { defaultValue: "Comment deleted" })
                : t("removed", {
                    defaultValue: "Comment removed by a moderator",
                  })
            }}
          </div>
          <div
            v-else-if="isBotCommentCollapsed(item)"
            class="bot-comment-notice"
          >
            <var-button
              type="default"
              text
              @click="revealBotComment(item.comment.id)"
            >
              {{ t("show", { defaultValue: "Show bot comment" }) }}
            </var-button>
          </div>
          <MarkdownContent
            v-else-if="!item.comment.deleted && !item.comment.removed"
            :id="`comment-replies-${item.comment.id}`"
            class="markdown comment-content"
            :source="item.comment.content"
          />
          <div class="actions comment-actions" v-if="myUser">
            <VoteDetails kind="comment" :id="item.comment.id" />
            <var-button
              type="default"
              :disabled="busy"
              @click="voteComment(item, true)"
              >{{ t("upvote", { defaultValue: "Upvote" }) }}</var-button
            >
            <var-button
              type="default"
              :disabled="busy"
              @click="voteComment(item, false)"
              >{{ t("downvote", { defaultValue: "Downvote" }) }}</var-button
            >
            <var-button
              type="default"
              :disabled="busy"
              @click="saveComment(item)"
              >{{
                item.comment_actions?.saved_at
                  ? t("unsave", { defaultValue: "Unsave" })
                  : t("save", { defaultValue: "Save" })
              }}</var-button
            >
            <var-button
              type="default"
              @click="
                replyTo =
                  replyTo === item.comment.id ? undefined : item.comment.id
              "
              >{{ t("reply") }}</var-button
            >
            <var-button
              v-if="item.creator.id === myUser.local_user_view.person.id"
              type="default"
              @click="startEditComment(item)"
              >{{ t("edit") }}</var-button
            >
            <var-button
              v-if="item.creator.id === myUser.local_user_view.person.id"
              type="danger"
              :disabled="busy"
              @click="deleteComment(item)"
              >{{ t("delete") }}</var-button
            >
            <var-button
              type="default"
              @click="
                reportTarget =
                  reportTarget === `comment-${item.comment.id}`
                    ? ''
                    : `comment-${item.comment.id}`
              "
              >{{ t("report") }}</var-button
            >
          </div>
          <section
            v-if="item.can_mod"
            class="moderation-actions comment-moderation"
            :aria-label="t('moderation', { defaultValue: 'Moderation' })"
          >
            <label class="field"
              >{{ t("reason", { defaultValue: "Reason" })
              }}<var-input v-model="moderationReason"
            /></label>
            <var-button
              type="default"
              :disabled="busy"
              @click="moderateComment(item, 'lock')"
              >{{
                item.comment.locked
                  ? t("unlock", { defaultValue: "Unlock" })
                  : t("lock", { defaultValue: "Lock" })
              }}
              {{ t("comment") }}</var-button
            >
            <var-button
              type="default"
              :disabled="busy"
              @click="moderateComment(item, 'remove')"
              >{{
                item.comment.removed
                  ? t("restore", { defaultValue: "Restore" })
                  : t("remove")
              }}
              {{ t("comment") }}</var-button
            >
            <var-button
              type="default"
              :disabled="busy"
              @click="moderateComment(item, 'distinguish')"
              >{{
                item.comment.distinguished
                  ? t("undistinguish", {
                      defaultValue: "Remove moderator mark",
                    })
                  : t("distinguish", { defaultValue: "Distinguish" })
              }}</var-button
            >
            <var-button
              type="default"
              :disabled="busy || !moderationReason.trim()"
              @click="warnCommentCreator(item)"
              >{{ t("warn_user", { defaultValue: "Warn author" }) }}</var-button
            >
            <var-button
              v-if="!item.creator_is_moderator"
              type="default"
              :disabled="busy"
              @click="banCommentCreator(item)"
              >{{
                item.creator_banned_from_community
                  ? t("unban_from_community", {
                      defaultValue: "Unban from community",
                    })
                  : t("ban_from_community", {
                      defaultValue: "Ban from community",
                    })
              }}</var-button
            >
            <var-button
              v-if="myUser?.local_user_view.local_user?.admin"
              type="danger"
              :disabled="busy || !moderationReason.trim()"
              @click="purgeComment(item)"
              >{{
                t("purge_comment", { defaultValue: "Purge comment" })
              }}</var-button
            >
            <var-button
              v-if="
                myUser?.local_user_view.local_user?.admin &&
                !item.creator_is_admin
              "
              type="default"
              :disabled="busy"
              @click="banPersonFromSite(item.creator.id, item.creator_banned)"
              >{{
                item.creator_banned
                  ? t("unban_from_site", { defaultValue: "Unban from site" })
                  : t("ban_from_site", { defaultValue: "Ban from site" })
              }}</var-button
            >
          </section>
          <form
            v-if="replyTo === item.comment.id"
            class="editor"
            @submit.prevent="createComment(item.comment.id)"
          >
            <MarkdownEditor
              v-model="replyText"
              :label="t('reply')"
              :context-key="`comment:${postView.post.id}:reply:${item.comment.id}`"
              emoji-enabled
              uploads-enabled
              :upload-disabled="
                discussion?.site?.site_view?.local_site
                  ?.image_upload_disabled ?? false
              "
            />
            <var-button
              native-type="submit"
              type="primary"
              :disabled="busy || !replyText.trim()"
              >{{ t("submit") }}</var-button
            >
          </form>
          <form
            v-if="editingComment === item.comment.id"
            class="editor"
            @submit.prevent="saveCommentEdit(item)"
          >
            <MarkdownEditor
              :key="`comment-edit:${item.comment.id}`"
              v-model="editedComment"
              :label="t('edit_comment', { defaultValue: 'Edit comment' })"
              :context-key="`comment:${item.comment.id}:edit`"
              emoji-enabled
              uploads-enabled
              :upload-disabled="
                discussion?.site?.site_view?.local_site
                  ?.image_upload_disabled ?? false
              "
            />
            <LocalizedSelect
              v-if="commentLanguages.length"
              :label="t('language', { defaultValue: 'Language' })"
              :model-value="editedCommentLanguage"
              :options="commentLanguages"
              @update:model-value="selectEditedCommentLanguage"
            />
            <var-button native-type="submit" type="primary" :disabled="busy">{{
              t("save")
            }}</var-button>
          </form>
          <form
            v-if="reportTarget === `comment-${item.comment.id}`"
            class="editor"
            @submit.prevent="reportComment(item)"
          >
            <label
              >{{ t("reason", { defaultValue: "Reason" })
              }}<var-input v-model="reportReason" textarea
            /></label>
            <var-button native-type="submit" type="primary" :disabled="busy">{{
              t("submit")
            }}</var-button>
          </form>
        </SpacedVarCard>
        <SpacedVarCard v-if="!comments.length"
          ><p>
            {{ t("no_comments", { defaultValue: "No comments yet." }) }}
          </p></SpacedVarCard
        >
      </CursorPagination>
    </section>
    <p v-if="error" role="alert" class="error-banner">{{ error }}</p>
  </section>
  <SpacedVarCard v-else
    ><h1>
      {{ t("post_not_found", { defaultValue: "Post not found" }) }}
    </h1></SpacedVarCard
  >
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import type {
  CommentView,
  CommentSortType,
  GetPostResponse,
  GetSiteResponse,
  MyUserInfo,
  PagedResponse,
} from "lemmy-js-client";
import { RouterLink, useRouter } from "vue-router";
import CursorPagination from "../components/CursorPagination.vue";
import MarkdownEditor from "../components/MarkdownEditor.vue";
import NotificationSettings from "../components/NotificationSettings.vue";
import VoteDetails from "../components/VoteDetails.vue";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import LocalizedTextField from "../components/LocalizedTextField.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { lemmyApi, requestError } from "../services/api";
import MarkdownContent from "../components/MarkdownContent.vue";
import VoteCounts from "../components/VoteCounts.vue";
import VarletImage from "../components/VarletImage.vue";
import { personIdentity } from "../services/person";
import { getPreference, setPreference } from "../services/preferences";
import {
  effectiveUserPreferences,
  shouldShowDownvotes,
} from "../services/session";
import { adultConsentRequired } from "../services/consent";
import { isAudio, isVideo } from "../services/media";
import { confirmWithVarlet } from "../services/confirmation";

type DiscussionData = {
  post: GetPostResponse;
  comments: PagedResponse<CommentView>;
  myUser?: MyUserInfo;
  site?: GetSiteResponse;
  focusCommentId?: number;
};
const { route, data, updateQuery, updateCursor } =
  useRouteData<DiscussionData>();
const router = useRouter();
const { formatDateTime, t } = useLocalization();
const refreshed = ref<DiscussionData>();
const discussion = computed(() => refreshed.value ?? data.value);
const postView = computed(() => discussion.value?.post.post_view);
const videoSource = computed(() => {
  const post = postView.value?.post;
  if (!post) return undefined;
  if (post.embed_video_url && isVideo(post.embed_video_url))
    return post.embed_video_url;
  return post.url && isVideo(post.url) ? post.url : undefined;
});
const audioSource = computed(() => {
  const post = postView.value?.post;
  if (!post) return undefined;
  if (post.embed_video_url && isAudio(post.embed_video_url))
    return post.embed_video_url;
  return post.url && isAudio(post.url) ? post.url : undefined;
});
const iframeSource = computed(() => {
  const source = postView.value?.post.embed_video_url;
  return source && !isVideo(source) && !isAudio(source) ? source : undefined;
});
const comments = computed(() => discussion.value?.comments.items ?? []);
const commentView = computed(() =>
  route.query.view === "Flat" || route.query.view === "flat" ? "flat" : "tree",
);
const commentViews = ["tree", "flat"].map(value => ({
  label: t(value, { defaultValue: value }),
  value,
}));
const commentLanguages = computed(
  () =>
    discussion.value?.site?.all_languages.map(language => ({
      label: language.name,
      value: language.id,
    })) ?? [],
);
const collapsedComments = ref(new Set<number>());
const expandedBotComments = ref(new Set<number>());
const visibleComments = computed(() =>
  comments.value.filter(
    item =>
      (effectiveUserPreferences.value.show_bot_accounts ||
        !item.creator.bot_account) &&
      !comments.value.some(
        parent =>
          collapsedComments.value.has(parent.comment.id) &&
          item.comment.path.startsWith(`${parent.comment.path}.`),
      ),
  ),
);
function isBotCommentCollapsed(item: CommentView) {
  return (
    item.creator.bot_account &&
    effectiveUserPreferences.value.collapse_bot_comments &&
    !expandedBotComments.value.has(item.comment.id)
  );
}
function revealBotComment(commentId: number) {
  expandedBotComments.value = new Set(expandedBotComments.value).add(commentId);
}
const myUser = computed(() => discussion.value?.myUser);
const focusCommentId = computed(() => discussion.value?.focusCommentId);
const busy = ref(false);
const error = ref("");
const showSensitive = ref(false);
const editingPost = ref(false);
const postName = ref("");
const postUrl = ref("");
const postBody = ref("");
const postAltText = ref("");
const postThumbnail = ref("");
const postNsfw = ref(false);
const postLanguageId = ref<number | string>("");
const postScheduledAt = ref("");
const postTags = ref<number[]>([]);
const siteLanguages = computed(
  () =>
    discussion.value?.site?.all_languages.map(language => ({
      label: language.name,
      value: language.id,
    })) ?? [],
);
const availablePostTags = computed(() =>
  (discussion.value?.post?.community_view?.tags ?? []).map(tag => ({
    label: tag.display_name || tag.name,
    value: tag.id,
  })),
);
const newComment = ref("");
const replyText = ref("");
const replyTo = ref<number>();
const editingComment = ref<number>();
const editedComment = ref("");
const newCommentLanguage = ref<number | string>(0);
const editedCommentLanguage = ref<number | string>(0);
const loadingReplies = ref(new Set<number>());
const reportTarget = ref("");
const reportReason = ref("");
const moderationReason = ref("");
const isPostOwner = computed(
  () => postView.value?.creator.id === myUser.value?.local_user_view.person.id,
);
const sortOptions = ["hot", "top", "new", "old", "controversial"].map(
  value => ({ label: t(value, { defaultValue: value }), value }),
);
watch(
  postView,
  post => {
    if (!post) return;
    postName.value = post.post.name;
    postUrl.value = post.post.url ?? "";
    postBody.value = post.post.body ?? "";
    postAltText.value = post.post.alt_text ?? "";
    postThumbnail.value = post.post.thumbnail_url ?? "";
    postNsfw.value = post.post.nsfw;
    postLanguageId.value = post.post.language_id;
    postScheduledAt.value = post.post.scheduled_publish_time_at
      ? new Date(post.post.scheduled_publish_time_at).toISOString().slice(0, 16)
      : "";
    postTags.value = (post.tags ?? []).map(tag => tag.id);
  },
  { immediate: true },
);
watch(
  focusCommentId,
  async id => {
    if (!id) return;
    await nextTick();
    document
      .getElementById(`comment-${id}`)
      ?.scrollIntoView({ block: "center" });
  },
  { immediate: true, flush: "post" },
);
function value(key: string, fallback: string) {
  const current = route.query[key];
  return typeof current === "string" ? current : fallback;
}
function depth(path: string) {
  return Math.max(0, path.split(".").length - 2);
}
function hasReplies(item: CommentView) {
  return comments.value.some(
    other =>
      other.comment.id !== item.comment.id &&
      other.comment.path.startsWith(`${item.comment.path}.`),
  );
}
function toggleComment(id: number) {
  const next = new Set(collapsedComments.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  collapsedComments.value = next;
}
function setSort(value: string | number | Array<string | number>) {
  if (typeof value !== "string") return;
  const treeOnlySort = !["new", "old"].includes(value);
  void updateQuery({
    sort: value,
    ...(commentView.value === "flat" && treeOnlySort
      ? { view: undefined }
      : {}),
  });
}
function setCommentView(value: string | number | Array<string | number>) {
  if (typeof value !== "string") return;
  const query: Record<string, string | undefined> = {
    view: value === "tree" ? undefined : "Flat",
  };
  if (value === "flat" && !["new", "old"].includes(String(route.query.sort)))
    query.sort = "new";
  void updateQuery(query);
}
function selectNewCommentLanguage(
  value: string | number | Array<string | number>,
) {
  if (typeof value === "string" || typeof value === "number")
    newCommentLanguage.value = value;
}
function selectEditedCommentLanguage(
  value: string | number | Array<string | number>,
) {
  if (typeof value === "string" || typeof value === "number")
    editedCommentLanguage.value = value;
}
function hasMoreReplies(item: CommentView) {
  const current = comments.value.filter(comment =>
    comment.comment.path.startsWith(`${item.comment.path}.`),
  ).length;
  return (item.comment.child_count ?? 0) > current;
}
async function loadReplies(item: CommentView) {
  const loading = new Set(loadingReplies.value).add(item.comment.id);
  loadingReplies.value = loading;
  error.value = "";
  try {
    const result = await lemmyApi.getComments({
      post_id: item.comment.post_id,
      parent_id: item.comment.id,
      max_depth: 8,
      sort: value("sort", "old") as CommentSortType,
      type_: "all",
    });
    if (result.state !== "success") throw requestError(result);
    const merged = new Map(
      comments.value.map(comment => [comment.comment.id, comment]),
    );
    for (const comment of result.data.items)
      merged.set(comment.comment.id, comment);
    if (refreshed.value)
      refreshed.value = {
        ...refreshed.value,
        comments: { ...refreshed.value.comments, items: [...merged.values()] },
      };
    else if (data.value)
      refreshed.value = {
        ...data.value,
        comments: { ...data.value.comments, items: [...merged.values()] },
      };
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to load replies." });
  } finally {
    const next = new Set(loadingReplies.value);
    next.delete(item.comment.id);
    loadingReplies.value = next;
  }
}
function selectPostLanguage(value: string | number | Array<string | number>) {
  if (typeof value === "string" || typeof value === "number")
    postLanguageId.value = value;
}
function selectPostTags(value: string | number | Array<string | number>) {
  postTags.value = (Array.isArray(value) ? value : [value]).map(Number);
}
function restoreMediaPreferences(event: Event) {
  const media = event.currentTarget as HTMLMediaElement;
  const volume = Number(getPreference("video_volume_level", "0"));
  const muted = getPreference("video_muted", "true") !== "false";
  media.volume = Math.min(1, Math.max(0, volume));
  media.muted = muted;
}
function saveMediaPreferences(event: Event) {
  const media = event.currentTarget as HTMLMediaElement;
  setPreference("video_muted", String(media.muted));
  setPreference("video_volume_level", String(media.volume));
}
async function action<T extends { state: string; err?: Error }>(
  request: Promise<T>,
) {
  const result = await request;
  if (result.state !== "success") throw requestError(result);
}
async function run(callback: () => Promise<void>) {
  busy.value = true;
  error.value = "";
  try {
    await callback();
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to complete the action.",
          });
  } finally {
    busy.value = false;
  }
}
async function votePost(up: boolean) {
  if (!postView.value) return;
  await run(async () => {
    const actions = postView.value!.post_actions;
    const is_upvote =
      actions?.voted_at && actions.vote_is_upvote === up ? undefined : up;
    await action(
      lemmyApi.likePost({ post_id: postView.value!.post.id, is_upvote }),
    );
    await reload();
  });
}
async function savePost() {
  if (!postView.value) return;
  await run(async () => {
    await action(
      lemmyApi.savePost({
        post_id: postView.value!.post.id,
        save: !postView.value!.post_actions?.saved_at,
      }),
    );
    await reload();
  });
}
async function hidePost(hide: boolean) {
  if (!postView.value) return;
  await run(async () => {
    await action(lemmyApi.hidePost({ post_id: postView.value!.post.id, hide }));
    await reload();
  });
}
async function savePostEdit() {
  if (!postView.value) return;
  await run(async () => {
    if (isPostOwner.value) {
      await action(
        lemmyApi.editPost({
          post_id: postView.value!.post.id,
          name: postName.value,
          url: postUrl.value || undefined,
          body: postBody.value || undefined,
          alt_text: postAltText.value || undefined,
          custom_thumbnail: postThumbnail.value || undefined,
          nsfw: postNsfw.value,
          language_id:
            postLanguageId.value === ""
              ? undefined
              : Number(postLanguageId.value),
          scheduled_publish_time_at: postScheduledAt.value
            ? Math.floor(new Date(postScheduledAt.value).getTime() / 1000)
            : undefined,
          tags: postTags.value,
        }),
      );
    } else {
      await action(
        lemmyApi.modEditPost({
          post_id: postView.value!.post.id,
          nsfw: postNsfw.value,
          tags: postTags.value,
        }),
      );
    }
    editingPost.value = false;
    postBody.value = "";
    await reload();
  });
}
async function deletePost() {
  if (
    !postView.value ||
    !(await confirmWithVarlet(
      t("confirm_delete", { defaultValue: "Delete this post?" }),
      t("confirm", { defaultValue: "Confirm" }),
      t("cancel", { defaultValue: "Cancel" }),
    ))
  )
    return;
  await run(async () => {
    await action(
      lemmyApi.deletePost({ post_id: postView.value!.post.id, deleted: true }),
    );
    await reload();
  });
}
async function purgePost() {
  if (
    !postView.value ||
    !myUser.value?.local_user_view.local_user.admin ||
    !moderationReason.value.trim()
  )
    return;
  if (
    !(await confirmWithVarlet(
      t("purge_post_confirm", {
        defaultValue: "Permanently purge this post and its comments?",
      }),
      t("purge", { defaultValue: "Purge" }),
      t("cancel", { defaultValue: "Cancel" }),
    ))
  )
    return;
  await run(async () => {
    await action(
      lemmyApi.purgePost({
        post_id: postView.value!.post.id,
        reason: moderationReason.value.trim(),
      }),
    );
    await router.replace(`/c/${postView.value!.community.name}`);
  });
}
async function moderatePost(
  kind: "lock" | "remove" | "feature-community" | "feature-local",
) {
  if (!postView.value) return;
  await run(async () => {
    const post = postView.value!.post;
    if (kind === "lock")
      await action(
        lemmyApi.lockPost({
          post_id: post.id,
          locked: !post.locked,
          reason: moderationReason.value,
        }),
      );
    else if (kind === "remove")
      await action(
        lemmyApi.removePost({
          post_id: post.id,
          removed: !post.removed,
          reason: moderationReason.value,
        }),
      );
    else {
      const local = kind === "feature-local";
      await action(
        lemmyApi.featurePost({
          post_id: post.id,
          featured: local ? !post.featured_local : !post.featured_community,
          feature_type: local ? "local" : "community",
        }),
      );
    }
    await reload();
  });
}
async function warnPostCreator() {
  if (!postView.value || !moderationReason.value.trim()) return;
  await run(async () => {
    await action(
      lemmyApi.warnPost({
        post_id: postView.value!.post.id,
        reason: moderationReason.value.trim(),
      }),
    );
  });
}
async function banPostCreator() {
  if (!postView.value) return;
  const banned = !postView.value.creator_banned_from_community;
  if (
    !(await confirmWithVarlet(
      t(
        banned ? "confirm_ban_from_community" : "confirm_unban_from_community",
        {
          defaultValue: banned
            ? "Ban this author from the community?"
            : "Unban this author from the community?",
        },
      ),
      t("confirm", { defaultValue: "Confirm" }),
      t("cancel", { defaultValue: "Cancel" }),
    ))
  )
    return;
  await run(async () => {
    await action(
      lemmyApi.banFromCommunity({
        community_id: postView.value!.community.id,
        person_id: postView.value!.creator.id,
        ban: banned,
        reason: moderationReason.value.trim(),
      }),
    );
    await reload();
  });
}
async function warnCommentCreator(item: CommentView) {
  if (!moderationReason.value.trim()) return;
  await run(async () => {
    await action(
      lemmyApi.warnComment({
        comment_id: item.comment.id,
        reason: moderationReason.value.trim(),
      }),
    );
  });
}
async function banCommentCreator(item: CommentView) {
  const banned = !item.creator_banned_from_community;
  if (
    !(await confirmWithVarlet(
      t(
        banned ? "confirm_ban_from_community" : "confirm_unban_from_community",
        {
          defaultValue: banned
            ? "Ban this author from the community?"
            : "Unban this author from the community?",
        },
      ),
      t("confirm", { defaultValue: "Confirm" }),
      t("cancel", { defaultValue: "Cancel" }),
    ))
  )
    return;
  await run(async () => {
    await action(
      lemmyApi.banFromCommunity({
        community_id: item.community.id,
        person_id: item.creator.id,
        ban: banned,
        reason: moderationReason.value.trim(),
      }),
    );
    await reload();
  });
}
async function banPersonFromSite(personId: number, currentlyBanned: boolean) {
  const banned = !currentlyBanned;
  if (
    !(await confirmWithVarlet(
      t(banned ? "confirm_ban_from_site" : "confirm_unban_from_site", {
        defaultValue: banned
          ? "Ban this author from the site?"
          : "Unban this author from the site?",
      }),
      t("confirm", { defaultValue: "Confirm" }),
      t("cancel", { defaultValue: "Cancel" }),
    ))
  )
    return;
  await run(async () => {
    await action(
      lemmyApi.banPerson({
        person_id: personId,
        ban: banned,
        reason: moderationReason.value.trim(),
      }),
    );
    await reload();
  });
}
async function reportPost() {
  if (!postView.value) return;
  await run(async () => {
    await action(
      lemmyApi.createPostReport({
        post_id: postView.value!.post.id,
        reason: reportReason.value,
      }),
    );
    reportTarget.value = "";
    reportReason.value = "";
  });
}
async function createComment(parentId?: number) {
  if (!postView.value) return;
  const content = parentId ? replyText.value : newComment.value;
  await run(async () => {
    await action(
      lemmyApi.createComment({
        post_id: postView.value!.post.id,
        parent_id: parentId,
        content,
        ...(newCommentLanguage.value
          ? { language_id: Number(newCommentLanguage.value) }
          : {}),
      }),
    );
    newComment.value = "";
    replyText.value = "";
    replyTo.value = undefined;
    await reload();
  });
}
async function voteComment(item: CommentView, up: boolean) {
  await run(async () => {
    const actions = item.comment_actions;
    const is_upvote =
      actions?.voted_at && actions.vote_is_upvote === up ? undefined : up;
    await action(
      lemmyApi.likeComment({ comment_id: item.comment.id, is_upvote }),
    );
    await reload();
  });
}
async function saveComment(item: CommentView) {
  await run(async () => {
    await action(
      lemmyApi.saveComment({
        comment_id: item.comment.id,
        save: !item.comment_actions?.saved_at,
      }),
    );
    await reload();
  });
}
function startEditComment(item: CommentView) {
  editingComment.value = item.comment.id;
  editedComment.value = item.comment.content;
  editedCommentLanguage.value = item.comment.language_id;
}
async function saveCommentEdit(item: CommentView) {
  await run(async () => {
    await action(
      lemmyApi.editComment({
        comment_id: item.comment.id,
        content: editedComment.value,
        ...(editedCommentLanguage.value
          ? { language_id: Number(editedCommentLanguage.value) }
          : {}),
      }),
    );
    editingComment.value = undefined;
    editedComment.value = "";
    await reload();
  });
}
async function deleteComment(item: CommentView) {
  if (
    !(await confirmWithVarlet(
      t("confirm_delete_comment", { defaultValue: "Delete this comment?" }),
      t("confirm", { defaultValue: "Confirm" }),
      t("cancel", { defaultValue: "Cancel" }),
    ))
  )
    return;
  await run(async () => {
    await action(
      lemmyApi.deleteComment({ comment_id: item.comment.id, deleted: true }),
    );
    await reload();
  });
}
async function purgeComment(item: CommentView) {
  if (
    !myUser.value?.local_user_view.local_user.admin ||
    !moderationReason.value.trim()
  )
    return;
  if (
    !(await confirmWithVarlet(
      t("purge_comment_confirm", {
        defaultValue: "Permanently purge this comment?",
      }),
      t("purge", { defaultValue: "Purge" }),
      t("cancel", { defaultValue: "Cancel" }),
    ))
  )
    return;
  await run(async () => {
    await action(
      lemmyApi.purgeComment({
        comment_id: item.comment.id,
        reason: moderationReason.value.trim(),
      }),
    );
    await reload();
  });
}
async function moderateComment(
  item: CommentView,
  kind: "lock" | "remove" | "distinguish",
) {
  await run(async () => {
    if (kind === "lock")
      await action(
        lemmyApi.lockComment({
          comment_id: item.comment.id,
          locked: !item.comment.locked,
          reason: moderationReason.value,
        }),
      );
    else if (kind === "remove")
      await action(
        lemmyApi.removeComment({
          comment_id: item.comment.id,
          removed: !item.comment.removed,
          reason: moderationReason.value,
        }),
      );
    else
      await action(
        lemmyApi.distinguishComment({
          comment_id: item.comment.id,
          distinguished: !item.comment.distinguished,
        }),
      );
    await reload();
  });
}
async function reportComment(item: CommentView) {
  await run(async () => {
    await action(
      lemmyApi.createCommentReport({
        comment_id: item.comment.id,
        reason: reportReason.value,
      }),
    );
    reportTarget.value = "";
    reportReason.value = "";
  });
}
async function reload() {
  if (route.meta.load)
    refreshed.value = (await route.meta.load(route)) as DiscussionData;
}
</script>

<style scoped>
.discussion {
  display: grid;
  gap: 1.25rem;
  max-width: 76rem;
  margin: 0 auto;
}
.eyebrow,
.byline {
  margin: 0;
  color: var(--color-on-surface-variant);
}
.byline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.creator-avatar-link {
  display: inline-flex;
  flex: 0 0 auto;
  text-decoration: none;
}
h1 {
  margin: 0.3rem 0;
}
.post-body {
  --card-padding: 1rem;
  --card-content-padding: 0;
  --card-content-margin: 0;
}
.markdown :deep(img),
.post-image {
  max-width: min(100%, 48rem);
  max-height: 40rem;
  object-fit: contain;
}
.markdown :deep(video) {
  max-width: 100%;
}
.markdown :deep(pre) {
  overflow: auto;
  padding: 1rem;
  background: var(--color-surface-container-high);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1rem;
}
.moderation-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 0.5rem;
  padding: 0.75rem;
  margin-top: 1rem;
  background: var(--color-surface-container-low);
  border-radius: 8px;
}
.moderation-actions .field {
  display: grid;
  flex: 1 1 14rem;
  gap: 0.4rem;
}
.comment-moderation {
  margin-inline-start: min(calc(var(--depth) * 1rem), 7rem);
}
.editor {
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
  margin-top: 1rem;
  background: var(--color-surface-container-low);
  border-radius: 12px;
}
.editor label {
  display: grid;
  gap: 0.4rem;
}
.cross-post {
  margin-top: -0.5rem;
}
.comment-section {
  display: grid;
  gap: 1rem;
}
.comment-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 1rem;
}
.comment-heading h2 {
  margin: 0;
}
.comment-card {
  margin-inline-start: min(calc(var(--depth) * 1rem), 7rem);
  border-inline-start: 2px solid var(--color-outline-variant);
  --card-padding: 1rem;
  --card-border-radius: 0 0.75rem 0.75rem 0;
  --card-content-padding: 0;
  --card-content-margin: 0;
}
.comment-card.focused {
  outline: 2px solid var(--color-primary);
}
.comment-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}
.comment-content {
  overflow-wrap: anywhere;
}
.badge {
  color: var(--color-primary);
}
.error-banner {
  color: var(--color-danger);
}
@media (max-width: 40rem) {
  .comment-card {
    margin-inline-start: min(calc(var(--depth) * 0.35rem), 2rem);
  }
}
</style>
