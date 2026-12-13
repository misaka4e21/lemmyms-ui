import type {
  CommunityInvitation,
  CommunityInvitationActionResponse,
  CommunityInvitationsResponse,
  InviteCommunityMember,
  Person,
  RespondCommunityInvitation,
} from "lemmy-js-client";
import { apiFetch, lemmyApi, requestError } from "./api";

export type {
  CommunityInvitation,
  CommunityInvitationActionResponse,
  CommunityInvitationsResponse,
  InviteCommunityMember,
  RespondCommunityInvitation,
};

export type CommunityInvitationItem = CommunityInvitation & {
  communityName: string;
  issuerName?: string;
};

export async function inviteCommunityMember(
  request: InviteCommunityMember,
): Promise<CommunityInvitationActionResponse> {
  return apiFetch<CommunityInvitationActionResponse>(
    "/api/v4/community/invitation",
    {
      method: "POST",
      body: JSON.stringify(request),
    },
  );
}

export async function listCommunityInvitations(): Promise<CommunityInvitationsResponse> {
  return apiFetch<CommunityInvitationsResponse>(
    "/api/v4/community/invitation/list",
  );
}

export async function respondCommunityInvitation(
  request: RespondCommunityInvitation,
): Promise<CommunityInvitationActionResponse> {
  return apiFetch<CommunityInvitationActionResponse>(
    "/api/v4/community/invitation/respond",
    {
      method: "POST",
      body: JSON.stringify(request),
    },
  );
}

export async function resolvePersonByUsername(
  username: string,
): Promise<Person> {
  const normalized = username.trim().replace(/^@/, "");
  if (!normalized) throw new Error("A username is required.");
  const result = await lemmyApi.getPersonDetails({ username: normalized });
  if (result.state !== "success") throw requestError(result);
  return result.data.person_view.person;
}
