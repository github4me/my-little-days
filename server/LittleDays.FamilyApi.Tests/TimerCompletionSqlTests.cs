using System.Text.Json;
using System.Text.Json.Nodes;

namespace LittleDays.FamilyApi.Tests;

public sealed class TimerCompletionSqlTests(SqlFixture sql) : IClassFixture<SqlFixture>
{
    [SqlFact]
    public async Task ConcurrentSleepButtonsKeepFirstCommitAndIgnoreDelayedStartAfterEnding()
    {
        var setup = await Setup(enforceSingleActiveTimers: true);
        var before = await setup.Snapshot();
        var ownerStart = Create(setup, setup.OwnerGrant, Sleep("owner-start", "2026-09-19T10:00:10Z"))
            with { ObservedSleepStartId = before.SleepStartId };
        var caregiverStart = Create(setup, setup.CaregiverGrant, Sleep("caregiver-start", "2026-09-19T10:00:00Z"))
            with { ObservedSleepStartId = before.SleepStartId };
        var starts = await Task.WhenAll(setup.Apply(setup.Owner, ownerStart), setup.Apply(setup.Caregiver, caregiverStart));
        var start = Assert.Single(starts, receipt => !receipt.SleepActionIgnored);
        var ignoredStart = Assert.Single(starts, receipt => receipt.SleepActionIgnored);
        Assert.Equal(start.Revision, ignoredStart.Revision);
        var running = await setup.Snapshot();
        Assert.Equal(start.OperationId, running.SleepStartId);
        var active = Assert.Single(running.Entries);
        var id = active.Entry.GetProperty("id").GetString()!;
        var recordedStart = active.Entry.GetProperty("start").GetString()!;
        var ownerEnd = Update(setup, setup.OwnerGrant, active, Sleep(id, recordedStart, "2026-09-19T10:40:00Z"))
            with { TimerCompletion = "sleep", EditPolicy = RecordEditingPolicy.LastServerSaveWins };
        var caregiverEnd = Update(setup, setup.CaregiverGrant, active, Sleep(id, recordedStart, "2026-09-19T10:42:00Z"))
            with { TimerCompletion = "sleep", EditPolicy = RecordEditingPolicy.LastServerSaveWins };
        var ends = await Task.WhenAll(setup.Apply(setup.Owner, ownerEnd), setup.Apply(setup.Caregiver, caregiverEnd));
        var endWinner = Assert.Single(ends, receipt => !receipt.SleepActionIgnored);
        Assert.Equal(endWinner.Revision, Assert.Single(ends, receipt => receipt.SleepActionIgnored).Revision);
        var completed = await setup.Entry(id);
        var ownerWon = endWinner.OperationId == ownerEnd.OperationId;
        Assert.Equal(ownerWon ? "2026-09-19T10:40:00Z" : "2026-09-19T10:42:00Z", completed.Entry.GetProperty("end").GetString());
        Assert.Equal(ownerWon ? setup.Owner.ObjectId : setup.Caregiver.ObjectId, completed.EndedBy);

        var delayed = await setup.Apply(setup.Owner, ownerStart with { OperationId = Guid.NewGuid(), RecordId = "stale-start",
            Entry = Sleep("stale-start", "2026-09-19T10:00:05Z") });
        Assert.True(delayed.SleepActionIgnored);
        Assert.Equal(endWinner.Revision, delayed.Revision);
        Assert.Equal(completed.Version, (await setup.Entry(id)).Version);
        var winningStartWasOwner = ownerStart.OperationId == start.OperationId;
        Assert.Equal(ignoredStart, await setup.Apply(winningStartWasOwner ? setup.Caregiver : setup.Owner,
            winningStartWasOwner ? caregiverStart : ownerStart));

        var later = await setup.Apply(setup.Owner, Create(setup, setup.OwnerGrant, Sleep("new-intent", "2026-09-19T10:43:00Z"))
            with { ObservedSleepStartId = start.OperationId });
        Assert.False(later.SleepActionIgnored);
        Assert.Equal(2, (await setup.Snapshot()).Entries.Length);
    }

