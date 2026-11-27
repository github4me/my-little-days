using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace LittleDays.FamilyApi;

public sealed partial class FamilyService
{
    private sealed record ChildCreationReceipt(Guid ChildId);
    private sealed record ChildScope(Guid Id, Guid Epoch);

    // Released apps reject an empty profile name in both the V2 snapshot and the
    // V3 directory. A deleted original child therefore keeps the app's own neutral
    // default name; no personal profile data remains.
    internal const string DeletedChildName = "Baby";

    // CanImportChildren tells an app that this build serves POST /v3/families.
    // An older build reports CanAddChild alone and has no such route.
    public FamilyChildrenCapabilities ChildCapabilities() => new(1, config.Children.AllowAdditionalChildren, config.Children.MaxChildren,
        config.Children.AllowChildDeletion, config.Children.AllowAdditionalChildren);

    public Task<FamilyChildDirectory> Children(PilotIdentity user, Guid familyId, CancellationToken ct) =>
        FamilyTransaction(familyId, async () =>
        {
            var grant = await RequireGrant(user, familyId, null, ct);
            var family = await Family(familyId, ct);
            RequireFullFamily(family);
            var additional = await db.FamilyChildren.AsNoTracking().Where(x => x.FamilyId == familyId).OrderBy(x => x.Id).ToArrayAsync(ct);
            var children = additional.Select(child => DescribeChild(family, child)).ToArray();
            if (children.Any(child => child.ArchivedAt is null))
            {
                var extras = await db.FamilyChildRecords.FromSqlInterpolated($"""
                    SELECT * FROM dbo.FamilyChildRecords WHERE FamilyId={familyId} AND Collection='extra' AND Deleted=0
                      AND JSON_VALUE(RecordJson, '$.kind') IN ('avatar','reminder')
                    """).AsNoTracking().Select(x => new { x.ChildId, x.Id, x.Version }).ToArrayAsync(ct);
                var groups = extras.ToLookup(x => x.ChildId);
                children = children.Select(child =>
                {
                    if (child.ArchivedAt is not null) return child;
                    var records = groups[child.Id];
                    var avatar = records.SingleOrDefault(x => x.Id == "avatar");
                    return child with { AvatarVersion = avatar is null ? null : Convert.ToBase64String(avatar.Version),
                        HasReminders = records.Any(x => x.Id != "avatar") };
                }).ToArray();
            }
            // Opaque markers only. Clients use them as positive evidence before
            // discarding a removed child's cached data; mere absence is not enough.
            var deleted = await db.FamilyDeletedChildren.AsNoTracking().Where(x => x.FamilyId == familyId)
                .OrderBy(x => x.ChildId).Select(x => x.ChildId).ToArrayAsync(ct);
            return new FamilyChildDirectory(1, familyId, user.ObjectId, grant.Id, config.Family.HistoryId, grant.Role,
                grant.Role == "owner" && config.Children.AllowAdditionalChildren && additional.Length + 1 < config.Children.MaxChildren &&
                    deleted.Length < FamilyAvailability.MaxDeletedChildren,
                config.Children.MaxChildren, [DescribeChild(family, null), .. children],
                // A deleted original child cannot be restored, so older apps must not offer it.
                CanArchivePrimary: grant.Role == "owner" && family.PrimaryChildDeletedAt is null,
                CanDeleteChild: grant.Role == "owner" && config.Children.AllowChildDeletion,
                DeletedChildIds: deleted);
        }, ct);

    public async Task<FamilyChildAvatar> ChildAvatar(PilotIdentity user, Guid familyId, Guid childId, CancellationToken ct) =>
        (await ReadChild(user, familyId, childId, "child-avatar", null,
            async (family, child, grant, info) =>
            {
                RequireActiveChild(family, child);
                var hash = RecordIdHash("avatar");
                var record = await ChildRecordQuery(familyId, child?.Id).AsNoTracking()
                    .SingleOrDefaultAsync(x => x.Collection == "extra" && x.IdHash == hash && !x.Deleted, ct);
                return new FamilyChildAvatar(1, familyId, user.ObjectId, grant.Id, config.Family.HistoryId, grant.Role, childId, info.Epoch,
                    record is null ? null : new(ReadRecord(record), Convert.ToBase64String(record.Version), record.RecordedBy, record.LastEditedBy));
            }, ct)).Snapshot!;

