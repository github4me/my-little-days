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
            Assert.False(await db.FamilyDeletedChildren.AnyAsync(x => x.FamilyId == family.FamilyId));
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

    [SqlFact]
    public async Task OwnerPermanentlyDeletesAnAdditionalChildWithoutTouchingOtherChildren()
    {
        var (s, family, member, child) = await Setup();
        var entry = Entry(family, family.Snapshot.Family, family.Snapshot.Entries[0].Entry);
        await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id, ForChild(child, entry), default));
        var sibling = await s.Call(x => x.CreateChild(s.Owner, family.FamilyId, new(Guid.NewGuid(), family.MembershipId, family.HistoryId,
            FullDomainTests.Json("""{"name":"Third child","birthDate":"","sex":"unspecified"}""")), default));
        await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, sibling.Id,
            ForChild(sibling, entry with { OperationId = Guid.NewGuid() }), default));
        var primaryBefore = await Read(s, family, family.FamilyId);
        var current = (await Read(s, family, child.Id)).Child;
        var request = new DeleteFamilyChildRequest(Guid.NewGuid(), family.MembershipId, family.HistoryId,
            child.Id, current.Epoch, current.ProfileVersion);

        Assert.False(s.Config.Children.AllowChildDeletion);
        Assert.False((await s.Call(x => Task.FromResult(x.ChildCapabilities()))).CanDeleteChild);
        Assert.False((await s.Call(x => x.Children(s.Owner, family.FamilyId, default))).CanDeleteChild);
        await Code("child_deletion_disabled", () => s.Call(x => x.DeleteChild(s.Owner, family.FamilyId, child.Id, request, default)));
        s.Config.Children.AllowChildDeletion = true;
        Assert.True((await s.Call(x => Task.FromResult(x.ChildCapabilities()))).CanDeleteChild);
        await Code("forbidden", () => s.Call(x => x.DeleteChild(s.Caregiver, family.FamilyId, child.Id,
            request with { OperationId = Guid.NewGuid(), MembershipId = member.MembershipId }, default)));
        await Code("child_epoch_changed", () => s.Call(x => x.DeleteChild(s.Owner, family.FamilyId, child.Id,
            request with { OperationId = Guid.NewGuid(), ChildEpoch = Guid.NewGuid() }, default)));
        await Code("profile_changed", () => s.Call(x => x.DeleteChild(s.Owner, family.FamilyId, child.Id,
            request with { OperationId = Guid.NewGuid(), BaseVersion = primaryBefore.Child.ProfileVersion }, default)));
        await Code("invalid_input", () => s.Call(x => x.DeleteChild(s.Owner, family.FamilyId, sibling.Id, request, default)));
        Assert.Single((await Read(s, family, child.Id)).Entries);

        var deleted = await s.Call(x => x.DeleteChild(s.Owner, family.FamilyId, child.Id, request, default));
        Assert.Equal(child.Id, deleted.ChildId);
        Assert.Equal(deleted, await s.Call(x => x.DeleteChild(s.Owner, family.FamilyId, child.Id, request, default)));
        await Code("operation_reused", () => s.Call(x => x.DeleteChild(s.Owner, family.FamilyId, child.Id,
            request with { ChildEpoch = Guid.NewGuid() }, default)));
        await Code("child_not_found", () => s.Call(x => x.DeleteChild(s.Owner, family.FamilyId, child.Id,
            request with { OperationId = Guid.NewGuid() }, default)));

        foreach (var reader in new[] { s.Owner, s.Caregiver })
        {
            var directory = await s.Call(x => x.Children(reader, family.FamilyId, default));
            Assert.Equal(new[] { family.FamilyId, sibling.Id }.Order(), directory.Children.Select(x => x.Id).Order());
            Assert.All(directory.Children, item => Assert.Null(item.DeletedAt));
            Assert.Equal(child.Id, Assert.Single(directory.DeletedChildIds!));
            Assert.Equal(reader == s.Owner, directory.CanDeleteChild);
        }
        // An older app that still holds this child sees ordinary "not found" answers.
        await Code("child_not_found", () => Read(s, family, child.Id));
        await Code("child_not_found", () => s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id,
            ForChild(current, entry with { OperationId = Guid.NewGuid() }), default)));
        Assert.Equal(404, (await Assert.ThrowsAsync<ApiException>(() => s.Call(x => x.ApplyChildRecord(s.Caregiver, family.FamilyId, child.Id,
            ForChild(current, entry with { OperationId = Guid.NewGuid(), MembershipId = member.MembershipId }), default)))).Status);
        Assert.Equal(404, (await Assert.ThrowsAsync<ApiException>(() => Archive(s, family, current, false))).Status);
        await Code("child_not_found", () => s.Call(x => x.ChildAvatar(s.Owner, family.FamilyId, child.Id, default)));
        await Code("child_not_found", () => Archive(s, family, current, true));
        Assert.Single((await Read(s, family, sibling.Id)).Entries);
        var primaryAfter = await Read(s, family, family.FamilyId);
        Assert.Equal(primaryBefore.Entries.Select(x => (Id(x.Entry), x.Version)), primaryAfter.Entries.Select(x => (Id(x.Entry), x.Version)));
        Assert.Equal(primaryBefore.Child, primaryAfter.Child);
        await using (var db = sql.Open())
        {
            Assert.False(await db.FamilyChildRecords.AnyAsync(x => x.FamilyId == family.FamilyId && x.ChildId == child.Id));
            Assert.False(await db.FamilyChildren.AnyAsync(x => x.FamilyId == family.FamilyId && x.Id == child.Id));
            var marker = await db.FamilyDeletedChildren.SingleAsync(x => x.FamilyId == family.FamilyId);
            Assert.Equal(child.Id, marker.ChildId);
            Assert.Equal(deleted.DeletedAt, marker.DeletedAt);
            Assert.Equal("delete-child-v3", (await db.Operations.SingleAsync(x => x.OperationId == request.OperationId)).Action);
        }
        // The removed child's place is available again.
        s.Config.Children.MaxChildren = 3;
        Assert.True((await s.Call(x => x.Children(s.Owner, family.FamilyId, default))).CanAddChild);
        var replacement = await s.Call(x => x.CreateChild(s.Owner, family.FamilyId, new(Guid.NewGuid(), family.MembershipId, family.HistoryId,
            FullDomainTests.Json("""{"name":"Replacement","birthDate":"","sex":"unspecified"}""")), default));
        Assert.NotEqual(child.Id, replacement.Id);
        Assert.Empty((await Read(s, family, replacement.Id)).Entries);
    }

    [SqlFact]
    public async Task RunningTimerBlocksDeletingAnActiveChildAndAHiddenChildIsDeletedDirectly()
    {
        var (s, family, member, child) = await Setup();
        s.Config.Children.AllowChildDeletion = true;
        var timer = Entry(family, family.Snapshot.Family, FullDomainTests.Json(
            """{"id":"timer","type":"sleep","start":"2026-09-01T12:00:00+10:00","note":""}"""));
        await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id, ForChild(child, timer), default));
        var running = await Read(s, family, child.Id);
        await Code("active_timer_conflict", () => Delete(s, family, running.Child));
        Assert.Single((await Read(s, family, child.Id)).Entries);
        var stop = ForChild(child, timer with { OperationId = Guid.NewGuid(), Kind = "update", TimerCompletion = "sleep",
            BaseVersion = Assert.Single(running.Entries).Version, Entry = FullDomainTests.Json(
                """{"id":"timer","type":"sleep","start":"2026-09-01T12:00:00+10:00","end":"2026-09-01T12:30:00+10:00","note":""}""") });
        await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id, stop, default));
        var hidden = await Archive(s, family, (await Read(s, family, child.Id)).Child, true);
        Assert.NotNull(hidden.ArchivedAt);
        await Code("child_epoch_changed", () => Delete(s, family, running.Child));

        var deleted = await Delete(s, family, hidden);
        Assert.Equal(child.Id, deleted.ChildId);
        var directory = await s.Call(x => x.Children(s.Owner, family.FamilyId, default));
        Assert.Equal(family.FamilyId, Assert.Single(directory.Children).Id);
        Assert.Equal(child.Id, Assert.Single(directory.DeletedChildIds!));
        await using (var db = sql.Open())
        {
            Assert.False(await db.FamilyChildRecords.AnyAsync(x => x.FamilyId == family.FamilyId));
            Assert.True(await db.FamilyDeletedChildren.AnyAsync(x => x.FamilyId == family.FamilyId));
        }
        // Closing the family also removes the remaining opaque marker.
        await s.Call(x => x.RemoveMember(s.Owner, family.FamilyId, s.Caregiver.ObjectId,
            s.Context(family.Snapshot.Family, target: member.MembershipId), default));
        await s.Call(x => x.CloseFamily(s.Owner, family.FamilyId, s.Context(family.Snapshot.Family), default));
        await using (var db = sql.Open())
        {
            await new DeletionProcessor(db, s.Config, TimeProvider.System, new UnconfiguredAccountIdentityDeletion()).Process(default);
            Assert.False(await db.FamilyDeletedChildren.AnyAsync(x => x.FamilyId == family.FamilyId));
            Assert.NotNull((await db.Families.SingleAsync(x => x.Id == family.FamilyId)).PurgedAt);
        }
    }

    [SqlFact]
    public async Task OwnerDeletesTheOriginalChildWhileOlderRoutesStayReadableAndFenced()
    {
        var (s, family, member, child) = await Setup();
        s.Config.Children.AllowChildDeletion = true;
        var entry = Entry(family, family.Snapshot.Family, family.Snapshot.Entries[0].Entry);
        await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id, ForChild(child, entry), default));
        var before = await Read(s, family, family.FamilyId);
        Assert.NotEmpty(before.Entries);
        Assert.NotEmpty(before.CareRecords);
        var primary = before.Child;
        var request = new DeleteFamilyChildRequest(Guid.NewGuid(), family.MembershipId, family.HistoryId,
            primary.Id, primary.Epoch, primary.ProfileVersion);
        await Code("forbidden", () => s.Call(x => x.DeleteChild(s.Caregiver, family.FamilyId, primary.Id,
            request with { OperationId = Guid.NewGuid(), MembershipId = member.MembershipId }, default)));
        var legacyBefore = await s.Call(x => x.ConditionalFullSnapshot(s.Caregiver, family.FamilyId, null, default));

        var deleted = await s.Call(x => x.DeleteChild(s.Owner, family.FamilyId, primary.Id, request, default));
        Assert.Equal(primary.Id, deleted.ChildId);
        Assert.Equal(deleted, await s.Call(x => x.DeleteChild(s.Owner, family.FamilyId, primary.Id, request, default)));

        var directory = await s.Call(x => x.Children(s.Caregiver, family.FamilyId, default));
        // Released apps require exactly one original-child entry in the directory.
        var listed = Assert.Single(directory.Children, x => x.IsPrimary);
        Assert.Equal(deleted.DeletedAt, listed.DeletedAt);
        Assert.Equal(deleted.DeletedAt, listed.ArchivedAt);
        Assert.NotEqual(primary.Epoch, listed.Epoch);
        Assert.NotEqual(primary.Revision, listed.Revision);
        Assert.Equal(new FullFamilyProfile("Baby", "", "unspecified"), listed.Profile);
        Assert.Equal(Guid.Empty, listed.SleepStartId);
        Assert.Empty(directory.DeletedChildIds!);
        var survivor = directory.Children.Single(x => x.Id == child.Id);
        Assert.Null(survivor.DeletedAt);
        Assert.Null(survivor.ArchivedAt);
        var ownerDirectory = await s.Call(x => x.Children(s.Owner, family.FamilyId, default));
        Assert.False(ownerDirectory.CanArchivePrimary);
        Assert.True(ownerDirectory.CanDeleteChild);

        // Older single-child apps still read a valid, empty original profile.
        var legacy = await s.Call(x => x.ConditionalFullSnapshot(s.Caregiver, family.FamilyId, legacyBefore.ETag, default));
        Assert.NotNull(legacy.Snapshot);
        Assert.Empty(legacy.Snapshot.Entries);
        Assert.Empty(legacy.Snapshot.CareRecords);
        Assert.Empty(legacy.Snapshot.ExtraRecords ?? []);
        Assert.Equal("Baby", legacy.Snapshot.Family.BabyName);
        Assert.Equal("Baby", legacy.Snapshot.Profile.Name);
        Assert.True(long.Parse(legacy.Snapshot.Revision, System.Globalization.CultureInfo.InvariantCulture) >
            long.Parse(legacyBefore.Snapshot!.Revision, System.Globalization.CultureInfo.InvariantCulture));
        Assert.Null(legacy.Snapshot.Family.BabyBirthDate);
        Assert.Equal(listed.Profile, FullDomainValidation.Profile(
            JsonSerializer.SerializeToElement(legacy.Snapshot.Profile, new JsonSerializerOptions(JsonSerializerDefaults.Web))));
        Assert.Empty((await s.Call(x => x.SleepFeedSnapshot(s.Caregiver, family.FamilyId, default))).Entries);
        var emptied = await Read(s, family, primary.Id);
        Assert.Empty(emptied.Entries);
        Assert.Empty(emptied.CareRecords);
        Assert.Empty(emptied.ExtraRecords);
        Assert.Empty((await s.Call(x => x.ConditionalChildSleepFeed(s.Owner, family.FamilyId, primary.Id, null, default))).Snapshot!.Entries);

        var write = entry with { OperationId = Guid.NewGuid() };
        await Code("child_archived", () => s.Call(x => x.ApplyFullRecord(s.Owner, family.FamilyId, write, default)));
        await Code("child_archived", () => s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, primary.Id, ForChild(listed, write), default)));
        await Code("child_epoch_changed", () => s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, primary.Id, ForChild(primary, write), default)));
        await Code("child_archived", () => s.Call(x => x.UpdateFullProfile(s.Owner, family.FamilyId,
            new FullProfileRequest(Guid.NewGuid(), family.MembershipId, family.HistoryId, listed.ProfileVersion,
                FullDomainTests.Json("""{"name":"Returned","birthDate":"","sex":"unspecified"}""")), default)));
        await Code("child_archived", () => s.Call(x => x.UpdateChild(s.Owner, family.FamilyId, primary.Id,
            new(Guid.NewGuid(), family.MembershipId, family.HistoryId, primary.Id, listed.Epoch, listed.ProfileVersion,
                FullDomainTests.Json("""{"name":"Returned","birthDate":"","sex":"unspecified"}""")), default)));
        await Code("child_archived", () => s.Call(x => x.ChildAvatar(s.Owner, family.FamilyId, primary.Id, default)));
        await Code("child_deleted", () => Archive(s, family, listed, false));
        await Code("child_deleted", () => Archive(s, family, listed, true));
        await Code("child_deleted", () => Delete(s, family, listed));

        // The sibling keeps its own records and a new child can still be added.
        Assert.Single((await Read(s, family, child.Id)).Entries);
        var added = await s.Call(x => x.CreateChild(s.Owner, family.FamilyId, new(Guid.NewGuid(), family.MembershipId, family.HistoryId,
            FullDomainTests.Json("""{"name":"Later child","birthDate":"","sex":"unspecified"}""")), default));
        await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, added.Id, ForChild(added, write), default));
        await using var db = sql.Open();
        Assert.False(await db.FamilyRecords.AnyAsync(x => x.FamilyId == family.FamilyId));
        Assert.False(await db.FamilyDeletedChildren.AnyAsync(x => x.FamilyId == family.FamilyId));
        var row = await db.Families.SingleAsync(x => x.Id == family.FamilyId);
        Assert.Equal(deleted.DeletedAt, row.PrimaryChildDeletedAt);
        Assert.Equal(deleted.DeletedAt, row.PrimaryChildArchivedAt);
        Assert.Null(row.DeletedAt);
        Assert.Null(row.SleepStartId);
    }

    [SqlFact]
    public async Task ChildDeletionRemovesOnlyThatScopesSleepAiPayloadsAndAllFamilyDiagnostics()
    {
        var (s, family, _, child) = await Setup();
        s.Config.Children.AllowChildDeletion = true;
        var sibling = await s.Call(x => x.CreateChild(s.Owner, family.FamilyId, new(Guid.NewGuid(), family.MembershipId, family.HistoryId,
            FullDomainTests.Json("""{"name":"Third child","birthDate":"","sex":"unspecified"}""")), default));
        var now = DateTimeOffset.UtcNow;
        SleepAiJobRow Job(Guid? childId, Guid? epoch) => new()
        {
            UserId = s.Owner.ObjectId, Id = Guid.NewGuid(), ConsentGeneration = Guid.NewGuid(), FamilyId = family.FamilyId,
            MembershipId = family.MembershipId, HistoryId = family.HistoryId, ChildId = childId, ChildEpoch = epoch,
            InputRevision = new('a', 64), RequestHash = new('b', 64), State = "completed", RequestNow = now, CreatedAt = now,
            UpdatedAt = now, ExpiresAt = now.AddHours(6), ResultJson = """{"synthetic":true}"""
        };
        var (removedJob, siblingJob, primaryJob, legacyJob) = (Job(child.Id, child.Epoch), Job(sibling.Id, sibling.Epoch),
            Job(family.FamilyId, family.FamilyId), Job(null, null));
        await using (var db = sql.Open())
        {
            db.SleepAiJobs.AddRange(removedJob, siblingJob, primaryJob, legacyJob);
            db.SleepAiFailedOutputs.Add(new SleepAiFailedOutputRow
            {
                UserId = s.Owner.ObjectId, JobId = Guid.NewGuid(), ConsentGeneration = Guid.NewGuid(), Run = 1, Attempt = 1,
                FamilyId = family.FamilyId, MembershipId = family.MembershipId, HistoryEpoch = family.HistoryId, Reason = "invalid_json",
                ResponseText = "synthetic", OriginalLength = 9, OccurredAt = now, ExpiresAt = now.AddDays(7), Model = "synthetic"
            });
            db.SleepAiExchanges.Add(new SleepAiExchangeRow
            {
                UserId = s.Owner.ObjectId, JobId = Guid.NewGuid(), ConsentGeneration = Guid.NewGuid(), Run = 1, Attempt = 1,
                FamilyId = family.FamilyId, MembershipId = family.MembershipId, HistoryEpoch = family.HistoryId, SchemaVersion = 2,
                RequestBody = "synthetic", RequestBytes = 9, StartedAt = now, ExpiresAt = now.AddDays(7)
            });
            await db.SaveChangesAsync();
        }
        async Task<string?[]> Results()
        {
            await using var db = sql.Open();
            var rows = await db.SleepAiJobs.AsNoTracking().Where(x => x.FamilyId == family.FamilyId).ToArrayAsync();
            return new[] { removedJob, siblingJob, primaryJob, legacyJob }
                .Select(job => { var row = rows.Single(x => x.Id == job.Id); return row.State == "cancelled" ? null : row.ResultJson; }).ToArray();
        }

        await Delete(s, family, (await Read(s, family, child.Id)).Child);
        var afterChild = await Results();
        Assert.Null(afterChild[0]);
        Assert.All(afterChild.Skip(1), Assert.NotNull);
        await using (var db = sql.Open())
        {
            Assert.False(await db.SleepAiFailedOutputs.AnyAsync(x => x.FamilyId == family.FamilyId));
            Assert.False(await db.SleepAiExchanges.AnyAsync(x => x.FamilyId == family.FamilyId));
            var emptied = await db.SleepAiJobs.SingleAsync(x => x.Id == removedJob.Id);
            Assert.Null(emptied.RequestJson);
            Assert.Null(emptied.ResultJson);
        }

        await Delete(s, family, (await Read(s, family, family.FamilyId)).Child);
        var afterPrimary = await Results();
        Assert.Null(afterPrimary[2]);
        Assert.Null(afterPrimary[3]);
        Assert.NotNull(afterPrimary[1]);
    }

    [SqlFact]
    public async Task ChildDeletionOverHttpRequiresTheOwnerAndPublishesTheContractShape()
    {
        var (s, family, member, child) = await Setup();
        var flags = new Dictionary<string, string?>
        {
            ["FamilyChildren:AllowAdditionalChildren"] = "true", ["FamilyChildren:AllowChildDeletion"] = "true"
        };
        await using var host = new TestHost(s.Config, sql.ConnectionString, flags);
        using var client = host.CreateClient();
        var path = $"/v3/families/{family.FamilyId}/children/{child.Id}/delete";
        var current = (await Read(s, family, child.Id)).Child;
        object Body(Guid membership) => new
        {
            operationId = Guid.NewGuid(), membershipId = membership, historyId = family.HistoryId,
            childId = child.Id, childEpoch = current.Epoch, baseVersion = current.ProfileVersion
        };
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync(path, Body(family.MembershipId))).StatusCode);
        client.DefaultRequestHeaders.Authorization = new("Bearer", host.Token(s.Caregiver));
        var refused = await client.PostAsJsonAsync(path, Body(member.MembershipId));
        Assert.Equal(HttpStatusCode.Forbidden, refused.StatusCode);
        Assert.Equal("forbidden", (await refused.Content.ReadFromJsonAsync<JsonObject>())!["code"]!.GetValue<string>());
        var capabilities = await client.GetFromJsonAsync<JsonObject>("/v3/capabilities");
        Assert.True(capabilities!["canDeleteChild"]!.GetValue<bool>());

        client.DefaultRequestHeaders.Authorization = new("Bearer", host.Token(s.Owner));
        var accepted = await client.PostAsJsonAsync(path, Body(family.MembershipId));
        Assert.Equal(HttpStatusCode.OK, accepted.StatusCode);
        var receipt = (await accepted.Content.ReadFromJsonAsync<JsonObject>())!;
        Assert.Equal(child.Id, receipt["childId"]!.GetValue<Guid>());
        Assert.NotNull(receipt["deletedAt"]);
        var directory = (await client.GetFromJsonAsync<JsonObject>($"/v3/families/{family.FamilyId}/children"))!;
        Assert.True(directory["canDeleteChild"]!.GetValue<bool>());
        Assert.Equal(child.Id, Assert.Single(directory["deletedChildIds"]!.AsArray())!.GetValue<Guid>());
        var only = Assert.Single(directory["children"]!.AsArray())!.AsObject();
        Assert.Equal(family.FamilyId, only["id"]!.GetValue<Guid>());
        Assert.False(only.ContainsKey("deletedAt"));
        var missing = await client.PostAsJsonAsync(path, Body(family.MembershipId));
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
        Assert.Equal("child_not_found", (await missing.Content.ReadFromJsonAsync<JsonObject>())!["code"]!.GetValue<string>());
    }

    [SqlFact]
    public async Task DeletedOriginalChildStaysFencedAfterAnOlderApiClearsItsArchiveTime()
    {
        var (s, family, _, child) = await Setup();
        s.Config.Children.AllowChildDeletion = true;
        var entry = Entry(family, family.Snapshot.Family, family.Snapshot.Entries[0].Entry);
        var deleted = await Delete(s, family, (await Read(s, family, family.FamilyId)).Child);
        // The previous API build does not know the deletion marker. Simulate its
        // "restore": a cleared archive time, a new epoch and a new revision.
        await using (var db = sql.Open())
            Assert.Equal(1, await db.Database.ExecuteSqlInterpolatedAsync($"""
                UPDATE dbo.Families SET PrimaryChildArchivedAt = NULL, PrimaryChildEpoch = NEWID(), Revision = Revision + 1
                WHERE Id = {family.FamilyId} AND PrimaryChildDeletedAt IS NOT NULL
                """));

        var directory = await s.Call(x => x.Children(s.Owner, family.FamilyId, default));
        var listed = Assert.Single(directory.Children, x => x.IsPrimary);
        Assert.Equal(deleted.DeletedAt, listed.DeletedAt);
        Assert.Equal(deleted.DeletedAt, listed.ArchivedAt);
        Assert.False(directory.CanArchivePrimary);
        Assert.Equal(listed, (await Read(s, family, family.FamilyId)).Child);

        var write = entry with { OperationId = Guid.NewGuid() };
        await Code("child_archived", () => s.Call(x => x.ApplyFullRecord(s.Owner, family.FamilyId, write, default)));
        await Code("child_archived", () => s.Call(x => x.UpdateFullProfile(s.Owner, family.FamilyId,
            new FullProfileRequest(Guid.NewGuid(), family.MembershipId, family.HistoryId, listed.ProfileVersion,
                FullDomainTests.Json("""{"name":"Returned","birthDate":"","sex":"unspecified"}""")), default)));
        await Code("child_archived", () => s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, family.FamilyId,
            ForChild(listed, write), default)));
        await Code("child_archived", () => s.Call(x => x.UpdateChild(s.Owner, family.FamilyId, family.FamilyId,
            new(Guid.NewGuid(), family.MembershipId, family.HistoryId, family.FamilyId, listed.Epoch, listed.ProfileVersion,
                FullDomainTests.Json("""{"name":"Returned","birthDate":"","sex":"unspecified"}""")), default)));
        await Code("child_archived", () => s.Call(x => x.ChildAvatar(s.Owner, family.FamilyId, family.FamilyId, default)));
        await Code("child_archived", () => s.Call(x => x.AuthorizeSleepPredictionCore(s.Owner, family.FamilyId,
            family.MembershipId, family.HistoryId, default)));
        await Code("child_archived", () => s.Call(x => x.AuthorizeSleepPredictionCore(s.Owner, family.FamilyId,
            family.MembershipId, family.HistoryId, default, family.FamilyId, listed.Epoch)));
        await Code("child_deleted", () => Archive(s, family, listed, false));
        await Code("child_deleted", () => Archive(s, family, listed, true));
        await Code("child_deleted", () => Delete(s, family, listed));
        // The sibling is unaffected by the fenced original profile.
        Assert.True(await s.Call(x => x.AuthorizeSleepPredictionCore(s.Owner, family.FamilyId,
            family.MembershipId, family.HistoryId, default, child.Id, child.Epoch)));
        await s.Call(x => x.ApplyChildRecord(s.Owner, family.FamilyId, child.Id, ForChild(child, write), default));
        await using (var db = sql.Open())
            Assert.False(await db.FamilyRecords.AnyAsync(x => x.FamilyId == family.FamilyId));
    }

    [SqlFact]
    public async Task ExistingWireShapesAndDefaultsAreUnchangedWhenNothingWasDeleted()
    {
        var (s, family, _, child) = await Setup();
        // Deletion keeps its default: off. Only the two additive members appear.
        await using var host = new TestHost(s.Config, sql.ConnectionString,
            new Dictionary<string, string?> { ["FamilyChildren:AllowAdditionalChildren"] = "true" });
        using var client = host.CreateClient();
        client.DefaultRequestHeaders.Authorization = new("Bearer", host.Token(s.Owner));
        var text = await client.GetStringAsync($"/v3/families/{family.FamilyId}/children");
        Assert.DoesNotContain("deletedAt", text, StringComparison.OrdinalIgnoreCase);
        var directory = JsonNode.Parse(text)!.AsObject();
        Assert.Equal(["schemaVersion", "familyId", "userId", "membershipId", "historyId", "role", "canAddChild", "maxChildren",
            "children", "canArchivePrimary", "canDeleteChild", "deletedChildIds"], directory.Select(x => x.Key).ToArray());
        Assert.False(directory["canDeleteChild"]!.GetValue<bool>());
        Assert.True(directory["canArchivePrimary"]!.GetValue<bool>());
        Assert.Empty(directory["deletedChildIds"]!.AsArray());
        Assert.Equal(2, directory["children"]!.AsArray().Count);
        foreach (var item in directory["children"]!.AsArray())
            Assert.Equal(["id", "epoch", "isPrimary", "profile", "profileVersion", "revision", "archivedAt", "sleepStartId",
                "avatarVersion", "hasReminders"], item!.AsObject().Select(x => x.Key).ToArray());

        var capabilities = JsonNode.Parse(await client.GetStringAsync("/v3/capabilities"))!.AsObject();
        Assert.Equal(["multiChildSchemaVersion", "canAddChild", "maxChildren", "canDeleteChild", "canImportChildren"],
            capabilities.Select(x => x.Key).ToArray());
        Assert.False(capabilities["canDeleteChild"]!.GetValue<bool>());
        Assert.True(capabilities["canImportChildren"]!.GetValue<bool>());
        var snapshot = await client.GetStringAsync($"/v3/families/{family.FamilyId}/children/{child.Id}/snapshot");
        Assert.DoesNotContain("deletedAt", snapshot, StringComparison.OrdinalIgnoreCase);
        var legacy = await client.GetStringAsync($"/v2/families/{family.FamilyId}/snapshot");
        foreach (var added in new[] { "deletedAt", "deletedChildIds", "canDeleteChild" })
            Assert.DoesNotContain(added, legacy, StringComparison.OrdinalIgnoreCase);

        var current = (await Read(s, family, child.Id)).Child;
        var refused = await client.PostAsJsonAsync($"/v3/families/{family.FamilyId}/children/{child.Id}/delete", new
        {
            operationId = Guid.NewGuid(), membershipId = family.MembershipId, historyId = family.HistoryId,
            childId = child.Id, childEpoch = current.Epoch, baseVersion = current.ProfileVersion
        });
        Assert.Equal(HttpStatusCode.Conflict, refused.StatusCode);
        Assert.Equal("child_deletion_disabled", (await refused.Content.ReadFromJsonAsync<JsonObject>())!["code"]!.GetValue<string>());
        Assert.Equal(current, (await Read(s, family, child.Id)).Child);
    }

    [SqlFact]
    public async Task ReceiptsWrittenByThePreviousApiStillMatchAnOlderAppsIdenticalRetry()
    {
        var (s, family, _, child) = await Setup();
        var web = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        // The fingerprint is spelled out here from the published wire fields, in
        // order, exactly as the previous build stored it. Adding, renaming or
        // reordering a member of an existing request would break this match.
        string Fingerprint(string action, object request) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(
            action + ":" + JsonSerializer.Serialize(new { familyId = family.FamilyId, request }, web))));
        async Task Store(Guid operationId, string action, string fingerprint, string result)
        {
            await using var db = sql.Open();
            db.Operations.Add(new OperationRow
            {
                UserId = s.Owner.ObjectId, OperationId = operationId, FamilyId = family.FamilyId, MembershipId = family.MembershipId,
                HistoryId = family.HistoryId, Action = action, Fingerprint = fingerprint, ResultJson = result, CreatedAt = DateTimeOffset.UtcNow
            });
            await db.SaveChangesAsync();
        }
        var current = (await Read(s, family, child.Id)).Child;
        var profile = FullDomainTests.Json("""{"name":"Renamed","birthDate":"2026-01-02","sex":"female"}""");

        var archive = new ArchiveFamilyChildRequest(Guid.NewGuid(), family.MembershipId, family.HistoryId,
            child.Id, current.Epoch, current.ProfileVersion, true);
        await Store(archive.OperationId, "archive-child-v3", Fingerprint("archive-child-v3", new
        {
            operationId = archive.OperationId, membershipId = family.MembershipId, historyId = family.HistoryId,
            childId = child.Id, childEpoch = current.Epoch, baseVersion = current.ProfileVersion, archived = true
        }), """{"ok":true}""");
        var update = new UpdateFamilyChildRequest(Guid.NewGuid(), family.MembershipId, family.HistoryId,
            child.Id, current.Epoch, current.ProfileVersion, profile);
        await Store(update.OperationId, "update-child-v3", Fingerprint("update-child-v3", new
        {
            operationId = update.OperationId, membershipId = family.MembershipId, historyId = family.HistoryId,
            childId = child.Id, childEpoch = current.Epoch, baseVersion = current.ProfileVersion, profile
        }), """{"ok":true}""");
        var create = new CreateFamilyChildRequest(Guid.NewGuid(), family.MembershipId, family.HistoryId, profile);
        await Store(create.OperationId, "create-child-v3", Fingerprint("create-child-v3", new
        {
            operationId = create.OperationId, membershipId = family.MembershipId, historyId = family.HistoryId, profile
        }), JsonSerializer.Serialize(new { childId = child.Id }, web));

        // Each call is recognized as the already-committed operation and changes nothing.
        var afterArchive = await s.Call(x => x.ArchiveChild(s.Owner, family.FamilyId, child.Id, archive, default));
        var afterUpdate = await s.Call(x => x.UpdateChild(s.Owner, family.FamilyId, child.Id, update, default));
        var afterCreate = await s.Call(x => x.CreateChild(s.Owner, family.FamilyId, create, default));
        Assert.Equal(current, afterArchive);
        Assert.Equal(current, afterUpdate);
        Assert.Equal(current, afterCreate);
        Assert.Null(afterArchive.ArchivedAt);
        Assert.Equal("Second child", afterUpdate.Profile.Name);
        Assert.Equal(2, (await s.Call(x => x.Children(s.Owner, family.FamilyId, default))).Children.Length);
        await Code("operation_reused", () => s.Call(x => x.ArchiveChild(s.Owner, family.FamilyId, child.Id,
            archive with { Archived = false }, default)));
    }

    [SqlFact]
    public async Task MultiChildCreationOverHttpPublishesTheContractShapeAndRejectsInvalidRosters()
    {
        var s = new Scenario(sql);
        s.Config.Pilot.SensitiveRequestsPerMinute = 60;
        var enabled = new Dictionary<string, string?> { ["FamilyChildren:AllowAdditionalChildren"] = "true" };
        await using var host = new TestHost(s.Config, sql.ConnectionString, enabled);
        using var client = host.CreateClient();
        var primary = FullDomainTests.Seed([s.Caregiver.Email]).GetRawText();
        var seed = FullDomainTests.Seed().GetRawText();
        var visible = Guid.NewGuid();
        var hidden = Guid.NewGuid();
        static StringContent Json(string body) => new(body, Encoding.UTF8, "application/json");
        static string Roster(params (Guid Id, string Seed, bool? Archived)[] items) => "[" + string.Join(",", items.Select(x =>
            "{\"localChildId\":\"" + x.Id + "\",\"seed\":" + x.Seed +
            (x.Archived is bool archived ? ",\"archived\":" + (archived ? "true" : "false") : "") + "}")) + "]";
        static string Body(Guid operation, string consent, string primarySeed, string roster, string extra = "") =>
            "{\"operationId\":\"" + operation + "\",\"consentRevision\":\"" + consent + "\",\"primarySeed\":" + primarySeed +
            ",\"additionalSeeds\":" + roster + extra + "}";
        const string consent = "family-sharing-multi-child-v1";
        var operationId = Guid.NewGuid();
        var valid = Body(operationId, consent, primary, Roster((visible, seed, null), (hidden, seed, true)));

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsync("/v3/families", Json(valid))).StatusCode);
        client.DefaultRequestHeaders.Authorization = new("Bearer", host.Token(s.Owner));
        var capabilities = JsonNode.Parse(await client.GetStringAsync("/v3/capabilities"))!.AsObject();
        Assert.Equal(["multiChildSchemaVersion", "canAddChild", "maxChildren", "canDeleteChild", "canImportChildren"],
            capabilities.Select(x => x.Key).ToArray());
        Assert.True(capabilities["canImportChildren"]!.GetValue<bool>());

        async Task Refused(HttpStatusCode status, string code, string body)
        {
            var response = await client.PostAsync("/v3/families", Json(body));
            Assert.Equal(status, response.StatusCode);
            Assert.Equal(code, (await response.Content.ReadFromJsonAsync<JsonObject>())!["code"]!.GetValue<string>());
        }
        var invalid = (HttpStatusCode)422;
        // The single-child consent and any other revision are not accepted on this route.
        await Refused(invalid, "invalid_input", Body(Guid.NewGuid(), "family-sharing-v1", primary, Roster((visible, seed, null))));
        await Refused(invalid, "invalid_input", Body(Guid.NewGuid(), consent, primary, "[]"));
        await Refused(invalid, "invalid_input", Body(Guid.NewGuid(), consent, primary,
            Roster(Enumerable.Range(0, 10).Select(_ => (Guid.NewGuid(), seed, (bool?)null)).ToArray())));
        await Refused(invalid, "invalid_input", Body(Guid.NewGuid(), consent, primary, Roster((visible, seed, null), (visible, seed, null))));
        await Refused(invalid, "invalid_input", Body(Guid.NewGuid(), consent, primary, Roster((visible, primary, null))));
        await Refused(invalid, "invalid_input", Body(Guid.NewGuid(), consent, primary, Roster((visible, seed, null)), ",\"unexpected\":true"));
        await Refused(invalid, "invalid_input", "{\"operationId\":\"" + Guid.NewGuid() + "\",\"consentRevision\":\"" + consent +
            "\",\"primarySeed\":" + primary + ",\"additionalSeeds\":[{\"localChildId\":\"" + visible + "\",\"seed\":" + seed + ",\"hidden\":true}]}");
        // The default limit is five children including the original one.
        await Refused(HttpStatusCode.Conflict, "child_limit", Body(Guid.NewGuid(), consent, primary,
            Roster(Enumerable.Range(0, 5).Select(_ => (Guid.NewGuid(), seed, (bool?)null)).ToArray())));
        Assert.Empty((await s.Call(x => x.Me(s.Owner, default))).Families);

        var created = await client.PostAsync("/v3/families", Json(valid));
        Assert.Equal(HttpStatusCode.OK, created.StatusCode);
        var text = await created.Content.ReadAsStringAsync();
        var result = JsonNode.Parse(text)!.AsObject();
        Assert.Equal(["primary", "additionalChildren"], result.Select(x => x.Key).ToArray());
        var first = result["primary"]!.AsObject();
        Assert.Equal(["operationId", "familyId", "membershipId", "historyId", "seedDigest", "snapshot"], first.Select(x => x.Key).ToArray());
        Assert.Equal(operationId, first["operationId"]!.GetValue<Guid>());
        static string Digest(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value))).ToLowerInvariant();
        Assert.Equal(Digest(primary), first["seedDigest"]!.GetValue<string>());
        var snapshot = first["snapshot"]!.AsObject();
        Assert.Equal(2, snapshot["careSchemaVersion"]!.GetValue<int>());
        Assert.Equal(first["familyId"]!.GetValue<Guid>(), snapshot["family"]!["id"]!.GetValue<Guid>());
        var children = result["additionalChildren"]!.AsArray();
        Assert.Equal(2, children.Count);
        foreach (var child in children)
        {
            Assert.Equal(["localChildId", "childId", "seedDigest"], child!.AsObject().Select(x => x.Key).ToArray());
            Assert.Equal(Digest(seed), child["seedDigest"]!.GetValue<string>());
        }
        Assert.Equal([visible, hidden], children.Select(x => x!["localChildId"]!.GetValue<Guid>()).ToArray());

        var familyId = first["familyId"]!.GetValue<Guid>();
        var directory = (await client.GetFromJsonAsync<JsonObject>($"/v3/families/{familyId}/children"))!;
        var listed = directory["children"]!.AsArray().ToDictionary(x => x!["id"]!.GetValue<Guid>(), x => x!.AsObject());
        Assert.Equal(3, listed.Count);
        Assert.Null(listed[familyId]["archivedAt"]);
        Assert.Null(listed[children[0]!["childId"]!.GetValue<Guid>()]["archivedAt"]);
        Assert.NotNull(listed[children[1]!["childId"]!.GetValue<Guid>()]["archivedAt"]);

        // An identical retry replays the durable receipt; a new operation cannot create a second family.
        var retried = JsonNode.Parse(await (await client.PostAsync("/v3/families", Json(valid))).Content.ReadAsStringAsync())!.AsObject();
        Assert.Equal(familyId, retried["primary"]!["familyId"]!.GetValue<Guid>());
        Assert.Equal(children.ToJsonString(), retried["additionalChildren"]!.AsArray().ToJsonString());
        await Refused(HttpStatusCode.Conflict, "operation_reused", Body(operationId, consent, primary, Roster((visible, seed, null), (hidden, seed, false))));
        await Refused(HttpStatusCode.Conflict, "already_in_family", Body(Guid.NewGuid(), consent, primary, Roster((visible, seed, null))));

        // The invited caregiver must explicitly agree to decline that invitation first.
        client.DefaultRequestHeaders.Authorization = new("Bearer", host.Token(s.Caregiver));
        var own = FullDomainTests.Seed().GetRawText();
        await Refused(HttpStatusCode.Conflict, "invitation_decline_consent_required", Body(Guid.NewGuid(), consent, own, Roster((Guid.NewGuid(), seed, null))));
        Assert.Single((await s.Call(x => x.Me(s.Caregiver, default))).PendingInvitations);

        // With additional children switched off the route exists but refuses, and says so in advance.
        await using var closed = new TestHost(s.Config, sql.ConnectionString);
        using var other = closed.CreateClient();
        other.DefaultRequestHeaders.Authorization = new("Bearer", closed.Token(s.Other));
        Assert.False((await other.GetFromJsonAsync<JsonObject>("/v3/capabilities"))!["canImportChildren"]!.GetValue<bool>());
        var disabled = await other.PostAsync("/v3/families", Json(Body(Guid.NewGuid(), consent, own, Roster((Guid.NewGuid(), seed, null)))));
        Assert.Equal(HttpStatusCode.Conflict, disabled.StatusCode);
        Assert.Equal("child_creation_disabled", (await disabled.Content.ReadFromJsonAsync<JsonObject>())!["code"]!.GetValue<string>());
        Assert.Empty((await s.Call(x => x.Me(s.Other, default))).Families);
    }

    [SqlFact]
    public async Task HiddenSeedIsImportedAsAHiddenChildWithItsRecordsAndTheCombinedSizeIsBounded()
    {
        var s = new Scenario(sql);
        s.Config.Children.AllowAdditionalChildren = true;
        var seed = FullDomainTests.Seed();
        var request = new CreateMultiChildFamilyRequest(Guid.NewGuid(), "family-sharing-multi-child-v1", FullDomainTests.Seed(),
            [new(Guid.NewGuid(), seed, Archived: true), new(Guid.NewGuid(), seed)]);
        var imported = await s.Call(x => x.CreateMultiChildFamily(s.Owner, request, default));
        var hidden = imported.AdditionalChildren[0];
        var visible = imported.AdditionalChildren[1];
        var directory = await s.Call(x => x.Children(s.Owner, imported.Primary.FamilyId, default));
        Assert.Equal(3, directory.Children.Length);
        Assert.Null(directory.Children.Single(x => x.IsPrimary).ArchivedAt);
        Assert.NotNull(directory.Children.Single(x => x.Id == hidden.ChildId).ArchivedAt);
        Assert.Null(directory.Children.Single(x => x.Id == visible.ChildId).ArchivedAt);

        // A hidden child's whole history is stored and readable, exactly like its visible sibling's.
        var expected = FullDomainValidation.Seed(seed);
        foreach (var child in new[] { hidden, visible })
        {
            var snapshot = await Read(s, imported.Primary, child.ChildId);
            Assert.Equal(expected.Entries.Select(x => x.GetRawText()).Order(), snapshot.Entries.Select(x => x.Entry.GetRawText()).Order());
            Assert.Equal(expected.CareRecords.Length, snapshot.CareRecords.Length);
        }
        // Hidden children accept no writes until the owner shows them again.
        var listed = directory.Children.Single(x => x.Id == hidden.ChildId);
        var write = ForChild(listed, new FullRecordOperation(Guid.NewGuid(), "after-import", imported.Primary.MembershipId, imported.Primary.HistoryId,
            "create", "entry", null, FullDomainTests.Json("""{"id":"after-import","type":"diaper","start":"2026-09-02T01:00:00+10:00","diaperKind":"wet","note":""}"""), null));
        await Code("child_archived", () => s.Call(x => x.ApplyChildRecord(s.Owner, imported.Primary.FamilyId, hidden.ChildId, write, default)));
        var restored = await Archive(s, imported.Primary, listed, false);
        Assert.Null(restored.ArchivedAt);
        await s.Call(x => x.ApplyChildRecord(s.Owner, imported.Primary.FamilyId, hidden.ChildId, ForChild(restored, write.Operation), default));

        // The hidden flag is part of the reviewed intent, so the same operation cannot be replayed with it flipped.
        Assert.Equal(imported.AdditionalChildren, (await s.Call(x => x.CreateMultiChildFamily(s.Owner, request, default))).AdditionalChildren);
        await Code("operation_reused", () => s.Call(x => x.CreateMultiChildFamily(s.Owner, request with
            { AdditionalSeeds = [request.AdditionalSeeds[0] with { Archived = false }, request.AdditionalSeeds[1]] }, default)));

        // Every seed is bounded on its own and the roster is bounded as a whole.
        // The fixture writer escapes each character to six bytes, so 150 notes are about 9 MiB.
        var note = JsonNode.Parse(FullDomainTests.Entries()[2].GetRawText())!;
        var entries = Enumerable.Range(0, 150).Select(index =>
        {
            note["id"] = $"large-{index}";
            note["note"] = new string('\u5b9d', 10000);
            return FullDomainTests.Json(note.ToJsonString());
        }).ToArray();
        var large = FullDomainTests.Seed(entries: entries);
        Assert.InRange(Encoding.UTF8.GetByteCount(large.GetRawText()), 8 * 1024 * 1024, FullDomainValidation.MaxSourceBytes);
        var oversized = new CreateMultiChildFamilyRequest(Guid.NewGuid(), "family-sharing-multi-child-v1", large,
            [new(Guid.NewGuid(), large), new(Guid.NewGuid(), large), new(Guid.NewGuid(), large)]);
        await Code("invalid_input", () => s.Call(x => x.CreateMultiChildFamily(s.Other, oversized, default)));
        Assert.Empty((await s.Call(x => x.Me(s.Other, default))).Families);
    }

    [SqlFact]
    public async Task OwnerDeletesImportedChildrenAndTheOriginalChildWhileACaregiverCannot()
    {
        var s = new Scenario(sql);
        s.Config.Children.AllowAdditionalChildren = true;
        s.Config.Children.AllowChildDeletion = true;
        var seed = FullDomainTests.Seed();
        var imported = await s.Call(x => x.CreateMultiChildFamily(s.Owner, new(Guid.NewGuid(), "family-sharing-multi-child-v1",
            FullDomainTests.Seed([s.Caregiver.Email]), [new(Guid.NewGuid(), seed), new(Guid.NewGuid(), seed, Archived: true)]), default));
        var family = imported.Primary;
        var member = await s.Call(x => x.AcceptInvitation(s.Caregiver, Assert.Single(family.Snapshot.Invitations).Id, new(Guid.NewGuid()), default));
        var before = await s.Call(x => x.Children(s.Owner, family.FamilyId, default));
        Assert.True(before.CanDeleteChild);
        var active = before.Children.Single(x => x.Id == imported.AdditionalChildren[0].ChildId);
        var hidden = before.Children.Single(x => x.Id == imported.AdditionalChildren[1].ChildId);
        var original = before.Children.Single(x => x.IsPrimary);
        Assert.Null(active.ArchivedAt);
        Assert.NotNull(hidden.ArchivedAt);

        // Only the family admin may delete, whichever child it is.
        Assert.False((await s.Call(x => x.Children(s.Caregiver, family.FamilyId, default))).CanDeleteChild);
        foreach (var child in new[] { active, hidden, original })
            await Code("forbidden", () => s.Call(x => x.DeleteChild(s.Caregiver, family.FamilyId, child.Id,
                new(Guid.NewGuid(), member.MembershipId, family.HistoryId, child.Id, child.Epoch, child.ProfileVersion), default)));
        Assert.Equal(3, (await s.Call(x => x.Children(s.Owner, family.FamilyId, default))).Children.Length);

        Assert.Equal(active.Id, (await Delete(s, family, active)).ChildId);
        // The hidden child is deleted as it is, without being shown again first.
        Assert.Equal(hidden.Id, (await Delete(s, family, hidden)).ChildId);
        var afterSiblings = await s.Call(x => x.Children(s.Caregiver, family.FamilyId, default));
        Assert.Equal(family.FamilyId, Assert.Single(afterSiblings.Children).Id);
        Assert.Equal(new[] { active.Id, hidden.Id }.Order(), afterSiblings.DeletedChildIds!.Order());
        foreach (var child in new[] { active, hidden })
            await Code("child_not_found", () => s.Call(x => x.ConditionalChildSnapshot(s.Owner, family.FamilyId, child.Id, null, default)));
        await using (var db = sql.Open())
            Assert.False(await db.FamilyChildRecords.AnyAsync(x => x.FamilyId == family.FamilyId));

        // The original child's history is still complete until it is deleted in turn.
        Assert.NotEmpty((await Read(s, family, family.FamilyId)).Entries);
        // A family keeps at least one child: the last one cannot be deleted, shown or hidden.
        await Code("last_child", () => Delete(s, family, original));
        var hiddenLast = await Archive(s, family, original, true);
        await Code("last_child", () => Delete(s, family, hiddenLast));
        original = await Archive(s, family, hiddenLast, false);
        Assert.NotEmpty((await Read(s, family, family.FamilyId)).Entries);
        Assert.Null(Assert.Single((await s.Call(x => x.Children(s.Owner, family.FamilyId, default))).Children).DeletedAt);
        // Once another child exists the original can go, and then that child is the last one.
        var successor = await s.Call(x => x.CreateChild(s.Owner, family.FamilyId, new(Guid.NewGuid(), family.MembershipId, family.HistoryId,
            FullDomainTests.Json("""{"name":"Successor","birthDate":"","sex":"unspecified"}""")), default));
        Assert.Equal(family.FamilyId, (await Delete(s, family, original)).ChildId);
        await Code("last_child", () => Delete(s, family, successor));
        var final = await s.Call(x => x.Children(s.Caregiver, family.FamilyId, default));
        Assert.Equal(successor.Id, Assert.Single(final.Children, x => !x.IsPrimary).Id);
        var placeholder = Assert.Single(final.Children, x => x.IsPrimary);
        Assert.NotNull(placeholder.DeletedAt);
        Assert.NotNull(placeholder.ArchivedAt);
        Assert.Equal("Baby", placeholder.Profile.Name);
        Assert.Equal(new[] { active.Id, hidden.Id }.Order(), final.DeletedChildIds!.Order());
        var legacy = await s.Call(x => x.FullSnapshot(s.Caregiver, family.FamilyId, default));
        Assert.Empty(legacy.Entries);
        Assert.Empty(legacy.CareRecords);
        await using (var db = sql.Open())
            Assert.False(await db.FamilyRecords.AnyAsync(x => x.FamilyId == family.FamilyId));
        // The family itself, its members and the ability to add a child again are unaffected.
        Assert.Single((await s.Call(x => x.Me(s.Caregiver, default))).Families);
        var again = await s.Call(x => x.CreateChild(s.Owner, family.FamilyId, new(Guid.NewGuid(), family.MembershipId, family.HistoryId,
            FullDomainTests.Json("""{"name":"New child","birthDate":"2026-01-01","sex":"unspecified"}""")), default));
        Assert.Null(again.ArchivedAt);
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

    private static Task<FamilyChildDeletion> Delete(Scenario s, CreateFullFamilyResult family, FamilyChild child) =>
        s.Call(x => x.DeleteChild(s.Owner, family.FamilyId, child.Id,
            new(Guid.NewGuid(), family.MembershipId, family.HistoryId, child.Id, child.Epoch, child.ProfileVersion), default));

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