    [SqlFact]
    public async Task ShortSleepDiscardCompetesWithWakeWithoutDeletingACompletedRecord()
    {
        var setup = await Setup(enforceSingleActiveTimers: true);
        await setup.Apply(setup.Owner, Create(setup, setup.OwnerGrant, Sleep("ended-first", "2026-09-19T11:00:00Z")));
        var active = await setup.Entry("ended-first");
        var wake = Update(setup, setup.CaregiverGrant, active, Sleep("ended-first", "2026-09-19T11:00:00Z", "2026-09-19T11:02:00Z"))
            with { TimerCompletion = "sleep", EditPolicy = RecordEditingPolicy.LastServerSaveWins };
        await setup.Apply(setup.Caregiver, wake);
        var discard = Delete(setup, setup.OwnerGrant, active)
            with { TimerCompletion = "sleep", EditPolicy = RecordEditingPolicy.FirstDeleteWins };
        Assert.True((await setup.Apply(setup.Owner, discard)).SleepActionIgnored);
        Assert.Equal("2026-09-19T11:02:00Z", (await setup.Entry("ended-first")).Entry.GetProperty("end").GetString());

        await setup.Apply(setup.Owner, Create(setup, setup.OwnerGrant, Sleep("discarded-first", "2026-09-19T11:03:00Z")));
        var shortActive = await setup.Entry("discarded-first");
        var discardFirst = Delete(setup, setup.OwnerGrant, shortActive)
            with { TimerCompletion = "sleep", EditPolicy = RecordEditingPolicy.FirstDeleteWins };
        Assert.False((await setup.Apply(setup.Owner, discardFirst)).SleepActionIgnored);
        var wakeLate = Update(setup, setup.CaregiverGrant, shortActive,
            Sleep("discarded-first", "2026-09-19T11:03:00Z", "2026-09-19T11:04:00Z"))
            with { TimerCompletion = "sleep", EditPolicy = RecordEditingPolicy.LastServerSaveWins };
        Assert.True((await setup.Apply(setup.Caregiver, wakeLate)).SleepActionIgnored);
        Assert.DoesNotContain((await setup.Snapshot()).Entries, row => row.Entry.GetProperty("id").GetString() == "discarded-first");
    }

    [SqlFact]
    public async Task ActiveMemberCanFinishAnotherMembersSleepAndAttributionSurvivesLaterEdits()
    {
        var setup = await Setup();
        Assert.True((await setup.Snapshot()).CrossMemberTimerCompletionEnabled);
        var started = Sleep("shared-sleep", "2026-09-19T10:00:00Z");
        await setup.Apply(setup.Caregiver, Create(setup, setup.CaregiverGrant, started));
        var active = await setup.Entry("shared-sleep");
        var finished = Sleep("shared-sleep", "2026-09-19T10:00:00Z", "2026-09-19T10:42:00Z");

        await setup.Apply(setup.Other, Update(setup, setup.OtherGrant, active, finished));

        var completed = await setup.Entry("shared-sleep");
        Assert.Equal(setup.Caregiver.ObjectId, completed.RecordedBy);
        Assert.Equal(setup.Other.ObjectId, completed.EndedBy);
        Assert.Equal(setup.Other.ObjectId, completed.LastEditedBy);
        Assert.Equal("2026-09-19T10:00:00Z", completed.Entry.GetProperty("start").GetString());
        Assert.Equal("2026-09-19T10:42:00Z", completed.Entry.GetProperty("end").GetString());

        var later = JsonNode.Parse(completed.Entry.GetRawText())!;
        later["note"] = "Checked later";
        await setup.Apply(setup.Owner, Update(setup, setup.OwnerGrant, completed,
            FullDomainTests.Json(later.ToJsonString())));

        var edited = await setup.Entry("shared-sleep");
        Assert.Equal(setup.Caregiver.ObjectId, edited.RecordedBy);
        Assert.Equal(setup.Other.ObjectId, edited.EndedBy);
        Assert.Equal(setup.Owner.ObjectId, edited.LastEditedBy);
    }

