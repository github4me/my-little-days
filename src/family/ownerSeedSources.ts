import { listPersonalChildren, loadPersonalChildForSeed } from "../storage";
import {
  MAX_OWNER_CHILDREN,
  type OwnerSeedSource,
  type OwnerSeedSources,
} from "./ownerFamilySeed";
import { loadPersonalExtras } from "./personalExtras";

// A read-only view of everything a new family would be created from. The
// selection rule is deterministic so that a saved, not yet sent request can be
// compared against the device's current data before anything is uploaded.
export async function loadOwnerSeedSources(): Promise<OwnerSeedSources> {
  const children = await listPersonalChildren();
  if (children.length === 0) throw new Error("personal_child_removed");
  if (children.length > MAX_OWNER_CHILDREN) throw new Error("child_limit");
  const lead = children.find((child) => !child.archived);
  // A family needs one visible child to open on every member's device.
  if (!lead) throw new Error("personal_child_archived");
  const read = async (childId: string): Promise<OwnerSeedSource> => {
    const { state, archived } = await loadPersonalChildForSeed(childId);
    return {
      childId,
      archived,
      state,
      extras: await loadPersonalExtras(childId),
    };
  };
  const first = await read(lead.id);
  const others: OwnerSeedSource[] = [];
  for (const child of children)
    if (child.id !== lead.id) others.push(await read(child.id));
  if (first.archived) throw new Error("owner_source_changed");
  return { first, others };
}
