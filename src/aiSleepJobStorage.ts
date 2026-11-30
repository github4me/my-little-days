import * as SecureStore from "expo-secure-store";
import { CryptoDigestAlgorithm, digestStringAsync } from "expo-crypto";
import { createAiSleepJobStorage } from "./aiSleepJobStorageCore";

const keyFor = async (scope: string) =>
  `sleep-ai-jobs.${await digestStringAsync(CryptoDigestAlgorithm.SHA256, scope)}`;
export const aiSleepJobStorage = createAiSleepJobStorage({
  read: async (scope) => SecureStore.getItemAsync(await keyFor(scope)),
  write: async (scope, value) =>
    SecureStore.setItemAsync(await keyFor(scope), value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    }),
});
