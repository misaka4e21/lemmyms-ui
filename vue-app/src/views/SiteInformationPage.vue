<template>
  <section class="site-page" aria-labelledby="page-title">
    <h1 id="page-title" tabindex="-1">
      {{ t("site_information", { defaultValue: "Site information" }) }}
    </h1>
    <SiteInformation
      v-if="data?.site"
      :site="data.site"
      :my-user="data.myUser"
    />
  </section>
</template>

<script setup lang="ts">
import type { GetSiteResponse, MyUserInfo } from "lemmy-js-client";
import SiteInformation from "../components/SiteInformation.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";

const { t } = useLocalization();
const { data } = useRouteData<{ site: GetSiteResponse; myUser?: MyUserInfo }>();
</script>

<style scoped>
.site-page {
  display: grid;
  gap: 1rem;
  max-width: 64rem;
  margin: 0 auto;
}
</style>
