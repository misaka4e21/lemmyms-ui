<template>
  <span role="status">{{ t("loading") }}</span>
</template>
<script setup lang="ts">
import { onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useLocalization } from "../composables/useLocalization";
import { openPostComposer } from "../services/postComposer";
const router = useRouter();
const route = useRoute();
const { t } = useLocalization();
onMounted(async () => {
  const query: Record<string, string> = {};
  for (const key of ["communityId", "crossPostId"]) {
    if (typeof route.query[key] === "string") query[key] = route.query[key];
  }
  await router.replace("/");
  await openPostComposer(router, query);
});
</script>
