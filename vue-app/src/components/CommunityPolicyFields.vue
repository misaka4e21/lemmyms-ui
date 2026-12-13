<template>
  <fieldset class="policy-fields">
    <legend>{{ t("community_policy") }}</legend>
    <LocalizedSelect
      :model-value="policy.access_policy"
      :label="t('community_access_policy')"
      :options="accessOptions"
      @update:model-value="setAccessPolicy"
    />
    <p class="policy-description">{{ accessDescription }}</p>
    <LocalizedSelect
      :model-value="policy.join_policy"
      :label="t('community_join_policy')"
      :options="joinOptions"
      @update:model-value="setJoinPolicy"
    />
    <p class="policy-description">{{ joinDescription }}</p>
    <div class="policy-toggles">
      <label
        v-for="option in toggleOptions"
        :key="option.key"
        class="policy-toggle"
      >
        <var-checkbox
          :model-value="policy[option.key]"
          :disabled="option.disabled"
          @update:model-value="setToggle(option.key, $event)"
        />
        <span class="policy-toggle-text">
          <span>{{ t(option.labelKey) }}</span>
          <small>{{ t(option.descriptionKey) }}</small>
        </span>
      </label>
    </div>
    <p v-if="disableFederation" class="policy-description">
      {{ t("community_federation_disabled") }}
    </p>
    <p
      v-if="policy.access_policy === 'private'"
      class="policy-warning"
      role="status"
    >
      {{ t("private_community_sidebar_warning") }}
    </p>
    <p
      v-for="warning in warnings"
      :key="warning"
      class="policy-warning"
      role="alert"
    >
      {{ t(warning) }}
    </p>
  </fieldset>
</template>

<script setup lang="ts">
import { computed } from "vue";
import LocalizedSelect from "./LocalizedSelect.vue";
import { useLocalization } from "../composables/useLocalization";
import {
  communityPolicyWarnings,
  setCommunityAccessPolicy,
  type CommunityAccessPolicy,
  type CommunityJoinPolicy,
  type CommunityPolicy,
} from "../services/communityPolicy";

const props = withDefaults(
  defineProps<{
    disableFederation?: boolean;
  }>(),
  { disableFederation: false },
);
const policy = defineModel<CommunityPolicy>({ required: true });
const { t } = useLocalization();

const accessOptions = computed(() => [
  { label: t("community_visibility_public"), value: "public" },
  { label: t("community_visibility_unlisted"), value: "unlisted" },
  { label: t("community_visibility_private"), value: "private" },
]);

const joinOptions = computed(() => {
  const values: CommunityJoinPolicy[] = ["open", "approval", "closed"];
  return values
    .filter(
      value => value !== "open" || policy.value.access_policy !== "private",
    )
    .map(value => ({
      label: t(`community_join_${value}`),
      value,
    }));
});

const accessDescription = computed(() =>
  t(`community_visibility_${policy.value.access_policy}_desc`),
);
const joinDescription = computed(() =>
  t(`community_join_${policy.value.join_policy}_desc`),
);

type PolicyToggleKey =
  | "federated"
  | "require_login"
  | "directory_visible"
  | "hide_from_aggregate_feeds";

const toggleOptions = computed<
  Array<{
    key: PolicyToggleKey;
    labelKey: string;
    descriptionKey: string;
    disabled: boolean;
  }>
>(() => [
  {
    key: "federated",
    labelKey: "community_allow_federation",
    descriptionKey: "community_allow_federation_desc",
    disabled: props.disableFederation,
  },
  {
    key: "require_login",
    labelKey: "community_require_login",
    descriptionKey: "community_require_login_desc",
    disabled: false,
  },
  {
    key: "directory_visible",
    labelKey: "community_directory_visible",
    descriptionKey: "community_directory_visible_desc",
    disabled: false,
  },
  {
    key: "hide_from_aggregate_feeds",
    labelKey: "community_hide_all_aggregate_feeds",
    descriptionKey: "community_hide_all_aggregate_feeds_desc",
    disabled: false,
  },
]);

const warnings = computed(() => communityPolicyWarnings(policy.value));

function setAccessPolicy(value: string | number | Array<string | number>) {
  if (typeof value !== "string") return;
  Object.assign(
    policy.value,
    setCommunityAccessPolicy(policy.value, value as CommunityAccessPolicy),
  );
}

function setJoinPolicy(value: string | number | Array<string | number>) {
  if (typeof value !== "string") return;
  if (policy.value.access_policy === "private" && value === "open") return;
  policy.value.join_policy = value as CommunityJoinPolicy;
}

function setToggle(key: PolicyToggleKey, value: boolean) {
  policy.value[key] = Boolean(value);
}
</script>

<style scoped>
.policy-fields {
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
  border: 0;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
}

.policy-fields legend {
  padding: 0 0.25rem;
  font-weight: 600;
}

.policy-description,
.policy-warning {
  margin: 0;
  color: var(--color-on-surface-variant);
  font-size: 0.875rem;
}

.policy-warning {
  color: var(--color-danger, #b00020);
}

.policy-toggles {
  display: grid;
  gap: 0.5rem;
}

.policy-toggle {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
}

.policy-toggle-text {
  display: grid;
  gap: 0.15rem;
}

.policy-toggle-text small {
  color: var(--color-on-surface-variant);
}
</style>
