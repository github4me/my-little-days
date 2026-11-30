import * as SecureStore from "expo-secure-store";
import { CryptoDigestAlgorithm, digestStringAsync } from "expo-crypto";

// Device-local, account/profile-scoped consent only; never a child record or result.
let writes: Promise<void> = Promise.resolve();
const deniedThisSession = new Set<string>();
const keyFor = async (scope: string) =>
  `sleep-ai-consent.${await digestStringAsync(CryptoDigestAlgorithm.SHA256, scope)}`;

export async function loadAiSleepConsent(scope: string): Promise<boolean> {
  if (deniedThisSession.has(scope)) return false;
  await writes;
  const value = await SecureStore.getItemAsync(await keyFor(scope));
  return !deniedThisSession.has(scope) && value === "sleep-ai-v2";
}

export function saveAiSleepConsent(
  scope: string,
  enabled: boolean,
): Promise<void> {
  // Revoke immediately, even if a previous enable is still being persisted.
  if (!enabled) deniedThisSession.add(scope);
  const write = writes.then(async () => {
    const key = await keyFor(scope);
    if (enabled) {
      await SecureStore.setItemAsync(key, "sleep-ai-v2", {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    } else {
      await SecureStore.deleteItemAsync(key);
    }
  });
  writes = write.catch(() => {});
  return write;
}

/** Called only after a new explicit opt-in successfully persists. */
export function acceptAiSleepConsent(scope: string): void {
  deniedThisSession.delete(scope);
}
