import type { AiSleepPeriod } from "./aiSleep";
import type { AiSleepFailureReason } from "./aiSleepAccess";

/** Presentation only: every forecast time comes from the AI response. */
export type AiSleepViewModel = {
  status:
    | "signed_out"
    | "reconnecting"
    | "disabled"
    | "consent_required"
    | "invalid_birth_date"
    | "invalid_input"
    | "loading"
    | "error"
    | "insufficient_data"
    | "ready"
    | "expired";
  periods: readonly AiSleepPeriod[];
  consented: boolean;
  providerLabel: "OpenAI";
  busy: boolean;
  consentBusy?: boolean;
  recovering?: boolean;
  failureReason?: AiSleepFailureReason;
  generatedAt?: string;
  expiresAt?: string;
  consentError?: boolean;
  consentErrorAction?: "enable" | "revoke";
  consentErrorReason?:
    "storage" | "connection" | "sign_in_required" | "access_changed";
  enable: () => Promise<void>;
  revoke: () => Promise<void>;
  onSignIn?: () => void;
  onReconnect?: () => Promise<void>;
};
