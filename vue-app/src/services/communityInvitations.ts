import type { Person } from "lemmy-js-client";
import { apiFetch, lemmyApi, requestError } from "./api";

export type CommunityInvitation = {
  id: number;
  community_id: number;
  recipient_id: number;
  issuer_id?: number;
  activity_id?: string;
  status: string;
  published_at: string;
  updated_at?: string;
};

export type CommunityInvitationItem = CommunityInvitation & {
  communityName: string;
  issuerName?: string;
};

export type CommunityInvitationsResponse = {
  invitations: CommunityInvitation[];
};

export type CommunityInvitationActionResponse = {
  invitation: CommunityInvitation | null;
  added: boolean;
};

export type InviteCommunityMemberRequest = {
  community_id: number;
  person_id: number;
  add_directly: boolean;
};

export type RespondCommunityInvitationRequest = {
  invitation_id: number;
  accept: boolean;
};

export async function inviteCommunityMember(
  request: InviteCommunityMemberRequest,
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
  request: RespondCommunityInvitationRequest,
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