    public Task<FamilyChild> CreateChild(PilotIdentity user, Guid familyId, CreateFamilyChildRequest request, CancellationToken ct)
    {
        ValidateId(request.OperationId);
        var profile = FullDomainValidation.Profile(request.Profile);
        var hash = Fingerprint("create-child-v3", new { familyId, request });
        return FamilyTransaction(familyId, async () =>
        {
            var grant = await RequireOwner(user, familyId, ct);
            RequireContext(request, grant);
            var family = await Family(familyId, ct);
            RequireFullFamily(family);
            var old = await Receipt(user, request.OperationId, hash, ct);
            if (old is not null)
                return DescribeChild(family, await RequireAdditionalChild(familyId, ReadResult<ChildCreationReceipt>(old).ChildId, ct));
            if (!config.Children.AllowAdditionalChildren) throw new ApiException(409, "child_creation_disabled");
            if (await db.FamilyChildren.CountAsync(x => x.FamilyId == familyId, ct) + 1 >= config.Children.MaxChildren)
                throw new ApiException(409, "child_limit");
            // Deleted children free their place, but the marker list every member
            // reads must stay bounded across repeated create and delete cycles.
            if (await db.FamilyDeletedChildren.CountAsync(x => x.FamilyId == familyId, ct) >= FamilyAvailability.MaxDeletedChildren)
                throw new ApiException(409, "child_limit");
            await CheckCapacity(familyId, ct);
            var child = NewChild(familyId, profile);
            db.FamilyChildren.Add(child);
            SaveReceipt(user, request.OperationId, familyId, grant.Id, "create-child-v3", hash, new ChildCreationReceipt(child.Id));
            await db.SaveChangesAsync(ct);
            return DescribeChild(family, child);
        }, ct);
    }

    public Task<FamilyChild> UpdateChild(PilotIdentity user, Guid familyId, Guid childId, UpdateFamilyChildRequest request, CancellationToken ct)
    {
        ValidateChildOperation(childId, request.ChildId, request.ChildEpoch, request.OperationId, request.BaseVersion);
        var profile = FullDomainValidation.Profile(request.Profile);
        var hash = Fingerprint("update-child-v3", new { familyId, request });
        return FamilyTransaction(familyId, async () =>
        {
            var grant = await RequireOwner(user, familyId, ct);
            RequireContext(request, grant);
            var family = await Family(familyId, ct);
            RequireFullFamily(family);
            var child = await ResolveChild(family, childId, ct);
            if (await Receipt(user, request.OperationId, hash, ct) is not null) return DescribeChild(family, child);
            RequireChildEpoch(family, child, request.ChildEpoch);
            RequireActiveChild(family, child);
            if (DescribeChild(family, child).ProfileVersion != request.BaseVersion) throw new ApiException(412, "profile_changed");
            await CheckCapacity(familyId, ct);
            if (child is null)
            {
                family.BabyName = profile.Name;
                family.BabyBirthDate = profile.BirthDate;
                family.BabySex = profile.Sex;
            }
            else
            {
                child.Name = profile.Name;
                child.BirthDate = profile.BirthDate;
                child.Sex = profile.Sex;
            }
            AdvanceChildRevision(family, child);
            SaveReceipt(user, request.OperationId, familyId, grant.Id, "update-child-v3", hash, new OkResult());
            await db.SaveChangesAsync(ct);
            return DescribeChild(family, child);
        }, ct);
    }

