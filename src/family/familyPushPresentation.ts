import {
  allowsFamilyEntryPush,
  allowsFamilyEntryPushOpen,
  type PushRegistration,
  type PushScope,
} from "./familyPushCore";
import { FAMILY_ENTRY_PUSH_ENABLED } from "./familyPushFeature";
let scope: PushScope | null = null;
let registration: PushRegistration | null = null;
let suspended = false;
export function setFamilyPushPresentation(
  nextScope: PushScope | null,
  nextRegistration: PushRegistration | null,
  nextSuspended = false,
) {
  scope = nextScope;
  registration = nextRegistration;
  suspended = nextSuspended;
}
export function shouldShowFamilyEntryPush(data: unknown) {
  return (
    FAMILY_ENTRY_PUSH_ENABLED &&
    !suspended &&
    allowsFamilyEntryPush(data, scope, registration)
  );
}
export function canOpenFamilyEntryPush(data: unknown) {
  return (
    FAMILY_ENTRY_PUSH_ENABLED &&
    allowsFamilyEntryPushOpen(data, scope, registration)
  );
}