    [SqlFact]
    public async Task CrossMemberCompletionIsNarrowAndFeedMayUseFinalMeasuredAmount()
    {
        var setup = await Setup();
        var sleep = Sleep("protected-sleep", "2026-09-19T11:00:00Z", note: "Starter note");
        await setup.Apply(setup.Caregiver, Create(setup, setup.CaregiverGrant, sleep));
        var activeSleep = await setup.Entry("protected-sleep");
        var changed = JsonNode.Parse(Sleep("protected-sleep", "2026-09-19T11:00:00Z",
            "2026-09-19T11:30:00Z", "Changed by finisher").GetRawText())!;
        await Code("record_forbidden", () => setup.Apply(setup.Other,
            Update(setup, setup.OtherGrant, activeSleep, FullDomainTests.Json(changed.ToJsonString()))));

        var feed = Feed("shared-feed", "2026-09-19T12:00:00Z", 0, running: true);
        await setup.Apply(setup.Caregiver, Create(setup, setup.CaregiverGrant, feed));
        var activeFeed = await setup.Entry("shared-feed");
        var completedFeed = Feed("shared-feed", "2026-09-19T12:00:00Z", 145,
            end: "2026-09-19T12:18:00Z");

        await setup.Apply(setup.Other, Update(setup, setup.OtherGrant, activeFeed, completedFeed));

        var stored = await setup.Entry("shared-feed");
        Assert.Equal(145m, stored.Entry.GetProperty("amount").GetDecimal());
        Assert.Equal(setup.Caregiver.ObjectId, stored.RecordedBy);
        Assert.Equal(setup.Other.ObjectId, stored.EndedBy);
    }

    [SqlFact]
    public async Task CompletionReleasesSingleTimerGuardAndConcurrentFinishHasOneWinner()
    {
        var setup = await Setup(enforceSingleActiveTimers: true);
        var first = Sleep("first-sleep", "2026-09-19T13:00:00Z");
        await setup.Apply(setup.Caregiver, Create(setup, setup.CaregiverGrant, first));
        await Code("active_timer_conflict", () => setup.Apply(setup.Owner,
            Create(setup, setup.OwnerGrant, Sleep("blocked-sleep", "2026-09-19T13:01:00Z"))));
        var active = await setup.Entry("first-sleep");
        var completed = Sleep("first-sleep", "2026-09-19T13:00:00Z", "2026-09-19T13:10:00Z");
        var outcomes = await Task.WhenAll(
            Capture(() => setup.Apply(setup.Other, Update(setup, setup.OtherGrant, active, completed))),
            Capture(() => setup.Apply(setup.Owner, Update(setup, setup.OwnerGrant, active, completed))));
        Assert.Single(outcomes, x => x == "ok");
        Assert.Single(outcomes, x => x == "record_changed");

        await setup.Apply(setup.Owner,
            Create(setup, setup.OwnerGrant, Sleep("next-sleep", "2026-09-19T13:11:00Z")));
        Assert.Equal(2, (await setup.Snapshot()).Entries.Length);
    }