    public Task<FamilyChild> ArchiveChild(PilotIdentity user, Guid familyId, Guid childId, ArchiveFamilyChildRequest request, CancellationToken ct)
    {
        ValidateChildOperation(childId, request.ChildId, request.ChildEpoch, request.OperationId, request.BaseVersion);
        var hash = Fingerprint("archive-child-v3", new { familyId, request });
        return FamilyTransaction(familyId, async () =>
        {
            var grant = await RequireOwner(user, familyId, ct);
            RequireContext(request, grant);
            var family = await Family(familyId, ct);
            RequireFullFamily(family);
            var child = await ResolveChild(family, childId, ct);
            if (await Receipt(user, request.OperationId, hash, ct) is not null) return DescribeChild(family, child);
            // Deletion is permanent: neither direction of archive may reopen the profile.
            if (child is null && family.PrimaryChildDeletedAt is not null) throw new ApiException(409, "child_deleted");
            RequireChildEpoch(family, child, request.ChildEpoch);
            if (DescribeChild(family, child).ProfileVersion != request.BaseVersion) throw new ApiException(412, "profile_changed");
            await CheckCapacity(familyId, ct);
            if (request.Archived != (ChildArchivedAt(family, child) is not null))
            {
                if (request.Archived && await HasActiveChildTimer(familyId, child?.Id, ct))
                    throw new ApiException(409, "active_timer_conflict");
                var archivedAt = request.Archived ? Now : (DateTimeOffset?)null;
                var epoch = Guid.NewGuid();
                if (child is null)
                {
                    family.PrimaryChildArchivedAt = archivedAt;
                    family.PrimaryChildEpoch = epoch;
                }
                else
                {
                    child.ArchivedAt = archivedAt;
                    child.Epoch = epoch;
                }
                AdvanceChildRevision(family, child);
            }
            SaveReceipt(user, request.OperationId, familyId, grant.Id, "archive-child-v3", hash, new OkResult());
            await db.SaveChangesAsync(ct);
            return DescribeChild(family, child);
        }, ct);
    }

    public Task<FamilyChildDeletion> DeleteChild(PilotIdentity user, Guid familyId, Guid childId, DeleteFamilyChildRequest request, CancellationToken ct)
    {
        ValidateChildOperation(childId, request.ChildId, request.ChildEpoch, request.OperationId, request.BaseVersion);
        var hash = Fingerprint("delete-child-v3", new { familyId, request });
        return FamilyTransaction(familyId, async () =>
        {
            var grant = await RequireOwner(user, familyId, ct);
            RequireContext(request, grant);
            var family = await Family(familyId, ct);
            RequireFullFamily(family);
            // Read the receipt before resolving the child: after a committed
            // deletion an additional child's row no longer exists.
            if (await Receipt(user, request.OperationId, hash, ct) is { } old) return ReadResult<FamilyChildDeletion>(old);
            if (!config.Children.AllowChildDeletion) throw new ApiException(409, "child_deletion_disabled");
            if (childId == family.Id && family.PrimaryChildDeletedAt is not null) throw new ApiException(409, "child_deleted");
            var child = await ResolveChild(family, childId, ct);
            RequireChildEpoch(family, child, request.ChildEpoch);
            if (DescribeChild(family, child).ProfileVersion != request.BaseVersion) throw new ApiException(412, "profile_changed");
            // A family always keeps one child profile, hidden or shown. The deleted
            // original's placeholder is not a child. The family lock makes the count exact.
            if ((family.PrimaryChildDeletedAt is null ? 1 : 0) + await db.FamilyChildren.CountAsync(x => x.FamilyId == familyId, ct) <= 1)
                throw new ApiException(409, "last_child");
            // A hidden child cannot have a running timer. An active child must be
            // settled first, exactly as for archive, so no member loses a live timer.
            if (ChildArchivedAt(family, child) is null && await HasActiveChildTimer(familyId, child?.Id, ct))
                throw new ApiException(409, "active_timer_conflict");
            var deletedAt = Now;
            // Optional AI data is not family history. Remove the deleted scope's
            // payloads synchronously; the emptied job row expires on its own.
            var jobs = child is null
                ? db.SleepAiJobs.Where(x => x.FamilyId == familyId && (x.ChildId == null || x.ChildId == familyId))
                : db.SleepAiJobs.Where(x => x.FamilyId == familyId && x.ChildId == childId);
            await jobs.ExecuteUpdateAsync(s => s
                .SetProperty(x => x.State, "cancelled").SetProperty(x => x.RequestJson, (string?)null)
                .SetProperty(x => x.ResultJson, (string?)null).SetProperty(x => x.ErrorCode, (string?)null)
                .SetProperty(x => x.LeaseId, (Guid?)null).SetProperty(x => x.LeaseUntil, (DateTimeOffset?)null)
                .SetProperty(x => x.UpdatedAt, deletedAt), ct);
            // Diagnostic copies outlive their job and carry no child scope. Without
            // record-level provenance, erase every copy held for this family.
            await db.SleepAiFailedOutputs.Where(x => x.FamilyId == familyId).ExecuteDeleteAsync(ct);
            await db.SleepAiExchanges.Where(x => x.FamilyId == familyId).ExecuteDeleteAsync(ct);
            if (child is null)
            {
                await db.FamilyRecords.Where(x => x.FamilyId == familyId).ExecuteDeleteAsync(ct);
                // Notification events exist only for the original child's records.
                await db.PushDeliveries.Where(delivery => db.FamilyNotificationEvents
                    .Any(e => e.Id == delivery.EventId && e.FamilyId == familyId)).ExecuteDeleteAsync(ct);
                await db.FamilyNotificationEvents.Where(x => x.FamilyId == familyId).ExecuteDeleteAsync(ct);
                await db.NotificationSummaryBuckets.Where(x => x.FamilyId == familyId && (x.State == "pending" || x.State == "leased"))
                    .ExecuteUpdateAsync(s => s.SetProperty(x => x.State, "cancelled"), ct);
                family.BabyName = DeletedChildName;
                family.BabyBirthDate = null;
                family.BabySex = "unspecified";
                family.SleepStartId = null;
                // The archive marker keeps every existing guard, the V2 routes and
                // the previous API version rejecting writes to the removed profile.
                family.PrimaryChildDeletedAt = deletedAt;
                family.PrimaryChildArchivedAt = deletedAt;
                family.PrimaryChildEpoch = Guid.NewGuid();
                AdvanceChildRevision(family, null);
            }
            else
            {
                await db.FamilyChildRecords.Where(x => x.FamilyId == familyId && x.ChildId == childId).ExecuteDeleteAsync(ct);
                db.FamilyChildren.Remove(child);
                db.FamilyDeletedChildren.Add(new FamilyDeletedChildRow { FamilyId = familyId, ChildId = childId, DeletedAt = deletedAt });
            }
            var result = new FamilyChildDeletion(childId, deletedAt);
            SaveReceipt(user, request.OperationId, familyId, grant.Id, "delete-child-v3", hash, result);
            await db.SaveChangesAsync(ct);
            return result;
        }, ct);
    }

