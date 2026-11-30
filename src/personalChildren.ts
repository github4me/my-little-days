import { initialState, validateState, type State } from "./domain";

export const primaryChildId = "primary";
export const personalChildPrefix = "child:";
export const primaryArchiveKey = "primary-child-archived";
// Unlike archive, removal is irreversible. Keep a separate marker so a missing
// legacy primary state is not silently recreated as an empty child profile.
export const primaryRemovalKey = "primary-child-removed";

export type PersonalChild = {
  id: string;
  name: string;
  birthDate: string;
  sex: State["profile"]["sex"];
  archived: boolean;
};

export type PersonalChildData = { state: State; archived: boolean };

export function childStorageKey(key: string, childId = primaryChildId) {
  if (childId === primaryChildId) return key;
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(childId))
    throw new Error("invalid_child");
  return `${personalChildPrefix}${childId}:${key}`;
}

export function newPersonalChild(profile: State["profile"]): PersonalChildData {
  return {
    state: validateState({ ...initialState, profile }),
    archived: false,
  };
}

export function readPersonalChild(raw: string | null): PersonalChildData {
  if (raw === null) throw new Error("child_unavailable");
  const value = JSON.parse(raw);
  if (typeof value?.archived !== "boolean") throw new Error("invalid_child");
  return { state: validateState(value.state), archived: value.archived };
}

export function updatePersonalChildArchive(
  child: PersonalChildData,
  archived: boolean,
): PersonalChildData {
  if (
    archived &&
    child.state.entries.some(
      (entry) => entry.feedRunning || (entry.type === "sleep" && !entry.end),
    )
  )
    throw new Error("child_active_timer");
  return { ...child, archived };
}

export function activePersonalChild(
  children: PersonalChild[],
  preferred: string,
) {
  return (
    children.find((child) => child.id === preferred && !child.archived) ??
    children.find((child) => !child.archived) ??
    null
  );
}

export function assertSinglePersonalChild(hasAdditionalChildren: boolean) {
  if (hasAdditionalChildren) throw new Error("multi_child_family_unsupported");
}
