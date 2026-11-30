import type { State } from "../domain";
import { primaryChildId } from "../personalChildren";
import type { FamilyExtraRecord } from "./extras";
import {
  assertOwnerSeedsFit,
  prepareChildSeed,
  prepareOwnerSeed,
  serializeChildSeed,
  serializeOwnerSeed,
  type OwnerSeedDraft,
} from "./ownerSeed";

// Pure seed logic for creating one family from every child profile on a device.
// Reading those profiles from storage lives in ownerSeedSources.ts.

// The device's original child has no UUID of its own. When it is uploaded as a
// sibling, because it is hidden and another child leads the family, it needs a
// stable identifier that can never collide with a generated child ID.
export const ORIGINAL_LOCAL_CHILD_ID = "00000000-0000-4000-8000-000000000001";
// One original child plus the service's nine additional seeds.
export const MAX_OWNER_CHILDREN = 10;

export type OwnerSeedSource = {
  childId: string;
  archived: boolean;
  state: State;
  extras: FamilyExtraRecord[];
};
export type OwnerSeedSources = {
  // The first visible child: its profile and records become the family's
  // original child, which every app version can read.
  first: OwnerSeedSource;
  // Every other child profile on this device, visible or hidden, in list order.
  others: OwnerSeedSource[];
};
export type OwnerChildSeed = {
  localChildId: string;
  archived: boolean;
  seed: OwnerSeedDraft;
};
export type OwnerFamilySeed = {
  first: OwnerSeedDraft;
  others: OwnerChildSeed[];
};

export function prepareOwnerFamilySeed(
  sources: OwnerSeedSources,
  emailsText: string,
  ownEmail: string,
): OwnerFamilySeed {
  const family: OwnerFamilySeed = {
    first: prepareOwnerSeed(
      sources.first.state,
      emailsText,
      ownEmail,
      sources.first.extras,
    ),
    others: sources.others.map((child) => ({
      localChildId:
        child.childId === primaryChildId
          ? ORIGINAL_LOCAL_CHILD_ID
          : child.childId,
      archived: child.archived,
      seed: prepareChildSeed(child.state, child.extras),
    })),
  };
  serializeOwnerFamilySeed(family);
  return family;
}

// The canonical form used to detect any change between review and upload: the
// set of children, which of them are hidden, and every reviewed byte.
export function serializeOwnerFamilySeed(family: OwnerFamilySeed): string[] {
  if (
    !family ||
    !Array.isArray(family.others) ||
    family.others.length >= MAX_OWNER_CHILDREN ||
    new Set(family.others.map(({ localChildId }) => localChildId)).size !==
      family.others.length ||
    family.others.some(
      (child) =>
        !child ||
        typeof child.archived !== "boolean" ||
        !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(
          child.localChildId,
        ),
    )
  )
    throw new Error("owner_invalid_data");
  const first = serializeOwnerSeed(family.first);
  const others = family.others.map(({ seed }) => serializeChildSeed(seed));
  assertOwnerSeedsFit([first, ...others]);
  return [
    first,
    ...family.others.map(
      (child, index) =>
        `${child.localChildId.toLowerCase()}|${child.archived ? 1 : 0}|${others[index]}`,
    ),
  ];
}

export function sameOwnerFamilySeed(a: OwnerFamilySeed, b: OwnerFamilySeed) {
  const left = serializeOwnerFamilySeed(a);
  const right = serializeOwnerFamilySeed(b);
  return (
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  );
}