    public Task<ConditionalSnapshot<FamilyChildSnapshot>> ConditionalChildSnapshot(PilotIdentity user, Guid familyId, Guid childId,
        string? ifNoneMatch, CancellationToken ct) => ReadChild(user, familyId, childId, "child", ifNoneMatch,
        async (family, child, grant, info) =>
        {
            await CheckRecordBudget(familyId, null, null, ct, additionalChildId: child?.Id);
            var records = await ChildRecordQuery(familyId, child?.Id).AsNoTracking().Where(x => !x.Deleted).ToArrayAsync(ct);
            return FamilyAvailability.RequireResponseBudget(new FamilyChildSnapshot(1, family.Id, user.ObjectId, grant.Id,
                config.Family.HistoryId, grant.Role, info,
                records.Where(x => x.Collection == "entry").OrderBy(x => x.Id, StringComparer.Ordinal).Select(ChildEntry).ToArray(),
                records.Where(x => x.Collection == "care").OrderBy(x => x.Id, StringComparer.Ordinal)
                    .Select(x => new SharedCareRecord(ReadRecord(x), Convert.ToBase64String(x.Version), x.RecordedBy, x.LastEditedBy)).ToArray(),
                records.Where(x => x.Collection == "extra").OrderBy(x => x.Id, StringComparer.Ordinal)
                    .Select(x => new SharedExtraRecord(ReadRecord(x), Convert.ToBase64String(x.Version), x.RecordedBy, x.LastEditedBy)).ToArray()), diagnostics);
        }, ct);

    public Task<ConditionalSnapshot<FamilyChildSleepFeedSnapshot>> ConditionalChildSleepFeed(PilotIdentity user, Guid familyId, Guid childId,
        string? ifNoneMatch, CancellationToken ct) => ReadChild(user, familyId, childId, "child-sleep-feed", ifNoneMatch,
        async (family, child, grant, info) =>
        {
            await CheckRecordBudget(familyId, null, null, ct, includeFullResponse: false, additionalChildId: child?.Id);
            FamilyRecordRow[] records = child is null
                ? await db.FamilyRecords.FromSqlInterpolated($"""
                    SELECT * FROM dbo.FamilyRecords WHERE FamilyId={familyId} AND Collection='entry'
                      AND Deleted=0 AND JSON_VALUE(RecordJson, '$.type') IN ('feed','sleep')
                    """).AsNoTracking().ToArrayAsync(ct)
                : await db.FamilyChildRecords.FromSqlInterpolated($"""
                    SELECT * FROM dbo.FamilyChildRecords WHERE FamilyId={familyId} AND ChildId={childId} AND Collection='entry'
                      AND Deleted=0 AND JSON_VALUE(RecordJson, '$.type') IN ('feed','sleep')
                    """).AsNoTracking().ToArrayAsync(ct);
            return FamilyAvailability.RequireResponseBudget(new FamilyChildSleepFeedSnapshot(1, family.Id, user.ObjectId, grant.Id,
                config.Family.HistoryId, grant.Role, info.Id, info.Epoch, info.Revision,
                records.OrderBy(x => x.Id, StringComparer.Ordinal).Select(ChildEntry).ToArray(), info.SleepStartId), diagnostics);
        }, ct);

