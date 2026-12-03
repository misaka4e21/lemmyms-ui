import { lemmyApi, requestError } from "./api";

export function donationReminderEligible(
  lastShown?: string,
  now: Date = new Date(),
) {
  if (!lastShown) return false;
  const previous = new Date(lastShown);
  if (!Number.isFinite(previous.getTime())) return false;
  const oneYearAgo = new Date(now);
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
  return previous < oneYearAgo;
}

export async function recordDonationReminderDismissal() {
  const result = await lemmyApi.markDonationDialogShown();
  if (result.state !== "success") throw requestError(result);
}
