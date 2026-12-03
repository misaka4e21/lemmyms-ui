import { afterEach, describe, expect, it, vi } from "vitest";

import { donationReminderEligible } from "./donation";
import { recordDonationReminderDismissal } from "./donation";
import { lemmyApi } from "./api";

afterEach(() => vi.restoreAllMocks());

describe("donation reminder eligibility", () => {
  const now = new Date("2026-12-02T00:00:00.000Z");

  it("shows for accounts whose last reminder is more than a year old", () => {
    expect(donationReminderEligible("2025-11-30T00:00:00.000Z", now)).toBe(
      true,
    );
  });

  it("does not show for recent, missing, or invalid reminder dates", () => {
    expect(donationReminderEligible("2026-01-01T00:00:00.000Z", now)).toBe(
      false,
    );
    expect(donationReminderEligible(undefined, now)).toBe(false);
    expect(donationReminderEligible("not-a-date", now)).toBe(false);
  });

  it("records dismissal and returns backend errors", async () => {
    const markShown = vi
      .spyOn(lemmyApi, "markDonationDialogShown")
      .mockResolvedValueOnce({ state: "success", data: {} } as never)
      .mockResolvedValueOnce({
        state: "failed",
        err: new Error("Backend unavailable."),
      } as never);
    await expect(recordDonationReminderDismissal()).resolves.toBeUndefined();
    await expect(recordDonationReminderDismissal()).rejects.toThrow(
      "Backend unavailable.",
    );
    expect(markShown).toHaveBeenCalledTimes(2);
  });
});
