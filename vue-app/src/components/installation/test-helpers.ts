import { createApp, nextTick } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _CheckboxComponent as Checkbox,
  _DateInputComponent as DateInput,
  _DialogComponent as Dialog,
  _IconComponent as Icon,
  _InputComponent as Input,
  _ListComponent as List,
  _LoadingComponent as Loading,
  _OptionComponent as Option,
  _SelectComponent as Select,
  _SpaceComponent as Space,
  _TabComponent as Tab,
  _TabsComponent as Tabs,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import { createLocalization } from "../../services/localization";

export async function mountInstallationComponent(
  component: unknown,
  props: Record<string, unknown> = {},
  initialPath = "/installation",
) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: "/installation",
        name: "installation-admin",
        component: { template: "<div />" },
      },
      {
        path: "/installation/login",
        name: "installation-login",
        component: { template: "<div />" },
      },
      { path: "/:pathMatch(.*)*", component: { template: "<div />" } },
    ],
  });
  await router.push(initialPath);
  await router.isReady();
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(component as never, props);
  app.component("var-button", Button);
  app.component("var-card", Card);
  app.component("var-checkbox", Checkbox);
  app.component("var-date-input", DateInput);
  app.component("var-dialog", Dialog);
  app.component("var-icon", Icon);
  app.component("var-input", Input);
  app.component("var-list", List);
  app.component("var-loading", Loading);
  app.component("var-option", Option);
  app.component("var-select", Select);
  app.component("var-space", Space);
  app.component("var-tab", Tab);
  app.component("var-tabs", Tabs);
  app.provide("i18n", await createLocalization("en"));
  app.use(router);
  app.mount(host);
  return { app, host, router };
}

export function buttonByText(host: HTMLElement, text: string) {
  return Array.from(host.querySelectorAll<HTMLButtonElement>("button")).find(
    button => button.textContent?.trim() === text,
  );
}

export function buttonsByText(host: HTMLElement, text: string) {
  return Array.from(host.querySelectorAll<HTMLButtonElement>("button")).filter(
    button => button.textContent?.trim() === text,
  );
}

export async function setNativeInput(
  input: HTMLInputElement | null | undefined,
  value: string,
) {
  if (!input) return;
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await nextTick();
}

export async function emitVarletValue(
  host: HTMLElement,
  selector: string,
  value: unknown,
) {
  await emitVarletEvent(host, selector, "update:modelValue", value);
}

export async function emitVarletEvent(
  host: HTMLElement,
  selector: string,
  event: string,
  value: unknown,
) {
  const element = host.querySelector<
    HTMLElement & {
      __vueParentComponent?: {
        emit: (event: string, value: unknown) => void;
      };
    }
  >(selector);
  element?.__vueParentComponent?.emit(event, value);
  await nextTick();
}

export async function clickInstallationTab(host: HTMLElement, name: string) {
  const tab = host.querySelector<HTMLElement>(`.var-tab[data-tab="${name}"]`);
  if (!tab) throw new Error(`Installation tab ${name} was not found.`);
  tab.click();
  await nextTick();
}

export function cleanupApp(
  app: { unmount: () => void },
  router: { options: { history: { destroy: () => void } } },
) {
  app.unmount();
  router.options.history.destroy();
  document.body.innerHTML = "";
}