    [SqlFact]
    public async Task ActiveSleepAndFeedAreIndependentAndUnrelatedFeedDoesNotInvalidateSleepFinish()
    {
        var setup = await Setup(enforceSingleActiveTimers: true);
        await setup.Apply(setup.Caregiver, Create(setup, setup.CaregiverGrant,
            Sleep("independent-sleep", "2026-09-19T15:00:00Z")));
        var sleepBeforeFeed = await setup.Entry("independent-sleep");

        await setup.Apply(setup.Other, Create(setup, setup.OtherGrant,
            Feed("independent-feed", "2026-09-19T15:05:00Z", 0, running: true)));

        var sleepAfterFeed = await setup.Entry("independent-sleep");
        Assert.Equal(sleepBeforeFeed.Version, sleepAfterFeed.Version);
        await Code("active_timer_conflict", () => setup.Apply(setup.Owner,
            Create(setup, setup.OwnerGrant, Sleep("duplicate-sleep", "2026-09-19T15:06:00Z"))));
        await Code("active_timer_conflict", () => setup.Apply(setup.Owner,
            Create(setup, setup.OwnerGrant, Feed("duplicate-feed", "2026-09-19T15:07:00Z", 0, running: true))));

        await setup.Apply(setup.Caregiver, Update(setup, setup.CaregiverGrant, sleepBeforeFeed,
            Sleep("independent-sleep", "2026-09-19T15:00:00Z", "2026-09-19T15:30:00Z")));

        var snapshot = await setup.Snapshot();
        var completedSleep = snapshot.Entries.Single(x =>
            x.Entry.GetProperty("id").GetString() == "independent-sleep");
        var activeFeed = snapshot.Entries.Single(x =>
            x.Entry.GetProperty("id").GetString() == "independent-feed");
        Assert.Equal("2026-09-19T15:30:00Z", completedSleep.Entry.GetProperty("end").GetString());
        Assert.Equal(setup.Caregiver.ObjectId, completedSleep.RecordedBy);
        Assert.Equal(setup.Caregiver.ObjectId, completedSleep.EndedBy);
        Assert.True(activeFeed.Entry.GetProperty("feedRunning").GetBoolean());
        Assert.False(activeFeed.Entry.TryGetProperty("end", out _));
    }

    [SqlFact]
    public async Task CrossMemberSubMinuteSleepStopKeepsAttributionAndSharedDeletionRequiresCurrentVersion()
    {
        var setup = await Setup();
        var sleep = Sleep("quick-sleep", "2026-09-19T14:00:00Z");
        await setup.Apply(setup.Caregiver, Create(setup, setup.CaregiverGrant, sleep));
        var active = await setup.Entry("quick-sleep");
        var delete = Delete(setup, setup.OtherGrant, active);

        await setup.Apply(setup.Other, Update(setup, setup.OtherGrant, active,
            Sleep("quick-sleep", "2026-09-19T14:00:00Z", "2026-09-19T14:00:30Z")));

        var completed = await setup.Entry("quick-sleep");
        Assert.Equal("2026-09-19T14:00:30Z", completed.Entry.GetProperty("end").GetString());
        Assert.Equal(setup.Caregiver.ObjectId, completed.RecordedBy);
        Assert.Equal(setup.Other.ObjectId, completed.EndedBy);
        await Code("record_changed", () => setup.Apply(setup.Other, delete));
        await setup.Apply(setup.Other, Delete(setup, setup.OtherGrant, completed));
        Assert.DoesNotContain((await setup.Snapshot()).Entries,
            x => x.Entry.GetProperty("id").GetString() == "quick-sleep");

        var own = Sleep("own-quick-delete", "2026-09-19T14:01:00Z");
        await setup.Apply(setup.Caregiver, Create(setup, setup.CaregiverGrant, own));
        var ownActive = await setup.Entry("own-quick-delete");
        await setup.Apply(setup.Caregiver, Delete(setup, setup.CaregiverGrant, ownActive));
        Assert.DoesNotContain((await setup.Snapshot()).Entries,
            x => x.Entry.GetProperty("id").GetString() == "own-quick-delete");
    }