    private Task<ConditionalSnapshot<T>> ReadChild<T>(PilotIdentity user, Guid familyId, Guid childId, string representation,
        string? ifNoneMatch, Func<FamilyRow, FamilyChildRow?, MembershipRow, FamilyChild, Task<T>> project, CancellationToken ct) where T : class =>
        FamilyTransaction(familyId, async () =>
        {
            var grant = await RequireGrant(user, familyId, null, ct);
            var family = await Family(familyId, ct);
            RequireFullFamily(family);
            var child = await ResolveChild(family, childId, ct);
            var info = DescribeChild(family, child);
            var scope = $"{representation}:1:sleep-control1:{familyId:D}:{user.ObjectId:D}:{grant.Id:D}:{grant.Role}:{config.Family.HistoryId:D}:{info.Id:D}:{info.Epoch:D}:{info.Revision}";
            var etag = $"\"{representation}-{Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(scope)))}\"";
            return new ConditionalSnapshot<T>(etag, ifNoneMatch == etag ? default : await project(family, child, grant, info));
        }, ct);

    public async Task<FamilyChildRecordReceipt> ApplyChildRecord(PilotIdentity user, Guid familyId, Guid childId,
        FamilyChildRecordOperation request, CancellationToken ct)
    {
        if (request.Operation is null) throw new ApiException(422, "invalid_input");
        ValidateChildOperation(childId, request.ChildId, request.ChildEpoch, request.Operation.OperationId);
        var saved = await ApplyFullRecordCore(user, familyId, request.Operation, new ChildScope(childId, request.ChildEpoch), ct);
        return new(childId, request.ChildEpoch, saved.OperationId, saved.HistoryId, saved.Revision, saved.SleepActionIgnored);
    }

    private async Task<FamilyChildRow?> ResolveChild(FamilyRow family, Guid childId, CancellationToken ct) =>
        childId == family.Id ? null : await RequireAdditionalChild(family.Id, childId, ct);

    // A child ID is always resolved within the already-authorized family.
    private async Task<FamilyChildRow> RequireAdditionalChild(Guid familyId, Guid childId, CancellationToken ct) =>
        await db.FamilyChildren.SingleOrDefaultAsync(x => x.FamilyId == familyId && x.Id == childId, ct)
            ?? throw new ApiException(404, "child_not_found");

    private IQueryable<FamilyRecordRow> ChildRecordQuery(Guid familyId, Guid? additionalChildId) =>
        additionalChildId is Guid childId
            ? db.FamilyChildRecords.Where(x => x.FamilyId == familyId && x.ChildId == childId)
            : db.FamilyRecords.Where(x => x.FamilyId == familyId);

    private static void ValidateChildOperation(Guid pathId, Guid bodyId, Guid epoch, Guid operationId, string? baseVersion = null)
    {
        ValidateId(bodyId);
        ValidateId(epoch);
        ValidateId(operationId);
        if (pathId != bodyId) Invalid();
        if (baseVersion is not null && !FullDomainValidation.RowVersion(baseVersion)) Invalid();
    }

    private static void RequireChildEpoch(FamilyRow family, FamilyChildRow? child, Guid epoch)
    {
        if (ChildEpoch(family, child) != epoch) throw new ApiException(409, "child_epoch_changed");
    }

    private static Guid ChildEpoch(FamilyRow family, FamilyChildRow? child) =>
        child?.Epoch ?? family.PrimaryChildEpoch ?? family.Id;

    // The deletion marker is authoritative on its own. The previous API build
    // does not know it and could clear the archive time of a deleted original
    // child during a rollback; every guard and the directory must still fence it.
    private static DateTimeOffset? ChildArchivedAt(FamilyRow family, FamilyChildRow? child) =>
        child is null ? family.PrimaryChildArchivedAt ?? family.PrimaryChildDeletedAt : child.ArchivedAt;

