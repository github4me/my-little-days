import { CryptoDigestAlgorithm, digestStringAsync } from "expo-crypto";
import { createAiSleepJobStorage } from "./aiSleepJobStorageCore";

const keyFor = async (scope: string) =>
  `little-days-sleep-ai-jobs.${await digestStringAsync(CryptoDigestAlgorithm.SHA256, scope)}`;
export const aiSleepJobStorage = createAiSleepJobStorage({
  read: async (scope) => localStorage.getItem(await keyFor(scope)),
  write: async (scope, value) => {
    localStorage.setItem(await keyFor(scope), value);
  },
});
