<template>
  <section
    class="installation-panel"
    aria-labelledby="installation-media-heading"
  >
    <SpacedVarCard class="installation-card">
      <template #title>
        <div class="installation-card-header">
          <h2 id="installation-media-heading" class="type-title">
            {{
              t("installation_media_cleanup", {
                defaultValue: "Media deletion queue",
              })
            }}
          </h2>
          <div class="installation-actions">
            <var-button
              type="default"
              size="small"
              :disabled="loading || busy"
              @click="refresh"
            >
              {{ t("refresh", { defaultValue: "Refresh" }) }}
            </var-button>
            <var-button
              type="primary"
              size="small"
              :disabled="busy || !selectedIds.length"
              @click="retrySelected"
            >
              {{
                t("installation_retry_selected", {
                  count: selectedIds.length,
                  defaultValue: `Retry selected (${selectedIds.length})`,
                })
              }}
            </var-button>
            <var-button
              type="danger"
              size="small"
              :disabled="busy || !rows.length"
              @click="retryAll"
            >
              {{
                t("installation_retry_all", {
                  defaultValue: "Retry all pending",
                })
              }}
            </var-button>
          </div>
        </div>
      </template>

      <p v-if="error" class="installation-error" role="alert">{{ error }}</p>
      <p v-if="notice" class="installation-success" role="status">
        {{ notice }}
      </p>
      <p v-if="loading && !hasLoaded" role="status">
        {{
          t("installation_loading_media", {
            defaultValue: "Loading media deletion queue…",
          })
        }}
      </p>
      <p v-else-if="loading" role="status">
        {{ t("loading") }}
      </p>
      <ul v-if="rows.length" class="installation-list">
        <li
          v-for="item in rows"
          :key="item.media_id"
          class="installation-list-item"
          :data-media-id="item.media_id"
        >
          <div class="installation-checkbox-cell">
            <var-checkbox
              :model-value="isSelected(item.media_id)"
              :disabled="busy"
              :aria-label="
                t('installation_select_media', {
                  id: item.media_id,
                  defaultValue: `Select media ${item.media_id}`,
                })
              "
              @update:model-value="
                value => toggleSelection(item.media_id, Boolean(value))
              "
            />
          </div>
          <div class="installation-item-main">
            <strong>{{ item.alias }}</strong>
            <span class="installation-meta">
              <span>
                {{
                  t("installation_media_id", {
                    id: item.media_id,
                    defaultValue: `Media ID: ${item.media_id}`,
                  })
                }}
              </span>
              <span>{{ item.content_type }}</span>
              <span>{{ item.width }}×{{ item.height }}</span>
              <span>
                {{
                  t("installation_media_size", {
                    size: item.size_bytes,
                    defaultValue: `${item.size_bytes} bytes`,
                  })
                }}
              </span>
              <span>
                {{
                  t("installation_media_hash", {
                    hash: item.content_hash,
                    defaultValue: `Hash: ${item.content_hash}`,
                  })
                }}
              </span>
            </span>
            <div class="installation-meta">
              <span>
                {{
                  t("installation_media_queued_at", {
                    date: formatDateTime(item.queued_at),
                    defaultValue: `Queued: ${formatDateTime(item.queued_at)}`,
                  })
                }}
              </span>
              <span>
                {{
                  t("installation_media_attempts", {
                    count: item.attempts,
                    defaultValue: `Attempts: ${item.attempts}`,
                  })
                }}
              </span>
              <span>
                {{
                  item.last_attempt_at
                    ? t("installation_media_last_attempt", {
                        date: formatDateTime(item.last_attempt_at),
                        defaultValue: `Last attempt: ${formatDateTime(item.last_attempt_at)}`,
                      })
                    : t("installation_media_never_attempted", {
                        defaultValue: "Never attempted",
                      })
                }}
              </span>
            </div>
            <span v-if="item.last_error">
              {{
                t("installation_media_last_error", {
                  error: item.last_error,
                  defaultValue: `Last error: ${item.last_error}`,
                })
              }}
            </span>
          </div>
        </li>
      </ul>
      <p v-else-if="hasLoaded" class="installation-empty">
        {{
          t("installation_no_media_deletions", {
            defaultValue: "No pending media deletions.",
          })
        }}
      </p>
      <CursorPagination
        :previous="page?.prev_page"
        :next="page?.next_page"
        @change="loadPage"
      />
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import type { PagedResponse } from "lemmy-js-client";

