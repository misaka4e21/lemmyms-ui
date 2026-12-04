type NamedActor = { name: string; local?: boolean | null; ap_id?: string };
type ActorKind = "community" | "multi" | "person";

export function objectPath(kind: ActorKind, actor: NamedActor): string {
  const prefix = { community: "c", multi: "m", person: "u" }[kind];
  let name = actor.name;
  if (actor.local === false && actor.ap_id) {
    try {
      name += `@${new URL(actor.ap_id).host}`;
    } catch {
      // Keep the name usable if the response contains an invalid actor URL.
    }
  }
  return `/${prefix}/${encodeURIComponent(name)}`;
}
