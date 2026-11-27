import type { Person } from "lemmy-js-client";

export function personIdentity(person: Person): string {
  const nickname = person.display_name?.trim();
  const handle = person.local
    ? `@${person.name}`
    : `@${person.name}@${actorDomain(person.ap_id)}`;

  return nickname ? `${nickname} (${handle})` : handle;
}

function actorDomain(actorId: string): string {
  try {
    return new URL(actorId).host;
  } catch {
    return "";
  }
}
