using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;

namespace LittleDays.FamilyApi.Tests;

public sealed class FamilyChildrenSqlTests(SqlFixture sql) : IClassFixture<SqlFixture>
{
    [SqlFact]
    public async Task OldAndNewClientsSharePrimaryRecordsWithoutExposingAdditionalChildren()
    {
        var (s, family, member, child) = await Setup();
        var original = family.Snapshot.Entries[0];
        var oldSave = Change(family, family.Snapshot.Family, original, "primary from the old API");
        var oldReceipt = await s.Call(x => x.ApplyFullRecord(s.Owner, family.FamilyId, oldSave, default));
        var main = await Read(s, family, family.FamilyId);
        Assert.Equal(family.FamilyId, main.Child.Id);
        Assert.Equal("primary from the old API", main.Entries.Single(x => Id(x.Entry) == oldSave.RecordId).Entry.GetProperty("note").GetString());

        var before = await s.Call(x => x.ConditionalFullSnapshot(s.Owner, family.FamilyId, null, default));
        var childSave = ForChild(child, oldSave with { OperationId = Guid.NewGuid(), Kind = "create", BaseVersion = null,
            MembershipId = member.MembershipId, Entry = Note(original.Entry, "same record ID, different child") });
        var saved = await s.Call(x => x.ApplyChildRecord(s.Caregiver, family.FamilyId, child.Id, childSave, default));
        Assert.Equal(child.Id, saved.ChildId);
        Assert.Equal("same record ID, different child", Assert.Single((await Read(s, family, child.Id)).Entries).Entry.GetProperty("note").GetString());
        Assert.Null((await s.Call(x => x.ConditionalFullSnapshot(s.Owner, family.FamilyId, before.ETag, default))).Snapshot);
        Assert.Equal(oldReceipt, await s.Call(x => x.ApplyFullRecord(s.Owner, family.FamilyId, oldSave, default)));
        await Code("operation_reused", () => s.Call(x => x.ApplyChildRecord(s.Caregiver, family.FamilyId, family.FamilyId,
            childSave with { ChildId = family.FamilyId, ChildEpoch = family.FamilyId }, default)));

        var primarySave = ForChild(main.Child, oldSave with { OperationId = Guid.NewGuid(), Entry = Note(original.Entry, "primary from the new API") });
        await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, family.FamilyId, primarySave, default));
        var oldView = await s.Call(x => x.FullSnapshot(s.Owner, family.FamilyId, default));
        Assert.Equal("primary from the new API", oldView.Entries.Single(x => Id(x.Entry) == oldSave.RecordId).Entry.GetProperty("note").GetString());
        Assert.Equal("same record ID, different child", Assert.Single((await Read(s, family, child.Id)).Entries).Entry.GetProperty("note").GetString());
    }

    [SqlFact]
    public async Task SimultaneousTimersAreIndependentAndArchiveInvalidatesOnlyUncommittedIntents()
    {
        var (s, family, _, child) = await Setup();
        s.Config.Family.EnforceSingleActiveTimers = true;
        var primary = (await Read(s, family, family.FamilyId)).Child;
        var timer = Entry(family, family.Snapshot.Family, FullDomainTests.Json(
            """{"id":"timer","type":"sleep","start":"2026-09-01T12:00:00.123+10:00","note":""}"""));
        var inBoth = await Task.WhenAll(
            s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, primary.Id, ForChild(primary, timer), default)),
            s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id, ForChild(child, timer with { OperationId = Guid.NewGuid() }), default)));
        Assert.Equal(primary.Id, inBoth[0].ChildId);
        var secondTimer = Entry(family, family.Snapshot.Family, FullDomainTests.Json(
            """{"id":"timer-2","type":"sleep","start":"2026-09-01T12:05:00+10:00","note":""}"""));
        await Code("active_timer_conflict", () => s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id, ForChild(child, secondTimer), default)));
        var running = await Read(s, family, child.Id);
        Assert.Equal(inBoth[0].OperationId, (await Read(s, family, primary.Id)).Child.SleepStartId);
        Assert.Equal(inBoth[1].OperationId, running.Child.SleepStartId);
        await Code("active_timer_conflict", () => Archive(s, family, running.Child, true));
        var finished = ForChild(child, timer with { OperationId = Guid.NewGuid(), Kind = "update", BaseVersion = Assert.Single(running.Entries).Version,
            TimerCompletion = "sleep", Entry = FullDomainTests.Json(
                """{"id":"timer","type":"sleep","start":"2026-09-01T12:00:00.123+10:00","end":"2026-09-01T12:33:00+10:00","note":""}""") });
        var committed = await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id, finished, default));
        var lateStop = await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id,
            ForChild(child, finished.Operation with { OperationId = Guid.NewGuid() }), default));
        var lateStart = await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id,
            ForChild(child, secondTimer with { OperationId = Guid.NewGuid(), ObservedSleepStartId = Guid.Empty }), default));
        Assert.True(lateStop.SleepActionIgnored);
        Assert.True(lateStart.SleepActionIgnored);
        Assert.Equal(committed.Revision, lateStop.Revision);
        Assert.Equal(committed.Revision, lateStart.Revision);
        var archived = await Archive(s, family, (await Read(s, family, child.Id)).Child, true);
        Assert.NotNull(archived.ArchivedAt);
        Assert.Equal(s.Owner.ObjectId, Assert.Single((await Read(s, family, child.Id)).Entries).EndedBy);
        Assert.Equal(committed, await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id, finished, default)));
        await Code("child_epoch_changed", () => s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id, ForChild(child, secondTimer), default)));
        var restored = await Archive(s, family, archived, false);
        Assert.NotEqual(child.Epoch, restored.Epoch);
        Assert.Null(restored.ArchivedAt);
        Assert.Single((await Read(s, family, child.Id)).Entries);
        Assert.Contains((await Read(s, family, primary.Id)).Entries, x => Id(x.Entry) == "timer" && !x.Entry.TryGetProperty("end", out _));
    }

    [SqlFact]
    public async Task PrimaryArchivePreservesLegacyReadsAndReceiptsAndFencesNewWrites()
    {
        var (s, family, member, child) = await Setup();
        await Archive(s, family, child, true);
        var primary = (await Read(s, family, family.FamilyId)).Child;
        var record = family.Snapshot.Entries[0];
        var applied = Change(family, family.Snapshot.Family, record, "keep first save");
        var firstReceipt = await s.Call(x => x.ApplyFullRecord(s.Owner, family.FamilyId, applied, default));
        var timer = Entry(family, family.Snapshot.Family, FullDomainTests.Json(
            """{"id":"primary-timer","type":"sleep","start":"2026-09-01T12:00:00+10:00","note":""}"""));
        await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, primary.Id, ForChild(primary, timer), default));
        var running = await Read(s, family, primary.Id);
        await Code("active_timer_conflict", () => Archive(s, family, running.Child, true));
        var stop = timer with { OperationId = Guid.NewGuid(), Kind = "update", TimerCompletion = "sleep",
            BaseVersion = running.Entries.Single(x => Id(x.Entry) == timer.RecordId).Version,
            Entry = FullDomainTests.Json("""{"id":"primary-timer","type":"sleep","start":"2026-09-01T12:00:00+10:00","end":"2026-09-01T12:20:00+10:00","note":""}""") };
        var done = ForChild(primary, stop);
        var wakeReceipt = await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, primary.Id, done, default));
        var before = await Read(s, family, primary.Id);
        var request = new ArchiveFamilyChildRequest(Guid.NewGuid(), family.MembershipId, family.HistoryId,
            primary.Id, before.Child.Epoch, before.Child.ProfileVersion, true);
        await Code("forbidden", () => s.Call(x => x.ArchiveChild(s.Caregiver, family.FamilyId, primary.Id,
            request with { OperationId = Guid.NewGuid(), MembershipId = member.MembershipId }, default)));
        var archived = await s.Call(x => x.ArchiveChild(s.Owner, family.FamilyId, primary.Id, request, default));
        Assert.Equal(archived, await s.Call(x => x.ArchiveChild(s.Owner, family.FamilyId, primary.Id, request, default)));
        Assert.Equal(primary.Id, archived.Id);
        Assert.NotEqual(primary.Epoch, archived.Epoch);
        Assert.NotNull(archived.ArchivedAt);
        var directory = await s.Call(x => x.Children(s.Owner, family.FamilyId, default));
        Assert.True(directory.CanArchivePrimary);
        Assert.All(directory.Children, item => Assert.NotNull(item.ArchivedAt));
        Assert.False((await s.Call(x => x.Children(s.Caregiver, family.FamilyId, default))).CanArchivePrimary);

        var legacyView = await s.Call(x => x.FullSnapshot(s.Caregiver, family.FamilyId, default));
        Assert.Equal(before.Entries.Select(x => (Id(x.Entry), x.Version)), legacyView.Entries.Select(x => (Id(x.Entry), x.Version)));
        Assert.Equal(firstReceipt, await s.Call(x => x.ApplyFullRecord(s.Owner, family.FamilyId, applied, default)));
        Assert.Equal(wakeReceipt, await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, primary.Id, done, default)));
        var retry = applied with { OperationId = Guid.NewGuid() };
        await Code("child_archived", () => s.Call(x => x.ApplyFullRecord(s.Owner, family.FamilyId, retry, default)));
        var legacyProfile = new FullProfileRequest(Guid.NewGuid(), family.MembershipId, family.HistoryId, archived.ProfileVersion,
            FullDomainTests.Json("""{"name":"Restored primary","birthDate":"","sex":"unspecified"}"""));
        await Code("child_archived", () => s.Call(x => x.UpdateFullProfile(s.Owner, family.FamilyId, legacyProfile, default)));
        await Code("child_archived", () => s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, primary.Id,
            ForChild(archived, retry), default)));

        var restored = await Archive(s, family, archived, false);
        Assert.Null(restored.ArchivedAt);
        Assert.Equal(primary.Id, restored.Id);
        Assert.NotEqual(archived.Epoch, restored.Epoch);
        await Code("child_epoch_changed", () => s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, primary.Id,
            ForChild(primary, retry), default)));
        await s.Call(x => x.ApplyFullRecord(s.Owner, family.FamilyId, retry, default));
        var currentProfileVersion = (await Read(s, family, primary.Id)).Child.ProfileVersion;
        await s.Call(x => x.UpdateFullProfile(s.Owner, family.FamilyId,
            legacyProfile with { BaseVersion = currentProfileVersion }, default));
        Assert.Equal("Restored primary", (await Read(s, family, primary.Id)).Child.Profile.Name);
    }

    [SqlFact]
    public async Task ChildScopeRetainsLastSaveFirstDeleteAndOriginalAttribution()
    {
        var (s, family, member, child) = await Setup();
        var created = Entry(family, family.Snapshot.Family, family.Snapshot.Entries[0].Entry);
        await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id, ForChild(child, created), default));
        var entry = Assert.Single((await Read(s, family, child.Id)).Entries);
        var left = Change(family, family.Snapshot.Family, entry, "owner write");
        var right = Change(family, member, entry, "caregiver write");
        var updates = await Task.WhenAll(
            s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id, ForChild(child, left), default)),
            s.Call(x => x.ApplyChildRecord(s.Caregiver, family.FamilyId, child.Id, ForChild(child, right), default)));
        var result = Assert.Single((await Read(s, family, child.Id)).Entries);
        var memberWon = long.Parse(updates[1].Revision, System.Globalization.CultureInfo.InvariantCulture) >
            long.Parse(updates[0].Revision, System.Globalization.CultureInfo.InvariantCulture);
        Assert.Equal(memberWon ? "caregiver write" : "owner write", result.Entry.GetProperty("note").GetString());
        Assert.Equal(s.Owner.ObjectId, result.RecordedBy);
        Assert.Equal(memberWon ? s.Caregiver.ObjectId : s.Owner.ObjectId, result.LastEditedBy);

        var deletion = ForChild(child, right with { OperationId = Guid.NewGuid(), Kind = "delete", Entry = null,
            EditPolicy = RecordEditingPolicy.FirstDeleteWins });
        var first = await s.Call(x => x.ApplyChildRecord(s.Caregiver, family.FamilyId, child.Id, deletion, default));
        var second = await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id,
            ForChild(child, deletion.Operation with { OperationId = Guid.NewGuid(), MembershipId = family.MembershipId }), default));
        Assert.Equal(first.Revision, second.Revision);
        Assert.Empty((await Read(s, family, child.Id)).Entries);
        await Code("record_changed", () => s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id,
            ForChild(child, left with { OperationId = Guid.NewGuid() }), default)));
        await using var db = sql.Open();
        var row = await db.FamilyChildRecords.SingleAsync(x => x.FamilyId == family.FamilyId && x.ChildId == child.Id);
        Assert.True(row.Deleted);
        Assert.Equal(s.Caregiver.ObjectId, row.LastEditedBy);
    }

    [SqlFact]
    public async Task MultiChildImportKeepsExactSeedDigestsAndEveryRecordCollectionAcrossRetries()
    {
        var s = new Scenario(sql);
        s.Config.Children.AllowAdditionalChildren = true;
        var source = JsonNode.Parse(FullDomainTests.Seed().GetRawText())!;
        source["extrasSchemaVersion"] = 1;
        source["extraRecords"] = JsonNode.Parse("""[{"id":"avatar","kind":"avatar","dataUrl":null}]""");
        var seed = FullDomainTests.Json(source.ToJsonString());
        var request = new CreateMultiChildFamilyRequest(Guid.NewGuid(), "family-sharing-multi-child-v1",
            FullDomainTests.Seed([s.Caregiver.Email]), [new(Guid.NewGuid(), seed)]);
        var imported = await s.Call(x => x.CreateMultiChildFamily(s.Owner, request, default));
        var receipt = Assert.Single(imported.AdditionalChildren);
        Assert.Equal(request.AdditionalSeeds[0].LocalChildId, receipt.LocalChildId);
        Assert.Equal(Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(seed.GetRawText()))).ToLowerInvariant(), receipt.SeedDigest);
        var snapshot = await Read(s, imported.Primary, receipt.ChildId);
        var expected = FullDomainValidation.Seed(seed);
        Assert.Equal(expected.Entries.Select(x => x.GetRawText()).Order(), snapshot.Entries.Select(x => x.Entry.GetRawText()).Order());
        Assert.Equal(Assert.Single(expected.CareRecords).GetRawText(), Assert.Single(snapshot.CareRecords).Record.GetRawText());
        Assert.Equal(Assert.Single(expected.ExtraRecords).GetRawText(), Assert.Single(snapshot.ExtraRecords).Record.GetRawText());
        s.Config.Children.AllowAdditionalChildren = false;
        Assert.Equal(receipt, Assert.Single((await s.Call(x => x.CreateMultiChildFamily(s.Owner, request, default))).AdditionalChildren));
        await Code("operation_reused", () => s.Call(x => x.CreateMultiChildFamily(s.Owner, request with
            { AdditionalSeeds = [new(Guid.NewGuid(), seed)] }, default)));
        Assert.Equal(2, (await s.Call(x => x.Children(s.Owner, imported.Primary.FamilyId, default))).Children.Length);
    }

    [SqlFact]
    public async Task DirectoryAdvertisesOnlyChildPhotoVersionsAndReminderPresence()
    {
        var (s, family, member, child) = await Setup();
        var photo = FullDomainTests.Json("""{"id":"avatar","kind":"avatar","dataUrl":"data:image/jpeg;base64,/9j/AA=="}""");
        var reminder = FullDomainTests.Json("""
            {"id":"feed-reminder","kind":"reminder","settings":{"kind":"feed","mode":"after-feed",
                "title":"Feed","minutes":30,"dailyTime":"","silent":true}}
            """);
        foreach (var record in new[] { photo, reminder })
        {
            var operation = new FullRecordOperation(Guid.NewGuid(), Id(record), family.MembershipId, family.HistoryId,
                "create", "extra", null, null, null, ExtraRecord: record);
            await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id, ForChild(child, operation), default));
        }
        var directory = await s.Call(x => x.Children(s.Caregiver, family.FamilyId, default));
        var listed = directory.Children.Single(item => item.Id == child.Id);
        Assert.True(listed.HasReminders);
        Assert.NotNull(listed.AvatarVersion);
        Assert.Null(directory.Children.Single(item => item.IsPrimary).AvatarVersion);
        var inherited = await s.Call(x => x.ChildAvatar(s.Caregiver, family.FamilyId, child.Id, default));
        Assert.Equal(child.Id, inherited.ChildId);
        Assert.Equal(member.MembershipId, inherited.MembershipId);
        Assert.Equal(listed.AvatarVersion, inherited.Avatar!.Version);
        Assert.Equal(photo.GetProperty("dataUrl").GetString(), inherited.Avatar.Record.GetProperty("dataUrl").GetString());
        await Archive(s, family, listed, true);
        await Code("child_archived", () => s.Call(x => x.ChildAvatar(s.Caregiver, family.FamilyId, child.Id, default)));
    }

    [SqlFact]
    public async Task ChildHttpReadsReauthorizeMatchScopeAndShareTheRecoveryGate()
    {
        var (s, family, member, child) = await Setup();
        await using var host = new TestHost(s.Config, sql.ConnectionString);
        using var client = host.CreateClient();
        var path = $"/v3/families/{family.FamilyId}/children/{child.Id}/snapshot";
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(path)).StatusCode);
        client.DefaultRequestHeaders.Authorization = new("Bearer", host.Token(s.Caregiver));
        var first = await client.GetAsync(path);
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(child.Id, (await first.Content.ReadFromJsonAsync<FamilyChildSnapshot>())!.Child.Id);
        client.DefaultRequestHeaders.IfNoneMatch.Add(first.Headers.ETag!);
        Assert.Equal(HttpStatusCode.NotModified, (await client.GetAsync(path)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync($"/v3/families/{family.FamilyId}/children/{family.FamilyId}/snapshot")).StatusCode);
        await s.Call(x => x.RemoveMember(s.Owner, family.FamilyId, s.Caregiver.ObjectId,
            s.Context(family.Snapshot.Family, target: member.MembershipId), default));
        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync(path)).StatusCode);
        await using var maintenance = new TestHost(s.Config, sql.ConnectionString,
            new Dictionary<string, string?> { ["Recovery:Blocked"] = "true" });
        using var paused = maintenance.CreateClient();
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await paused.GetAsync(path)).StatusCode);
    }

    [SqlFact]
    public async Task DeletedAccountLeavesChildRecordsAndTombstonesUntilFamilyClosure()
    {
        var (s, family, member, child) = await Setup();
        var entry = Entry(family, member, family.Snapshot.Entries[0].Entry);
        var removed = Entry(family, member, family.Snapshot.Entries[1].Entry);
        foreach (var record in new[] { entry, removed })
            await s.Call(x => x.ApplyChildRecord(s.Caregiver, family.FamilyId, child.Id, ForChild(child, record), default));
        var before = await Read(s, family, child.Id);
        await s.Call(x => x.ApplyChildRecord(s.Caregiver, family.FamilyId, child.Id, ForChild(child, removed with
        {
            OperationId = Guid.NewGuid(), Kind = "delete", Entry = null,
            BaseVersion = before.Entries.Single(e => Id(e.Entry) == removed.RecordId).Version
        }), default));
        await s.Call(x => x.DeleteAccount(s.Caregiver, new(Guid.NewGuid(), new string('a', 64)), default));
        await using (var db = sql.Open())
            await new DeletionProcessor(db, s.Config, TimeProvider.System, new UnconfiguredAccountIdentityDeletion()).Process(default);
        var after = await Read(s, family, child.Id);
        var retained = Assert.Single(after.Entries);
        Assert.Equal(entry.Entry!.Value.GetRawText(), retained.Entry.GetRawText());
        Assert.Equal(Guid.Empty, retained.RecordedBy);
        Assert.Equal(Guid.Empty, retained.LastEditedBy);
        Assert.NotEqual(before.Child.Revision, after.Child.Revision);
        await using (var db = sql.Open())
        {
            var tombstone = await db.FamilyChildRecords.SingleAsync(x => x.FamilyId == family.FamilyId && x.ChildId == child.Id && x.Id == removed.RecordId);
            Assert.True(tombstone.Deleted);
            Assert.Equal(Guid.Empty, tombstone.LastEditedBy);
        }
        await s.Call(x => x.CloseFamily(s.Owner, family.FamilyId, s.Context(family.Snapshot.Family), default));
        await Code("membership_revoked", () => Read(s, family, child.Id));
        await using (var db = sql.Open())
        {
            await new DeletionProcessor(db, s.Config, TimeProvider.System, new UnconfiguredAccountIdentityDeletion()).Process(default);
            Assert.False(await db.FamilyChildRecords.AnyAsync(x => x.FamilyId == family.FamilyId));
            Assert.False(await db.FamilyChildren.AnyAsync(x => x.FamilyId == family.FamilyId));
        }
    }

    [SqlFact]
    public async Task InvalidSeedDoesNotCreatePartialFamilyOrConsumeInvitation()
    {
        var s = new Scenario(sql);
        s.Config.Children.AllowAdditionalChildren = true;
        var broken = JsonNode.Parse(FullDomainTests.Seed().GetRawText())!;
        broken["counts"]!["total"] = 100;
        var operation = new CreateMultiChildFamilyRequest(Guid.NewGuid(), "family-sharing-multi-child-v1",
            FullDomainTests.Seed([s.Caregiver.Email]),
            [new(Guid.NewGuid(), FullDomainTests.Seed()), new(Guid.NewGuid(), FullDomainTests.Json(broken.ToJsonString()))]);
        await Code("invalid_input", () => s.Call(x => x.CreateMultiChildFamily(s.Owner, operation, default)));
        Assert.Empty((await s.Call(x => x.Me(s.Owner, default))).Families);
        Assert.Empty((await s.Call(x => x.Me(s.Caregiver, default))).PendingInvitations);
        await using var db = sql.Open();
        Assert.False(await db.Operations.AnyAsync(x => x.OperationId == operation.OperationId));
    }

    [SqlFact]
    public async Task SqlFailureDuringAdditionalImportRollsBackTheEntireActivation()
    {
        var s = new Scenario(sql);
        s.Config.Children.AllowAdditionalChildren = true;
        var source = Note(FullDomainTests.Seed().GetProperty("source").GetProperty("entries")[0], "Synthetic failure");
        var entry = JsonNode.Parse(source.GetRawText())!;
        entry["id"] = "forced-child-rollback";
        var request = new CreateMultiChildFamilyRequest(Guid.NewGuid(), "family-sharing-multi-child-v1",
            FullDomainTests.Seed([s.Caregiver.Email]), [new(Guid.NewGuid(), FullDomainTests.Seed(
                entries: [FullDomainTests.Json(entry.ToJsonString())]))]);
        await using var db = sql.Open();
        await db.Database.ExecuteSqlRawAsync("""
            ALTER TABLE dbo.FamilyChildRecords ADD CONSTRAINT CK_TestForceChildRollback CHECK (Id <> 'forced-child-rollback')
            """);
        try
        {
            await Assert.ThrowsAsync<DbUpdateException>(() => s.Call(x => x.CreateMultiChildFamily(s.Owner, request, default)));
            Assert.Empty((await s.Call(x => x.Me(s.Owner, default))).Families);
            Assert.Empty((await s.Call(x => x.Me(s.Caregiver, default))).PendingInvitations);
            Assert.False(await db.Operations.AnyAsync(x => x.OperationId == request.OperationId));
            Assert.False(await db.FamilyChildRecords.AnyAsync(x => x.RecordedBy == s.Owner.ObjectId));
            Assert.False(await db.FamilyRecords.AnyAsync(x => x.RecordedBy == s.Owner.ObjectId));
        }
        finally
        {
            await db.Database.ExecuteSqlRawAsync("ALTER TABLE dbo.FamilyChildRecords DROP CONSTRAINT CK_TestForceChildRollback");
        }
        var retried = await s.Call(x => x.CreateMultiChildFamily(s.Owner, request, default));
        Assert.Single((await Read(s, retried.Primary, Assert.Single(retried.AdditionalChildren).ChildId)).Entries);
    }

    private async Task<(Scenario, CreateFullFamilyResult, FamilySummary, FamilyChild)> Setup()
    {
        var s = new Scenario(sql);
        var family = await s.Call(x => x.CreateFullFamily(s.Owner, new(Guid.NewGuid(), "family-sharing-v1",
            FullDomainTests.Seed([s.Caregiver.Email])), default));
        var member = await s.Call(x => x.AcceptInvitation(s.Caregiver, Assert.Single(family.Snapshot.Invitations).Id, new(Guid.NewGuid()), default));
        var request = new CreateFamilyChildRequest(Guid.NewGuid(), family.MembershipId, family.HistoryId,
            FullDomainTests.Json("""{"name":"Second child","birthDate":"2026-01-01","sex":"unspecified"}"""));
        await Code("child_creation_disabled", () => s.Call(x => x.CreateChild(s.Owner, family.FamilyId, request, default)));
        s.Config.Children.AllowAdditionalChildren = true;
        await Code("forbidden", () => s.Call(x => x.CreateChild(s.Caregiver, family.FamilyId, request with { MembershipId = member.MembershipId }, default)));
        var child = await s.Call(x => x.CreateChild(s.Owner, family.FamilyId, request, default));
        Assert.Equal(child, await s.Call(x => x.CreateChild(s.Owner, family.FamilyId, request, default)));
        return (s, family, member, child);
    }

    private static Task<FamilyChild> Archive(Scenario s, CreateFullFamilyResult family, FamilyChild child, bool archive) =>
        s.Call(x => x.ArchiveChild(s.Owner, family.FamilyId, child.Id,
            new(Guid.NewGuid(), family.MembershipId, family.HistoryId, child.Id, child.Epoch, child.ProfileVersion, archive), default));

    private static async Task<FamilyChildSnapshot> Read(Scenario s, CreateFullFamilyResult family, Guid id) =>
        (await s.Call(x => x.ConditionalChildSnapshot(s.Owner, family.FamilyId, id, null, default))).Snapshot!;

    private static string Id(JsonElement entry) => entry.GetProperty("id").GetString()!;
    private static FullRecordOperation Entry(CreateFullFamilyResult family, FamilySummary grant, JsonElement entry) =>
        new(Guid.NewGuid(), Id(entry), grant.MembershipId, family.HistoryId, "create", "entry", null, entry, null);
    private static FullRecordOperation Change(CreateFullFamilyResult family, FamilySummary grant, SharedEntry entry, string note) =>
        new(Guid.NewGuid(), Id(entry.Entry), grant.MembershipId, family.HistoryId, "update", "entry", entry.Version,
            Note(entry.Entry, note), null, EditPolicy: RecordEditingPolicy.LastServerSaveWins);
    private static JsonElement Note(JsonElement entry, string note)
    {
        var copy = JsonNode.Parse(entry.GetRawText())!;
        copy["note"] = note;
        return FullDomainTests.Json(copy.ToJsonString());
    }
    private static FamilyChildRecordOperation ForChild(FamilyChild child, FullRecordOperation operation) => new(child.Id, child.Epoch, operation);
    private static async Task Code(string expected, Func<Task> action) =>
        Assert.Equal(expected, (await Assert.ThrowsAsync<ApiException>(action)).Code);
}