    private async Task<TimerSetup> Setup(bool enforceSingleActiveTimers = false)
    {
        var scenario = new Scenario(sql);
        scenario.Config.Family.EnforceSingleActiveTimers = enforceSingleActiveTimers;
        var created = await scenario.Call(x => x.CreateFullFamily(scenario.Owner,
            new(Guid.NewGuid(), "family-sharing-v1",
                FullDomainTests.Seed([scenario.Caregiver.Email, scenario.Other.Email], [], [])), default));
        var caregiver = await scenario.Call(x => x.AcceptInvitation(scenario.Caregiver,
            created.Snapshot.Invitations.Single(x => x.Email == scenario.Caregiver.Email).Id,
            new(Guid.NewGuid(), RequiredSchemaVersion: 2), default));
        var other = await scenario.Call(x => x.AcceptInvitation(scenario.Other,
            created.Snapshot.Invitations.Single(x => x.Email == scenario.Other.Email).Id,
            new(Guid.NewGuid(), RequiredSchemaVersion: 2), default));
        return new(scenario, created.Snapshot.Family, caregiver, other);
    }

    private static FullRecordOperation Create(TimerSetup setup, FamilySummary grant, JsonElement entry) =>
        new(Guid.NewGuid(), entry.GetProperty("id").GetString()!, grant.MembershipId,
            setup.HistoryId, "create", "entry", null, entry, null);

    private static FullRecordOperation Update(TimerSetup setup, FamilySummary grant, SharedEntry current,
        JsonElement entry) => new(Guid.NewGuid(), current.Entry.GetProperty("id").GetString()!,
        grant.MembershipId, setup.HistoryId, "update", "entry", current.Version, entry, null);

    private static FullRecordOperation Delete(TimerSetup setup, FamilySummary grant, SharedEntry current) =>
        new(Guid.NewGuid(), current.Entry.GetProperty("id").GetString()!, grant.MembershipId,
            setup.HistoryId, "delete", "entry", current.Version, null, null);

    private static JsonElement Sleep(string id, string start, string? end = null, string note = "") =>
        end is null
            ? JsonSerializer.SerializeToElement(new { id, type = "sleep", start, note })
            : JsonSerializer.SerializeToElement(new { id, type = "sleep", start, end, note });

    private static JsonElement Feed(string id, string start, decimal amount, bool running = false,
        string? end = null) => running
        ? JsonSerializer.SerializeToElement(new
        {
            id, type = "feed", start, feedKind = "formula", amount, feedRunning = true, note = ""
        })
        : JsonSerializer.SerializeToElement(new
        {
            id, type = "feed", start, end, feedKind = "formula", amount, note = ""
        });

    private static async Task Code(string expected, Func<Task> action)
    {
        var error = await Assert.ThrowsAsync<ApiException>(action);
        Assert.Equal(expected, error.Code);
    }

    private static async Task<string> Capture(Func<Task> action)
    {
        try { await action(); return "ok"; }
        catch (ApiException error) { return error.Code; }
    }

    private sealed class TimerSetup(Scenario scenario, FamilySummary ownerGrant,
        FamilySummary caregiverGrant, FamilySummary otherGrant)
    {
        public PilotIdentity Owner => scenario.Owner;
        public PilotIdentity Caregiver => scenario.Caregiver;
        public PilotIdentity Other => scenario.Other;
        public FamilySummary OwnerGrant => ownerGrant;
        public FamilySummary CaregiverGrant => caregiverGrant;
        public FamilySummary OtherGrant => otherGrant;
        public Guid FamilyId => ownerGrant.Id;
        public Guid HistoryId => scenario.Config.Family.HistoryId;
        public Task<FeedReceipt> Apply(PilotIdentity identity, FullRecordOperation operation) =>
            scenario.Call(x => x.ApplyFullRecord(identity, FamilyId, operation, default));
        public Task<FullFamilySnapshot> Snapshot() =>
            scenario.Call(x => x.FullSnapshot(scenario.Owner, FamilyId, default));
        public async Task<SharedEntry> Entry(string id) =>
            (await Snapshot()).Entries.Single(x => x.Entry.GetProperty("id").GetString() == id);
    }
}
