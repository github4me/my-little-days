import {
  AI_SLEEP_JOB_CONSENT_VERSION,
  parseAiSleepJobRef,
  validAiJobId,
  type AiSleepJobRef,
} from "./aiSleepJobs";

export type AiSleepJobSession = {
  consentVersion: typeof AI_SLEEP_JOB_CONSENT_VERSION;
  generation: string | null;
  pendingRevocation: string | null;
  job: AiSleepJobRef | null;
};
const empty = (): AiSleepJobSession => ({
  consentVersion: AI_SLEEP_JOB_CONSENT_VERSION,
  generation: null,
  pendingRevocation: null,
  job: null,
});
export function createAiSleepJobStorage(io: {
  read: (scope: string) => Promise<string | null>;
  write: (scope: string, value: string) => Promise<void>;
}) {
  let writes = Promise.resolve();
  const denied = new Set<string>();
  const revisions = new Map<string, number>();
  const parse = (value: string | null): AiSleepJobSession => {
    if (!value) return empty();
    const data = JSON.parse(value) as AiSleepJobSession;
    if (
      data.consentVersion !== AI_SLEEP_JOB_CONSENT_VERSION ||
      (data.generation !== null && !validAiJobId(data.generation)) ||
      (data.pendingRevocation !== null &&
        !validAiJobId(data.pendingRevocation)) ||
      (data.job !== null &&
        (!parseAiSleepJobRef(data.job) ||
          data.job.consentGeneration !== data.generation))
    )
      throw new Error("invalid_ai_job_storage");
    return {
      consentVersion: AI_SLEEP_JOB_CONSENT_VERSION,
      generation: data.generation,
      pendingRevocation: data.pendingRevocation,
      job: data.job ? parseAiSleepJobRef(data.job) : null,
    };
  };
  const read = async (scope: string) => {
    await writes;
    const value = parse(await io.read(scope));
    return denied.has(scope)
      ? { ...value, generation: null, job: null }
      : value;
  };
  const mutate = (
    scope: string,
    change: (value: AiSleepJobSession) => AiSleepJobSession,
  ) => {
    const operation = writes.then(async () => {
      const value = change(parse(await io.read(scope)));
      await io.write(scope, JSON.stringify(value));
      return value;
    });
    writes = operation.then(
      () => {},
      () => {},
    );
    return operation;
  };
  return {
    read,
    enable: async (scope: string, generation: string) => {
      if (!validAiJobId(generation))
        throw new Error("invalid_ai_job_generation");
      const revision = (revisions.get(scope) ?? 0) + 1;
      revisions.set(scope, revision);
      const value = await mutate(scope, (old) => {
        if (old.pendingRevocation) throw new Error("ai_revocation_pending");
        return { ...empty(), generation };
      });
      if (revisions.get(scope) === revision) denied.delete(scope);
      return value;
    },
    revoke: (scope: string) => {
      denied.add(scope);
      revisions.set(scope, (revisions.get(scope) ?? 0) + 1);
      return mutate(scope, (old) => ({
        ...empty(),
        pendingRevocation: old.pendingRevocation ?? old.generation,
      }));
    },
    acknowledgeRevocation: (scope: string, generation: string) =>
      mutate(scope, (old) =>
        old.pendingRevocation === generation
          ? { ...old, pendingRevocation: null }
          : old,
      ),
    saveJob: async (
      scope: string,
      generation: string,
      job: AiSleepJobRef | null,
    ) => {
      await mutate(scope, (old) => {
        if (denied.has(scope) || old.generation !== generation)
          throw new Error("ai_consent_changed");
        if (
          job &&
          (!parseAiSleepJobRef(job) || job.consentGeneration !== generation)
        )
          throw new Error("invalid_ai_job_reference");
        return { ...old, job };
      });
    },
  };
}
