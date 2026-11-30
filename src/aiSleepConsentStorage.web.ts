import { CryptoDigestAlgorithm, digestStringAsync } from "expo-crypto";

let writes: Promise<void> = Promise.resolve();
const deniedThisSession = new Set<string>();
const keyFor = async (scope: string) =>
  `little-days-sleep-ai-consent.${await digestStringAsync(CryptoDigestAlgorithm.SHA256, scope)}`;

export async function loadAiSleepConsent(scope: string): Promise<boolean> {
  if (deniedThisSession.has(scope)) return false;
  await writes;
  const value = localStorage.getItem(await keyFor(scope));
  return !deniedThisSession.has(scope) && value === "sleep-ai-v2";
}

export function saveAiSleepConsent(
  scope: string,
  enabled: boolean,
): Promise<void> {
  if (!enabled) deniedThisSession.add(scope);
  const write = writes.then(async () => {
    const key = await keyFor(scope);
    if (enabled) localStorage.setItem(key, "sleep-ai-v2");
    else localStorage.removeItem(key);
  });
  writes = write.catch(() => {});
  return write;
}

export function acceptAiSleepConsent(scope: string): void {
  deniedThisSession.delete(scope);
}
