import { describe, expect, it } from "vitest";
import { objectPath } from "./objectPath";

describe("actor routes", () => {
  it("keeps local names and includes the host for remote actors", () => {
    expect(objectPath("community", { name: "news", local: true })).toBe(
      "/c/news",
    );
    expect(
      objectPath("community", {
        name: "news",
        local: false,
        ap_id: "https://remote.test/c/news",
      }),
    ).toBe("/c/news%40remote.test");
    expect(
      objectPath("person", {
        name: "alice",
        local: false,
        ap_id: "https://remote.test/u/alice",
      }),
    ).toBe("/u/alice%40remote.test");
    expect(
      objectPath("multi", {
        name: "topics",
        local: false,
        ap_id: "https://remote.test/m/topics",
      }),
    ).toBe("/m/topics%40remote.test");
  });
});