import CursorPagination from "../CursorPagination.vue";
import SpacedVarCard from "../SpacedVarCard.vue";
import { useLocalization } from "../../composables/useLocalization";
import { confirmWithVarlet } from "../../services/confirmation";
import {
  listInstallationMediaDeletionQueue,
  retryInstallationMediaDeletion,
  type InstallationMediaDeletionView,
  type InstallationMediaRetryResponse,
} from "../../services/installationAdmin";

const { formatDateTime, t } = useLocalization();
const page = ref<PagedResponse<InstallationMediaDeletionView>>();
const selectedIds = ref<number[]>([]);
const loading = ref(false);
const busy = ref(false);
const hasLoaded = ref(false);
const error = ref("");
const notice = ref("");
const currentCursor = ref<string>();
let loadSequence = 0;

const rows = computed(() => page.value?.items ?? []);

function failureMessage(cause: unknown, fallback: string) {
  return cause instanceof Error && cause.message ? cause.message : fallback;
}

function isSelected(id: number) {
  return selectedIds.value.includes(id);
}

function toggleSelection(id: number, checked: boolean) {
  if (busy.value) return;
  selectedIds.value = checked
    ? Array.from(new Set([...selectedIds.value, id]))
    : selectedIds.value.filter(value => value !== id);
}

async function loadPage(cursor?: string) {
  const sequence = ++loadSequence;
  loading.value = true;
  error.value = "";
  try {
    const result = await listInstallationMediaDeletionQueue({
      page_cursor: cursor,
      limit: 20,
    });
    if (sequence !== loadSequence) return;
    if (!result || !Array.isArray(result.items)) {
      throw new Error(
        t("installation_invalid_media_queue", {
          defaultValue: "The backend returned an invalid media queue.",
        }),
      );
    }
    if (cursor !== currentCursor.value) selectedIds.value = [];
    page.value = result;
    currentCursor.value = cursor;
    hasLoaded.value = true;
  } catch (cause) {
    if (sequence !== loadSequence) return;
    error.value = failureMessage(
      cause,
      t("installation_media_load_failed", {
        defaultValue: "Unable to load the media deletion queue.",
      }),
    );
  } finally {
    if (sequence === loadSequence) loading.value = false;
  }
}

function refresh() {
  void loadPage(currentCursor.value);
}

function retryCounts(result: InstallationMediaRetryResponse) {
  return t("installation_media_retry_result", {
    attempted: result.attempted,
    deleted: result.deleted,
    failed: result.failed,
    remaining: result.remaining,
    defaultValue: `Retry finished. Attempted: ${result.attempted}, deleted: ${result.deleted}, failed: ${result.failed}, remaining: ${result.remaining}.`,
  });
}

async function submitRetry(request: { media_ids?: number[] }) {
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const result = await retryInstallationMediaDeletion(request);
    selectedIds.value = [];
    await loadPage(undefined);
    notice.value = retryCounts(result);
  } catch (cause) {
    error.value = failureMessage(
      cause,
      t("installation_media_retry_failed", {
        defaultValue: "Unable to retry media deletion.",
      }),
    );
  } finally {
    busy.value = false;
  }
}

async function retrySelected() {
  if (busy.value || !selectedIds.value.length) return;
  const ids = [...selectedIds.value];
  const confirmed = await confirmWithVarlet(
    t("installation_media_retry_selected_confirm", {
      count: ids.length,
      defaultValue: `Retry deletion for ${ids.length} selected media item(s)?`,
    }),
    t("retry", { defaultValue: "Retry" }),
    t("cancel"),
  );
  if (!confirmed) return;
  await submitRetry({ media_ids: ids });
}

async function retryAll() {
  if (busy.value || !rows.value.length) return;
  const confirmed = await confirmWithVarlet(
    t("installation_media_retry_all_confirm", {
      defaultValue:
        "Retry all pending media deletions? Queued media with no remaining references may be deleted.",
    }),
    t("retry", { defaultValue: "Retry" }),
    t("cancel"),
  );
  if (!confirmed) return;
  await submitRetry({});
}

onMounted(() => void loadPage());
onBeforeUnmount(() => {
  loadSequence += 1;
});
</script>
