import React, { useEffect, useRef, useState } from "react";
import type { State } from "../domain";
import OwnerSetupCard, { type OwnerOtherChild } from "./OwnerSetupCard";
import {
  prepareOwnerSeed,
  serializeOwnerSeed,
  summarizeOwnerSeed,
} from "./ownerSeed";
import {
  prepareOwnerFamilySeed,
  sameOwnerFamilySeed,
  type OwnerFamilySeed,
  type OwnerSeedSources,
} from "./ownerFamilySeed";
import { loadOwnerSeedSources } from "./ownerSeedSources";
import type { useFamilyPilot } from "./useFamilyPilot";

function describeOthers(
  sources: OwnerSeedSources,
  family?: OwnerFamilySeed,
): OwnerOtherChild[] {
  return sources.others.map((child, index) => {
    const seed = family?.others[index]?.seed;
    const extras = seed?.extraRecords ?? [];
    return {
      key: child.childId,
      name: child.state.profile.name,
      birthDate: child.state.profile.birthDate,
      hidden: child.archived,
      ...(seed
        ? {
            total: seed.counts.total,
            reminders: extras.filter((record) => record.kind === "reminder")
              .length,
            playCheckins: extras.filter(
              (record) => record.kind === "play-checkin",
            ).length,
            hasPhoto: extras.some(
              (record) => record.kind === "avatar" && !!record.dataUrl,
            ),
          }
        : {}),
    };
  });
}

export default function OwnerSetup(context: {
  pilot: ReturnType<typeof useFamilyPilot>;
  source: State;
}) {
  const current = useRef(context);
  current.current = context;
  // Every child profile on this device is part of a new family. `sources` is
  // only what is shown before review; the reviewed upload is rebuilt from
  // storage on review and again on save.
  const [sources, setSources] = useState<OwnerSeedSources | null>(null);
  const [others, setOthers] = useState<OwnerOtherChild[]>([]);
  const reviewed = useRef<OwnerFamilySeed | null>(null);
  const user = context.pilot.user;
  const visible =
    !!user &&
    context.pilot.authStatus === "authenticated" &&
    !context.pilot.sharedMode &&
    !context.pilot.snapshot &&
    !context.pilot.transitionPending;
  useEffect(() => {
    if (!visible) return;
    let active = true;
    loadOwnerSeedSources().then(
      (loaded) => {
        if (!active) return;
        setSources(loaded);
        setOthers(describeOthers(loaded));
      },
      () => {
        // Review reports why the data cannot be prepared. Until then show only
        // the selected child, exactly as a single-profile device does.
        if (!active) return;
        setSources(null);
        setOthers([]);
      },
    );
    return () => {
      active = false;
    };
  }, [visible, context.source]);
  if (!user || !visible) return null;
  const sourceNow = () => {
    const latest = current.current;
    if (
      latest.pilot.user?.id !== user.id ||
      latest.pilot.authStatus !== "authenticated" ||
      latest.pilot.sharedMode ||
      latest.pilot.snapshot ||
      latest.pilot.transitionPending ||
      latest.pilot.busy ||
      latest.pilot.syncing ||
      latest.pilot.accountDeletion
    )
      throw new Error("owner_setup_changed");
    return latest.source;
  };
  const first = sources?.others.length ? sources.first.state : context.source;
  return (
    <OwnerSetupCard
      mode="full"
      pendingInvitationCount={
        context.pilot.inbox.filter(
          (invite) => Date.parse(invite.expiresAt) > Date.now(),
        ).length
      }
      profile={first.profile}
      summary={summarizeOwnerSeed(first)}
      otherChildren={others}
      onPrepare={async (emails) => {
        sourceNow();
        const loaded = await loadOwnerSeedSources();
        sourceNow();
        if (!loaded.others.length) {
          reviewed.current = null;
          setSources(loaded);
          setOthers([]);
          // One profile: the selected child shown on screen is that profile.
          return prepareOwnerSeed(
            sourceNow(),
            emails,
            user.email,
            loaded.first.extras,
          );
        }
        const family = prepareOwnerFamilySeed(loaded, emails, user.email);
        reviewed.current = family;
        setSources(loaded);
        setOthers(describeOthers(loaded, family));
        return family.first;
      }}
      onSave={async (draft) => {
        sourceNow();
        const loaded = await loadOwnerSeedSources();
        sourceNow();
        if (!loaded.others.length) {
          // The review showed one child; a sibling must not have existed then.
          if (reviewed.current) throw new Error("owner_source_changed");
          const latest = prepareOwnerSeed(
            sourceNow(),
            draft.inviteeEmails.join("\n"),
            user.email,
            loaded.first.extras,
          );
          if (serializeOwnerSeed(latest) !== serializeOwnerSeed(draft))
            throw new Error("owner_source_changed");
          await current.current.pilot.createFamilyFromSeed(latest);
          return;
        }
        const latest = prepareOwnerFamilySeed(
          loaded,
          draft.inviteeEmails.join("\n"),
          user.email,
        );
        // Nothing is uploaded unless every child matches what was reviewed.
        if (
          !reviewed.current ||
          !sameOwnerFamilySeed(latest, reviewed.current) ||
          serializeOwnerSeed(latest.first) !== serializeOwnerSeed(draft)
        )
          throw new Error("owner_source_changed");
        await current.current.pilot.createFamilyWithChildren(latest);
      }}
    />
  );
}
