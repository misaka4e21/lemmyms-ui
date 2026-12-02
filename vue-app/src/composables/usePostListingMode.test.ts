import { afterEach, describe, expect, it, vi } from "vitest";

import { usePostListingMode } from "./usePostListingMode";
import { lemmyApi } from "../services/api";
import {
  clearSession,
  loadCurrentUser,
  updateCurrentUserSettings,
  validateSession,
} from "../services/session";

describe("post listing mode preference", () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    clearSession();
  });

  it("uses the account default until an explicit local mode overrides it", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ success: true }), { status: 200 }),
        ),
    );
    await validateSession();
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "success",
      data: {
        local_user_view: {
          local_user: { post_listing_mode: "card" },
        },
      },
    } as never);
    await loadCurrentUser();

    const listing = usePostListingMode();
    expect(listing.mode.value).toBe("card");
    updateCurrentUserSettings({ post_listing_mode: "small_card" });
    expect(listing.mode.value).toBe("small_card");

    listing.setMode("list");
    updateCurrentUserSettings({ post_listing_mode: "card" });
    expect(listing.mode.value).toBe("list");
    expect(window.localStorage.getItem("postListingMode")).toBe("list");
  });
});
