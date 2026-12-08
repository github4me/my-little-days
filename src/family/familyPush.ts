import type { PushCategory, PushLocale, PushScope } from "./familyPushCore";
export type FamilyPushView = {
  supported: boolean;
  enabled: boolean;
  desiredEnabled: boolean;
  categories: PushCategory[];
  pending: boolean;
};
export const unsupportedPush: FamilyPushView = {
  supported: false,
  enabled: false,
  desiredEnabled: false,
  categories: ["feed", "diaper", "sleep"],
  pending: false,
};
export function setFamilyPushContext(_scope: PushScope | null) {}
export async function loadFamilyPush(): Promise<FamilyPushView> {
  return unsupportedPush;
}
export async function configureFamilyPush(
  _enabled: boolean,
  _categories: PushCategory[],
  _locale: PushLocale,
): Promise<FamilyPushView> {
  throw new Error("native_required");
}
export async function reconcileFamilyPush(
  _locale: PushLocale,
): Promise<FamilyPushView> {
  return unsupportedPush;
}
export async function prepareFamilyPushLogout(): Promise<void> {}
export async function familyRefreshRegistration(): Promise<null> {
  return null;
}

export async function moveKeychainRecords(): Promise<void> {}
