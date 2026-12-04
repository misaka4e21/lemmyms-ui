import { afterEach, expect, it } from "vitest";
import { createApp } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import SiteInformationPage from "./SiteInformationPage.vue";
import { createLocalization } from "../services/localization";
import { currentRouteState } from "../router";

afterEach(() => {
  currentRouteState.value = undefined;
  document.body.innerHTML = "";
});

it.each([
  {
    admin: false,
    banned: false,
    guest: false,
    post: true,
    community: false,
    settings: false,
  },
  {
    admin: true,
    banned: false,
    guest: false,
    post: true,
    community: true,
    settings: true,
  },
  {
    admin: true,
    banned: true,
    guest: false,
    post: false,
    community: false,
    settings: true,
  },
  {
    admin: false,
    banned: false,
    guest: true,
    post: false,
    community: false,
    settings: false,
  },
])("honors creation permissions for account state %#", async state => {
  const data = {
    site: {
      site_view: {
        site: { name: "Example" },
        local_site: { community_creation_admin_only: true },
      },
      all_languages: [],
      discussion_languages: [],
    },
    myUser: state.guest
      ? undefined
      : {
          local_user_view: {
            banned: state.banned,
            local_user: { admin: state.admin },
          },
        },
  };
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: "/site",
        component: SiteInformationPage,
        meta: { routeData: { data } },
      },
    ],
  });
  await router.push("/site");
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(SiteInformationPage);
  app.provide("i18n", await createLocalization("en"));
  app.use(router);
  app.mount(host);
  const buttons = host.querySelectorAll<HTMLButtonElement>(
    ".site-actions button",
  );
  expect(buttons[0].disabled).toBe(!state.post);
  expect(buttons[1].disabled).toBe(!state.community);
  expect(buttons[2].disabled).toBe(!state.post);
  expect(buttons.length).toBe(state.settings ? 5 : 4);
  app.unmount();
  router.options.history.destroy();
});

it("shows the site description, statistics and followed communities together", async () => {
  const data = {
    site: {
      site_view: {
        site: {
          name: "Example",
          summary: "Site summary",
          sidebar: "Read **the rules**",
        },
        local_site: { local_users: 35, local_posts: 8 },
      },
      admins: [{ person: { id: 1, name: "alice", local: true } }],
      all_languages: [{ id: 1, name: "English" }],
      discussion_languages: [1],
    },
    myUser: {
      local_user_view: { local_user: { admin: false } },
      follows: [
        { community: { id: 8, name: "news", title: "News", local: true } },
        {
          community: {
            id: 9,
            name: "remote",
            title: "Remote",
            local: false,
            ap_id: "https://elsewhere.test/c/remote",
          },
        },
      ],
      multi_community_follows: [
        { multi: { id: 10, name: "topics", title: "Topics", local: true } },
      ],
    },
  };
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: "/site",
        component: SiteInformationPage,
        meta: { routeData: { data } },
      },
    ],
  });
  await router.push("/site");
  await router.isReady();
  const app = createApp(SiteInformationPage);
  app.provide("i18n", await createLocalization("en"));
  app.use(router);
  const host = document.createElement("div");
  document.body.append(host);
  app.mount(host);
  expect(host.textContent).toContain("Site summary");
  expect(host.querySelector("strong")?.textContent).toBe("the rules");
  expect(host.textContent).toContain("35");
  expect(host.textContent).toContain("English");
  expect(host.querySelector('a[href="/u/alice"]')).not.toBeNull();
  expect(host.querySelector('a[href="/c/news"]')).not.toBeNull();
  expect(
    host.querySelector('a[href="/c/remote%40elsewhere.test"]'),
  ).not.toBeNull();
  expect(host.querySelector('a[href="/m/topics"]')).not.toBeNull();
  app.unmount();
  router.options.history.destroy();
});