    private static void RequireActiveChild(FamilyRow family, FamilyChildRow? child)
    {
        if (ChildArchivedAt(family, child) is not null) throw new ApiException(409, "child_archived");
    }

    private static FamilyChildRow NewChild(Guid familyId, FullFamilyProfile profile) => new()
    {
        FamilyId = familyId, Id = Guid.NewGuid(), Epoch = Guid.NewGuid(), Revision = 1,
        Name = profile.Name, BirthDate = profile.BirthDate, Sex = profile.Sex
    };

    private static FamilyChild DescribeChild(FamilyRow family, FamilyChildRow? child) => child is null
        ? new(family.Id, ChildEpoch(family, null), true, new(family.BabyName, family.BabyBirthDate ?? "", family.BabySex),
            Convert.ToBase64String(family.ProfileVersion), Revision(family), ChildArchivedAt(family, null), SleepStartId(family, null),
            DeletedAt: family.PrimaryChildDeletedAt)
        : new(child.Id, child.Epoch, false, new(child.Name, child.BirthDate, child.Sex), Convert.ToBase64String(child.ProfileVersion),
            ChildRevision(family, child), child.ArchivedAt, SleepStartId(family, child));

    private static Guid SleepStartId(FamilyRow family, FamilyChildRow? child) =>
        (child is null ? family.SleepStartId : child.SleepStartId) ?? Guid.Empty;

    private static string ChildRevision(FamilyRow family, FamilyChildRow? child) =>
        child?.Revision.ToString(CultureInfo.InvariantCulture) ?? Revision(family);

    private static void AdvanceChildRevision(FamilyRow family, FamilyChildRow? child)
    {
        if (child is null) family.Revision++;
        else child.Revision++;
    }

    private static SharedEntry ChildEntry(FamilyRecordRow row) => new(ReadRecord(row), Convert.ToBase64String(row.Version),
        row.RecordedBy, row.LastEditedBy, row.TimerEndedBy, ReadReplacement(row));

    private async Task GuardScopedTimer(Guid familyId, Guid? childId, string recordId, JsonElement value, CancellationToken ct)
    {
        if (childId is not Guid additional)
        {
            await GuardActiveTimer(familyId, recordId, value, ct);
            return;
        }
        if (PushPolicy.ActiveTimer(value) is { } kind && await AnyChildTimer(familyId, additional, kind, RecordIdHash(recordId), ct))
            throw new ApiException(409, "active_timer_conflict");
    }

    private async Task<bool> HasOtherActiveSleep(Guid familyId, Guid? childId, string exceptHash, CancellationToken ct)
    {
        if (childId is Guid additional) return await AnyChildTimer(familyId, additional, "sleep", exceptHash, ct);
        return await db.Database.SqlQuery<int>($"""
            SELECT COUNT(*) AS Value FROM dbo.FamilyRecords
            WHERE FamilyId={familyId} AND ActiveTimerKind='sleep' AND IdHash<>{exceptHash}
            """).SingleAsync(ct) > 0;
    }

    private async Task<bool> HasActiveChildTimer(Guid familyId, Guid? childId, CancellationToken ct)
    {
        if (childId is Guid additional) return await AnyChildTimer(familyId, additional, null, null, ct);
        return await db.Database.SqlQuery<int>($"""
            SELECT COUNT(*) AS Value FROM dbo.FamilyRecords
            WHERE FamilyId={familyId} AND ActiveTimerKind IS NOT NULL
            """).SingleAsync(ct) > 0;
    }

    private async Task<bool> AnyChildTimer(Guid familyId, Guid childId, string? kind, string? exceptHash, CancellationToken ct)
    {
        var count = kind is null
            ? await db.Database.SqlQuery<int>($"""
                SELECT COUNT(*) AS Value FROM dbo.FamilyChildRecords
                WHERE FamilyId={familyId} AND ChildId={childId} AND ActiveTimerKind IS NOT NULL
                """).SingleAsync(ct)
            : await db.Database.SqlQuery<int>($"""
                SELECT COUNT(*) AS Value FROM dbo.FamilyChildRecords
                WHERE FamilyId={familyId} AND ChildId={childId} AND ActiveTimerKind={kind} AND IdHash<>{exceptHash!}
                """).SingleAsync(ct);
        return count > 0;
    }
}
