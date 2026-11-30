using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace LittleDays.FamilyApi;

public sealed partial class FamilyService
{
    private sealed record SeedCommitReceipt(string SeedDigest,
        [property: System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)]
        ChildSeedReceipt[]? AdditionalChildren = null);
    private sealed record PreparedChildSeed(Guid LocalId, FullDomainValidation.SeedData Data, string Digest, bool Archived);
    public async Task<CreateFullFamilyResult> CreateFullFamily(PilotIdentity user, CreateFullFamilyRequest request, CancellationToken ct) =>
        (await CreateFullFamilyCore(user, request, null, null, ct)).Primary;

    public Task<CreateMultiChildFamilyResult> CreateMultiChildFamily(PilotIdentity user, CreateMultiChildFamilyRequest request, CancellationToken ct)
    {
        if (request.ConsentRevision != "family-sharing-multi-child-v1" || request.AdditionalSeeds is not { Length: > 0 and <= 9 })
            throw new ApiException(422, "invalid_input");
        if (request.PrimarySeed.ValueKind != JsonValueKind.Object ||
            request.AdditionalSeeds.Any(x => x is null || x.LocalChildId == Guid.Empty || x.Seed.ValueKind != JsonValueKind.Object) ||
            request.AdditionalSeeds.Select(x => x.LocalChildId).Distinct().Count() != request.AdditionalSeeds.Length ||
            Encoding.UTF8.GetByteCount(request.PrimarySeed.GetRawText()) + request.AdditionalSeeds.Sum(x => (long)Encoding.UTF8.GetByteCount(x.Seed.GetRawText())) >
                FullDomainValidation.MaxSeedBytes) throw new ApiException(422, "invalid_input");
        var additions = request.AdditionalSeeds.Select(x => new PreparedChildSeed(x.LocalChildId, FullDomainValidation.Seed(x.Seed), SeedDigest(x.Seed), x.Archived)).ToArray();
        if (additions.Any(x => x.Data.InviteeEmails.Length != 0)) throw new ApiException(422, "invalid_input");
        var primary = new CreateFullFamilyRequest(request.OperationId, "family-sharing-v1", request.PrimarySeed, request.DeclinePendingInvitations);
        var hash = Fingerprint("create-family-with-children-v3", new
        {
            request.OperationId, request.ConsentRevision, request.DeclinePendingInvitations,
            PrimaryDigest = SeedDigest(request.PrimarySeed),
            // The hidden state is part of the reviewed intent: a retry that flips it is a different request.
            Additional = additions.Select(x => new { x.LocalId, x.Digest, x.Archived })
        });
        return CreateFullFamilyCore(user, primary, additions, hash, ct);
    }

    private Task<CreateMultiChildFamilyResult> CreateFullFamilyCore(PilotIdentity user, CreateFullFamilyRequest request,
        PreparedChildSeed[]? additions, string? multiHash, CancellationToken ct)
    {
        // Bound/validate/hash caller data before taking the cross-family lifecycle barrier.
        ValidateId(request.OperationId);
        if (request.ConsentRevision != "family-sharing-v1") Invalid();
        var seed = FullDomainValidation.Seed(request.Seed);
        if (seed.InviteeEmails.Contains(user.Email, StringComparer.Ordinal)) Invalid();
        // Keep existing durable receipts replayable for older clients that omit the new consent.
        var hash = multiHash ?? (request.DeclinePendingInvitations
            ? Fingerprint("create-family-v2", request)
            : Fingerprint("create-family-v2", new { request.OperationId, request.ConsentRevision, request.Seed }));
        var imported = SeedRecords<FamilyRecordRow>(seed, user.ObjectId);
        var importedChildren = additions?.Select(x => (x.LocalId, x.Data.Profile, x.Digest, x.Archived,
            Records: SeedRecords<FamilyChildRecordRow>(x.Data, user.ObjectId))).ToArray();
        var seedDigest = SeedDigest(request.Seed);
        return Transaction(async () =>
        {
            await RequireAccount(user, ct);
            var old = await Receipt(user, request.OperationId, hash, ct);
            if (old is not null)
            {
                // The receipt contains no copy of the uploaded baby data. A retry reads only
                // the current authorized family, and cannot regrant a removed membership.
                var priorGrant = await RequireGrant(user, old.FamilyId, old.MembershipId, ct);
                var priorFamily = await Family(old.FamilyId, ct);
                RequireFullFamily(priorFamily);
                var saved = ReadResult<SeedCommitReceipt>(old);
                var prior = new CreateFullFamilyResult(request.OperationId, priorFamily.Id, priorGrant.Id, config.Family.HistoryId,
                    saved.SeedDigest, await FullSnapshotData(priorFamily, priorGrant, ct));
                return additions is null ? new CreateMultiChildFamilyResult(FamilyAvailability.RequireResponseBudget(prior), [])
                    : FamilyAvailability.RequireResponseBudget(new CreateMultiChildFamilyResult(prior, saved.AdditionalChildren ?? []));
            }
            if (await db.Memberships.AnyAsync(x => x.UserId == user.ObjectId && x.Active, ct))
                throw new ApiException(409, "already_in_family");
            await CheckCreationCapacity(user, ct);
            if (importedChildren is not null)
            {
                if (!config.Children.AllowAdditionalChildren) throw new ApiException(409, "child_creation_disabled");
                if (importedChildren.Length + 1 > config.Children.MaxChildren) throw new ApiException(409, "child_limit");
                foreach (var item in importedChildren) RequireSeedBudget(item.Records);
            }
            RequireSeedBudget(imported);
            // Enforce the current policy only for a new commit. Older committed seeds
            // remain replayable through their durable receipt without re-uploading data.
            if (seed.InviteeEmails.Length >= config.Pilot.EffectiveMaxMembers)
                throw new ApiException(409, "invitation_limit");
            var received = await LiveReceivedInvitations(user, Now).ToArrayAsync(ct);
            // A stale/older app must never silently reject invitations without the new warning.
            if (received.Length > 0 && !request.DeclinePendingInvitations)
                throw new ApiException(409, "invitation_decline_consent_required");
            foreach (var invitation in received)
            {
                // Internal terminal state fits the existing status column; public API still returns
                // "declined" plus a reason, so older clients display a safe terminal status.
                invitation.Status = "own_family";
                invitation.RecipientUserId = user.ObjectId;
            }
            await AdvanceInvitationFamilyRevisions(received, ct);
            var family = new FamilyRow
            {
                Id = Guid.NewGuid(),
                SchemaVersion = 2,
                BabyName = seed.Profile.Name,
                BabyBirthDate = seed.Profile.BirthDate,
                BabySex = seed.Profile.Sex,
                Revision = 1,
                CreatedAt = Now
            };
            var grant = NewGrant(user, family.Id, "owner");
            db.Families.Add(family);
            db.Memberships.Add(grant);
            foreach (var record in imported) { record.FamilyId = family.Id; db.FamilyRecords.Add(record); }
            foreach (var email in seed.InviteeEmails)
                db.Invitations.Add(new InvitationRow { Id = Guid.NewGuid(), FamilyId = family.Id, Email = email, CreatedAt = Now, ExpiresAt = Now.AddDays(30) });
            List<ChildSeedReceipt> childReceipts = [];
            foreach (var item in importedChildren ?? [])
            {
                var child = NewChild(family.Id, item.Profile);
                // A child hidden on the creator's device stays hidden for the family.
                if (item.Archived) child.ArchivedAt = Now;
                db.FamilyChildren.Add(child);
                foreach (var record in item.Records)
                {
                    record.FamilyId = family.Id;
                    record.ChildId = child.Id;
                    db.FamilyChildRecords.Add(record);
                }
                childReceipts.Add(new(item.LocalId, child.Id, item.Digest));
            }
            var receipts = childReceipts.ToArray();
            SaveReceipt(user, request.OperationId, family.Id, grant.Id, additions is null ? "create-family-v2" : "create-family-with-children-v3",
                hash, new SeedCommitReceipt(seedDigest, additions is null ? null : receipts));
            // Flush to obtain SQL rowversions, still under the same transaction as
            // profiles, all imported records, invitations, and the durable receipt.
            await db.SaveChangesAsync(ct);
            var primary = new CreateFullFamilyResult(request.OperationId, family.Id, grant.Id, config.Family.HistoryId, seedDigest,
                await FullSnapshotData(family, grant, ct));
            return additions is null ? new CreateMultiChildFamilyResult(FamilyAvailability.RequireResponseBudget(primary), [])
                : FamilyAvailability.RequireResponseBudget(new CreateMultiChildFamilyResult(primary, receipts));
        }, ct);
    }

    private static string SeedDigest(JsonElement seed) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(seed.GetRawText()))).ToLowerInvariant();

    private static T[] SeedRecords<T>(FullDomainValidation.SeedData seed, Guid userId) where T : FamilyRecordRow, new() =>
        seed.Entries.Select(x => NewRecord<T>(Guid.Empty, "entry", x, userId))
            .Concat(seed.CareRecords.Select(x => NewRecord<T>(Guid.Empty, "care", x, userId)))
            .Concat(seed.ExtraRecords.Select(x => NewRecord<T>(Guid.Empty, "extra", x, userId))).ToArray();

    private static void RequireSeedBudget(FamilyRecordRow[] imported) =>
        FamilyAvailability.RequireBudget(imported.Sum(x => 2L * x.RecordJson.Length),
            imported.Sum(x => (long)Encoding.UTF8.GetByteCount(x.RecordJson)), imported.Length, imported.Length);

    public async Task<FullFamilySnapshot> FullSnapshot(PilotIdentity user, Guid familyId, CancellationToken ct) =>
        (await ConditionalFullSnapshot(user, familyId, null, ct)).Snapshot!;

    public async Task<SleepFeedSnapshot> SleepFeedSnapshot(PilotIdentity user, Guid familyId, CancellationToken ct) =>
        (await ConditionalSleepFeedSnapshot(user, familyId, null, ct)).Snapshot!;

    private sealed class SleepFeedAuthority
    {
        public bool AccountDeleted { get; set; }
        public Guid? FamilyId { get; set; }
        public int? SchemaVersion { get; set; }
        public long? Revision { get; set; }
        public Guid? SleepStartId { get; set; }
        public Guid? MembershipId { get; set; }
        public string? Role { get; set; }
    }

    public Task<ConditionalSnapshot<SleepFeedSnapshot>> ConditionalSleepFeedSnapshot(PilotIdentity user, Guid familyId,
        string? ifNoneMatch, CancellationToken ct) => FamilyTransaction(familyId, async () =>
    {
        // One bounded authority query, under the unchanged lifecycle/family
        // barriers. Keep RequireGrant/RequireAccount's original denial order:
        // account deletion, missing/deleted family or inactive grant, then schema.
        var authority = await db.Database.SqlQuery<SleepFeedAuthority>($"""
            SELECT CAST(CASE WHEN EXISTS(SELECT 1 FROM dbo.AccountDeletions WHERE UserId = {user.ObjectId}) THEN 1 ELSE 0 END AS bit) AS AccountDeleted,
                family.Id AS FamilyId, family.SchemaVersion, family.Revision, family.SleepStartId,
                grantRow.Id AS MembershipId, grantRow.Role
            FROM (SELECT 1 AS Anchor) anchorRow
            LEFT JOIN dbo.Families family ON family.Id = {familyId} AND family.DeletedAt IS NULL
            LEFT JOIN dbo.Memberships grantRow ON grantRow.FamilyId = family.Id AND grantRow.UserId = {user.ObjectId} AND grantRow.Active = 1
            """).SingleAsync(ct);
        if (authority.AccountDeleted) throw new ApiException(410, "account_deleted");
        if (authority.FamilyId is null || authority.MembershipId is null) throw new ApiException(403, "membership_revoked");
        if (authority.SchemaVersion != 2) throw new ApiException(409, "family_schema_unsupported");
        await CheckRecordBudget(familyId, null, null, ct, includeFullResponse: false);
        var revision = authority.Revision!.Value.ToString(System.Globalization.CultureInfo.InvariantCulture);
        // An opaque strong tag binds every field affecting the scoped envelope.
        // It is never logged, and cannot authorize a request or replace a grant.
        var scope = $"sleep-feed1:sleep-control1:{familyId:D}:{user.ObjectId:D}:{config.Family.HistoryId:D}:{authority.MembershipId:D}:{authority.Role}:{revision}";
        var etag = $"\"sleep-feed1-{Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(scope)))}\"";
        if (ifNoneMatch is { Length: <= 512 } && ifNoneMatch == etag)
            return new ConditionalSnapshot<SleepFeedSnapshot>(etag, null);
        // Filter in SQL: a Today refresh never loads photo, care or other entry
        // bodies, and does not expire invitations or change family metadata.
        var records = await db.FamilyRecords.FromSqlInterpolated($"""
            SELECT * FROM dbo.FamilyRecords
            WHERE FamilyId = {familyId} AND Collection = N'entry' AND Deleted = 0
                AND JSON_VALUE(RecordJson, '$.type') IN (N'feed', N'sleep')
            """).AsNoTracking().ToArrayAsync(ct);
        var entries = records.OrderBy(row => row.Id, StringComparer.Ordinal)
            .Select(row => new SharedEntry(ReadRecord(row), Convert.ToBase64String(row.Version),
                row.RecordedBy, row.LastEditedBy, row.TimerEndedBy, ReadReplacement(row))).ToArray();
        return new ConditionalSnapshot<SleepFeedSnapshot>(etag, FamilyAvailability.RequireResponseBudget(new SleepFeedSnapshot(1,
            familyId, user.ObjectId, authority.MembershipId.Value, config.Family.HistoryId, authority.Role!, revision,
            entries, authority.SleepStartId ?? Guid.Empty), diagnostics));
    }, ct);

    public Task<ConditionalSnapshot<FullFamilySnapshot>> ConditionalFullSnapshot(PilotIdentity user, Guid familyId, string? ifNoneMatch, CancellationToken ct, int careSchemaVersion = 2) => FamilyTransaction(familyId, async () =>
    {
        var grant = await RequireGrant(user, familyId, null, ct);
        var family = await Family(familyId, ct);
        RequireFullFamily(family);
        await ExpireInvitations(family, ct);
        // The capability is current host configuration, not part of a family's
        // data revision. A gate change must invalidate a cached enabled result.
        var etag = FullSnapshotETag(family, grant, careSchemaVersion);
        if (ifNoneMatch == etag) return new ConditionalSnapshot<FullFamilySnapshot>(etag, null);
        // Read the cursor BEFORE the records: anything committed later is delivered
        // again by the next change set, never skipped.
        var cursor = await ChangeCursor(ct);
        return new ConditionalSnapshot<FullFamilySnapshot>(etag, (await FullSnapshotData(family, grant, ct, expire: false)).ForCareSchema(careSchemaVersion),
            cursor.ToString(System.Globalization.CultureInfo.InvariantCulture));
    }, ct);

    private string FullSnapshotETag(FamilyRow family, MembershipRow grant, int careSchemaVersion) =>
        $"\"v2-extras1-care{careSchemaVersion}-watch{(config.Family.EnforceSingleActiveTimers ? 1 : 0)}-cross-timer1-replace1-collab2-sleep-control1-children1:{config.Family.HistoryId:D}:{Revision(family)}:{grant.Id:D}\"";

    // Every rowversion at or below this value is committed, in any table and by
    // any writer, so "Version > cursor" can never skip a slower transaction.
    // It may be lower than strictly necessary; that only repeats a record.
    private async Task<long> ChangeCursor(CancellationToken ct) =>
        await db.Database.SqlQuery<long>($"SELECT CONVERT(bigint, MIN_ACTIVE_ROWVERSION()) - 1 AS Value").SingleAsync(ct);

    private const int MaxChangedRecords = 256;
    private const int MaxDeletedRecordIds = 2000;
    private sealed record RecordKey(string Collection, string Id, byte[] Version, bool Deleted);

    /// <summary>
    /// The incremental form of <see cref="ConditionalFullSnapshot"/> for care schema 2
    /// clients. Authorization, lifecycle barriers, invitation expiry and the ETag are
    /// identical; only the record lists are limited to rows changed after the cursor.
    /// </summary>
    public Task<ConditionalSnapshot<FamilyChangeSet>> ConditionalFamilyChanges(PilotIdentity user, Guid familyId,
        string? after, string? ifNoneMatch, CancellationToken ct) => FamilyTransaction(familyId, async () =>
    {
        if (after is not { Length: >= 1 and <= 19 } || !after.All(char.IsAsciiDigit) ||
            !long.TryParse(after, System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out var from))
            throw new ApiException(422, "invalid_input");
        var grant = await RequireGrant(user, familyId, null, ct);
        var family = await Family(familyId, ct);
        RequireFullFamily(family);
        await ExpireInvitations(family, ct);
        var etag = FullSnapshotETag(family, grant, 2);
        if (ifNoneMatch == etag) return new ConditionalSnapshot<FamilyChangeSet>(etag, null);
        var cursor = await ChangeCursor(ct);
        var text = cursor.ToString(System.Globalization.CultureInfo.InvariantCulture);
        FamilyChangeSet Reset() => new(1, text, true, null, [], [], [], 0, "");
        // A cursor from another database or a restore cannot be continued.
        if (from > cursor) return new ConditionalSnapshot<FamilyChangeSet>(etag, Reset());
        // Keys only: no record body is loaded to describe the complete live set.
        var keys = await db.FamilyRecords.Where(x => x.FamilyId == familyId)
            .Select(x => new RecordKey(x.Collection, x.Id, x.Version, x.Deleted)).ToArrayAsync(ct);
        var changed = keys.Where(x => (long)System.Buffers.Binary.BinaryPrimitives.ReadUInt64BigEndian(x.Version) > from).ToArray();
        if (changed.Count(x => !x.Deleted) > MaxChangedRecords || changed.Count(x => x.Deleted) > MaxDeletedRecordIds)
            return new ConditionalSnapshot<FamilyChangeSet>(etag, Reset());
        await CheckMemberSnapshotCapacity(family.Id, ct);
        var rows = changed.Any(x => !x.Deleted)
            ? await db.FamilyRecords.FromSqlInterpolated($"""
                SELECT * FROM dbo.FamilyRecords
                WHERE FamilyId = {familyId} AND Deleted = 0 AND Version > CONVERT(binary(8), {from})
                """).AsNoTracking().ToArrayAsync(ct)
            : [];
        string[] Deleted(string collection) => changed.Where(x => x.Deleted && x.Collection == collection)
            .Select(x => x.Id).Order(StringComparer.Ordinal).ToArray();
        var live = keys.Where(x => !x.Deleted).ToArray();
        var changes = new FamilyChangeSet(1, text, false, await BuildFullSnapshot(family, grant, rows, ct),
            Deleted("entry"), Deleted("care"), Deleted("extra"), live.Length,
            RecordDigest(live.Select(x => (x.Collection, x.Id, Convert.ToBase64String(x.Version)))));
        return new ConditionalSnapshot<FamilyChangeSet>(etag, FamilyAvailability.RequireResponseBudget(changes, diagnostics));
    }, ct);

    /// <summary>
    /// Order-independent fingerprint of every live record's collection, ID and
    /// version. It detects a client copy that differs from the server (a missed
    /// change, a hard-deleted row); it is not a security control. The app computes
    /// the same value in src/family/familyChanges.ts.
    /// </summary>
    public static string RecordDigest(IEnumerable<(string Collection, string Id, string Version)> records)
    {
        uint first = 0, second = 0;
        foreach (var (collection, id, version) in records)
        {
            uint a = 2166136261, b = 0x9747b28c;
            foreach (var part in new[] { collection, "\n", id, "\n", version })
                foreach (var unit in part)
                {
                    a = unchecked((a ^ unit) * 16777619);
                    b = unchecked((b ^ unit) * 0x01000193 + 0x9e3779b9);
                }
            first = unchecked(first + a);
            second = unchecked(second + b);
        }
        return first.ToString("x8", System.Globalization.CultureInfo.InvariantCulture) +
            second.ToString("x8", System.Globalization.CultureInfo.InvariantCulture);
    }

    private sealed record RecordConflictReceipt(string BaseVersion, string CurrentVersion,
        Guid? ReplacesOperationId, string? TimerCompletion);
    private sealed record RecordApplyOutcome(FeedReceipt? Receipt = null, string? Error = null);

    public Task<FeedReceipt> ApplyFullRecord(PilotIdentity user, Guid familyId, FullRecordOperation operation, CancellationToken ct) =>
        ApplyFullRecordCore(user, familyId, operation, null, ct);

    private async Task<FeedReceipt> ApplyFullRecordCore(PilotIdentity user, Guid familyId, FullRecordOperation operation,
        ChildScope? scope, CancellationToken ct)
    {
        var value = FullDomainValidation.Operation(operation);
        var startsSleep = operation.Kind == "create" && operation.Collection == "entry" &&
            value is { } start && PushPolicy.ActiveTimer(start) == "sleep";
        var finishesSleep = operation.TimerCompletion == "sleep";
        var collaborativeSave = RecordEditingPolicy.IsCollaborativeSave(operation);
        var firstDeleteWins = RecordEditingPolicy.IsFirstDeleteWins(operation);
        var action = scope is null ? "record-v2" : "record-v3";
        var conflictAction = scope is null ? "record-conflict-v2" : "record-conflict-v3";
        string RequestHash(FullRecordOperation intent) => scope is null
            ? Fingerprint(action, new { familyId, operation = intent })
            : Fingerprint(action, new { familyId, childId = scope.Id, childEpoch = scope.Epoch, operation = intent });
        var hash = RequestHash(operation);
        var json = value is null ? null : RecordJson(operation.Collection, value.Value);
        var outcome = await FamilyTransaction(familyId, async () =>
        {
            var grant = await RequireGrant(user, familyId, operation.MembershipId, ct);
            if (operation.HistoryId != config.Family.HistoryId) throw new ApiException(409, "history_changed");
            var family = await Family(familyId, ct);
            RequireFullFamily(family);
            var child = scope is null ? null : await ResolveChild(family, scope.Id, ct);
            var old = await Receipt(user, operation.OperationId, hash, ct);
            if (old is not null)
                return old.Action == conflictAction
                    ? new RecordApplyOutcome(Error: "record_changed")
                    : new RecordApplyOutcome(ReadResult<FeedReceipt>(old));
            if (scope is not null) RequireChildEpoch(family, child, scope.Epoch);
            RequireActiveChild(family, child);
            if (operation.Collection == "extra" && FullDomainValidation.IsExtraSingleton(operation.RecordId) && grant.Role != "owner")
                throw new ApiException(403, "record_forbidden");
            if (operation.Kind != "delete") await CheckCapacity(familyId, ct);
            RecordConflictReceipt? replacement = null;
            if (operation.ReplacesOperationId is Guid replacedOperationId)
            {
                var source = await db.Operations.SingleOrDefaultAsync(x =>
                    x.UserId == user.ObjectId && x.OperationId == replacedOperationId, ct);
                if (source is null || source.Action != conflictAction || source.FamilyId != familyId ||
                    source.MembershipId != operation.MembershipId || source.HistoryId != operation.HistoryId)
                    throw new ApiException(409, "conflict_resolution_unavailable");
                replacement = ReadResult<RecordConflictReceipt>(source);
                if (operation.BaseVersion != replacement.CurrentVersion ||
                    operation.TimerCompletion != replacement.TimerCompletion)
                    throw new ApiException(409, "conflict_resolution_changed");
                var original = operation with
                {
                    OperationId = replacedOperationId,
                    BaseVersion = replacement.BaseVersion,
                    ReplacesOperationId = replacement.ReplacesOperationId,
                    TimerCompletion = replacement.TimerCompletion
                };
                var originalHash = RequestHash(original);
                if (source.Fingerprint != originalHash)
                    throw new ApiException(409, "conflict_resolution_changed");
            }
            var idHash = RecordIdHash(operation.RecordId);
            var row = await ChildRecordQuery(familyId, child?.Id).SingleOrDefaultAsync(x => x.Collection == operation.Collection && x.IdHash == idHash, ct);
            RecordApplyOutcome IgnoreSleepAction()
            {
                var ignored = new FeedReceipt(operation.OperationId, config.Family.HistoryId,
                    ChildRevision(family, child), SleepActionIgnored: true);
                SaveReceipt(user, operation.OperationId, familyId, grant.Id, action, hash, ignored);
                return new RecordApplyOutcome(ignored);
            }
            if (operation.ObservedSleepStartId is Guid observedSleepStartId &&
                (observedSleepStartId != SleepStartId(family, child) ||
                 row is { Deleted: false } && ReadRecord(row).GetProperty("type").GetString() == "sleep" ||
                 await HasOtherActiveSleep(familyId, child?.Id, idHash, ct)))
                return IgnoreSleepAction();
            if (finishesSleep && row is not null)
            {
                if (row.Deleted) return IgnoreSleepAction();
                var sleep = ReadRecord(row);
                if (sleep.GetProperty("type").GetString() != "sleep")
                    throw new ApiException(412, "record_changed");
                if (sleep.TryGetProperty("end", out _)) return IgnoreSleepAction();
                if (operation.Kind == "delete" && row.RecordedBy != user.ObjectId)
                    throw new ApiException(403, "record_forbidden");
            }
            if (firstDeleteWins && row?.Deleted == true)
            {
                // A different member may already have deleted this ID. Acknowledge
                // this intent durably without changing the first tombstone or actor.
                var alreadyDeleted = new FeedReceipt(operation.OperationId, config.Family.HistoryId, ChildRevision(family, child));
                SaveReceipt(user, operation.OperationId, familyId, grant.Id, action, hash, alreadyDeleted);
                return new RecordApplyOutcome(alreadyDeleted);
            }
            if (operation.Kind == "create" && row is null)
            {
                if (operation.Collection == "entry" && operation.ObservedSleepStartId is null)
                    await GuardScopedTimer(familyId, child?.Id, operation.RecordId, value!.Value, ct);
                await CheckRecordBudget(familyId, null, json!, ct, additionalChildId: child?.Id);
                if (child is null)
                {
                    row = NewRecord(familyId, operation.Collection, value!.Value, user.ObjectId, json);
                    db.FamilyRecords.Add(row);
                    await QueueRecordPush(user, family, operation, value.Value, ct);
                }
                else
                {
                    var childRecord = NewRecord<FamilyChildRecordRow>(familyId, operation.Collection, value!.Value, user.ObjectId, json);
                    childRecord.ChildId = child.Id;
                    db.FamilyChildRecords.Add(childRecord);
                }
                if (startsSleep)
                {
                    if (child is null) family.SleepStartId = operation.OperationId;
                    else child.SleepStartId = operation.OperationId;
                }
            }
            else
            {
                if (row is null || row.Deleted || operation.Kind == "create" && !collaborativeSave ||
                    !collaborativeSave && !firstDeleteWins && Convert.ToBase64String(row.Version) != operation.BaseVersion)
                {
                    if (row is not null && !row.Deleted && value is not null &&
                        CanOfferConflictReplacement(grant, user, row, operation, value.Value))
                    {
                        var currentVersion = Convert.ToBase64String(row.Version);
                        SaveReceipt(user, operation.OperationId, familyId, grant.Id, conflictAction, hash,
                            new RecordConflictReceipt(operation.BaseVersion!, currentVersion,
                                operation.ReplacesOperationId, operation.TimerCompletion));
                        return new RecordApplyOutcome(Error: "record_changed");
                    }
                    throw new ApiException(412, "record_changed");
                }
                var previous = ReadRecord(row);
                var timerCompletion = operation.Collection == "entry" && value is not null &&
                    IsTimerCompletion(previous, value.Value);
                var completionKind = replacement?.TimerCompletion ?? (collaborativeSave ? operation.TimerCompletion : null);
                var competingTimerReplacement = completionKind is not null && value is not null &&
                    IsCompetingTimerCompletion(previous, value.Value, completionKind);
                if (operation.Kind != "delete" && operation.TimerCompletion is not null &&
                    replacement is null && !timerCompletion && !competingTimerReplacement) Invalid();
                if (grant.Role != "owner" && row.RecordedBy != user.ObjectId &&
                    !collaborativeSave && operation.Kind != "delete" &&
                    !(timerCompletion && IsPureTimerCompletion(previous, value!.Value)) && !competingTimerReplacement)
                    throw new ApiException(403, "record_forbidden");
                if (operation.Collection == "extra" && value is not null &&
                    previous.GetProperty("kind").GetString() != value.Value.GetProperty("kind").GetString()) Invalid();
                if (operation.Collection == "entry" && value is not null)
                    await GuardScopedTimer(familyId, child?.Id, operation.RecordId, value.Value, ct);
                var replacementJson = replacement is null || value is null ? null : ReplacementJson(previous, value.Value);
                if (operation.Kind != "delete") await CheckRecordBudget(familyId, row, json!, ct, replacementJson, additionalChildId: child?.Id);
                var previousEditor = row.LastEditedBy;
                row.LastEditedBy = user.ObjectId;
                if (operation.Kind == "delete")
                {
                    row.Deleted = true; row.RecordJson = "{}"; row.TimerEndedBy = null;
                    ClearConflictReplacement(row);
                    if (child is null && operation.Collection == "entry") await CancelRecordPush(familyId, operation.RecordId, ct);
                }
                else
                {
                    if (operation.Collection == "entry")
                    {
                        var affectsPush = PushPolicy.Categories.Contains(previous.GetProperty("type").GetString()!) ||
                            PushPolicy.Categories.Contains(value!.Value.GetProperty("type").GetString()!);
                        if (child is null && affectsPush && !JsonElement.DeepEquals(previous, value!.Value))
                        {
                            // Replace unsent notices with the latest state/actor, including category
                            // changes. A replay or a logically unchanged save must not alert again.
                            await CancelRecordPush(familyId, operation.RecordId, ct);
                            await QueueRecordPush(user, family, operation, value.Value, ct);
                        }
                        if (timerCompletion || competingTimerReplacement) row.TimerEndedBy = user.ObjectId;
                        else if (!PreservesTimerCompletion(previous, value!.Value)) row.TimerEndedBy = null;
                    }
                    row.RecordJson = json!;
                    if (replacement is not null)
                    {
                        row.ConflictReplacedBy = user.ObjectId;
                        row.ConflictPreviousEditedBy = previousEditor;
                        row.ConflictReplacedAt = Now;
                        row.ConflictPreviousJson = replacementJson;
                    }
                    else ClearConflictReplacement(row);
                }
                // A logically unchanged accepted update still consumes the base rowversion.
                db.Entry(row).Property(x => x.LastEditedBy).IsModified = true;
            }
            AdvanceChildRevision(family, child);
            var result = new FeedReceipt(operation.OperationId, config.Family.HistoryId, ChildRevision(family, child));
            SaveReceipt(user, operation.OperationId, familyId, grant.Id, action, hash, result);
            return new RecordApplyOutcome(result);
        }, ct);
        if (outcome.Error is not null) throw new ApiException(412, outcome.Error);
        return outcome.Receipt!;
    }

    public Task<FamilySummary> UpdateFullProfile(PilotIdentity user, Guid familyId, FullProfileRequest request, CancellationToken ct) => FamilyTransaction(familyId, async () =>
    {
        ValidateId(request.OperationId);
        var grant = await RequireOwner(user, familyId, ct);
        RequireContext(request, grant);
        var profile = FullDomainValidation.Profile(request.Profile);
        if (!FullDomainValidation.RowVersion(request.BaseVersion)) Invalid();
        var family = await Family(familyId, ct);
        RequireFullFamily(family);
        var hash = Fingerprint("profile-v2", new { familyId, request });
        var old = await Receipt(user, request.OperationId, hash, ct);
        if (old is not null) return Summary(family, grant);
        RequireActiveChild(family, null);
        await CheckCapacity(familyId, ct);
        if (Convert.ToBase64String(family.ProfileVersion) != request.BaseVersion) throw new ApiException(412, "profile_changed");
        family.BabyName = profile.Name;
        family.BabyBirthDate = profile.BirthDate;
        family.BabySex = profile.Sex;
        family.Revision++;
        SaveReceipt(user, request.OperationId, familyId, grant.Id, "profile-v2", hash, new OkResult());
        await db.SaveChangesAsync(ct);
        return Summary(family, grant);
    }, ct);

    private async Task<FullFamilySnapshot> FullSnapshotData(FamilyRow family, MembershipRow grant, CancellationToken ct, bool expire = true)
    {
        if (expire) await ExpireInvitations(family, ct);
        await CheckRecordBudget(family.Id, null, null, ct);
        await CheckMemberSnapshotCapacity(family.Id, ct);
        var records = await db.FamilyRecords.Where(x => x.FamilyId == family.Id && !x.Deleted).ToArrayAsync(ct);
        return FamilyAvailability.RequireResponseBudget(await BuildFullSnapshot(family, grant, records, ct), diagnostics);
    }

    // One definition of the snapshot envelope for both the complete read and the
    // change set, so the two can never describe a family differently.
    private async Task<FullFamilySnapshot> BuildFullSnapshot(FamilyRow family, MembershipRow grant, FamilyRecordRow[] records,
        CancellationToken ct)
    {
        var members = await db.Memberships.Where(x => x.FamilyId == family.Id && (x.Active || grant.Role == "owner")).OrderBy(x => x.GrantedAt).ToArrayAsync(ct);
        var invitations = grant.Role == "owner"
            ? await db.Invitations.Where(x => x.FamilyId == family.Id).OrderBy(x => x.Status == "pending" ? 0 : 1).ThenByDescending(x => x.CreatedAt).Take(100).ToArrayAsync(ct)
            : [];
        var transfer = await db.OwnershipTransfers.SingleOrDefaultAsync(x => x.FamilyId == family.Id && x.Status == "pending", ct);
        return new FullFamilySnapshot(2, new(family.BabyName, family.BabyBirthDate ?? "", family.BabySex),
            records.Where(x => x.Collection == "entry").OrderBy(x => x.Id, StringComparer.Ordinal)
                .Select(x => new SharedEntry(ReadRecord(x), Convert.ToBase64String(x.Version), x.RecordedBy, x.LastEditedBy,
                    x.TimerEndedBy, ReadReplacement(x))).ToArray(),
            records.Where(x => x.Collection == "care").OrderBy(x => x.Id, StringComparer.Ordinal)
                .Select(x => new SharedCareRecord(ReadRecord(x), Convert.ToBase64String(x.Version), x.RecordedBy, x.LastEditedBy)).ToArray(),
            Summary(family, grant), config.Family.HistoryId, Revision(family), members.Select(x => Member(x, grant.Role == "owner")).ToArray(),
            invitations.Select(Invitation).ToArray(), [], transfer is null ? null : Transfer(transfer), 1,
            records.Where(x => x.Collection == "extra").OrderBy(x => x.Id, StringComparer.Ordinal)
                .Select(x => new SharedExtraRecord(ReadRecord(x), Convert.ToBase64String(x.Version), x.RecordedBy, x.LastEditedBy)).ToArray(),
            config.Family.EnforceSingleActiveTimers, CrossMemberTimerCompletionEnabled: true,
            ConflictReplacementEnabled: true, CollaborativeEditingEnabled: true, SleepStartId: SleepStartId(family, null),
            ChildDirectorySchemaVersion: 1);
    }

    private sealed class RecordUsage
    {
        public int Records { get; set; }
        public int LiveRecords { get; set; }
        public int AuditRecords { get; set; }
        public long StoredBytes { get; set; }
    }
    private async Task CheckRecordBudget(Guid familyId, FamilyRecordRow? replaced, string? addedJson,
        CancellationToken ct, string? addedAuditJson = null, bool includeFullResponse = true, Guid? additionalChildId = null)
    {
        // Aggregate in SQL before loading any record bodies. DATALENGTH of an LOB
        // does not require parsing/allocating its JSON in the API. Reject oversized
        // legacy data before the more costly UTF-8 response-size calculation.
        var usage = additionalChildId is Guid childId
            ? await db.Database.SqlQuery<RecordUsage>($"""
                SELECT COUNT(*) AS Records,
                    COALESCE(SUM(CASE WHEN Deleted = 0 THEN 1 ELSE 0 END), 0) AS LiveRecords,
                    COALESCE(SUM(CASE WHEN Deleted = 0 AND ConflictPreviousJson IS NOT NULL THEN 1 ELSE 0 END), 0) AS AuditRecords,
                    COALESCE(SUM(CONVERT(bigint, DATALENGTH(RecordJson)) + COALESCE(DATALENGTH(ConflictPreviousJson), 0)), 0) AS StoredBytes
                FROM dbo.FamilyChildRecords WHERE FamilyId = {familyId} AND ChildId = {childId}
                """).SingleAsync(ct)
            : await db.Database.SqlQuery<RecordUsage>($"""
                SELECT COUNT(*) AS Records,
                    COALESCE(SUM(CASE WHEN Deleted = 0 THEN 1 ELSE 0 END), 0) AS LiveRecords,
                    COALESCE(SUM(CASE WHEN Deleted = 0 AND ConflictPreviousJson IS NOT NULL THEN 1 ELSE 0 END), 0) AS AuditRecords,
                    COALESCE(SUM(CONVERT(bigint, DATALENGTH(RecordJson)) + COALESCE(DATALENGTH(ConflictPreviousJson), 0)), 0) AS StoredBytes
                FROM dbo.FamilyRecords WHERE FamilyId = {familyId}
                """).SingleAsync(ct);
        var stored = usage.StoredBytes - (replaced is null ? 0 : 2L *
            (replaced.RecordJson.Length + (replaced.ConflictPreviousJson?.Length ?? 0))) +
            (addedJson is null ? 0 : 2L * (addedJson.Length + (addedAuditJson?.Length ?? 0)));
        var count = usage.Records + (addedJson is not null && replaced is null ? 1 : 0);
        var liveCount = usage.LiveRecords + (addedJson is not null && replaced is null ? 1 : 0);
        var growingCount = addedJson is not null && replaced is null;
        var oldResponseBytes = replaced is null ? 0 : FamilyAvailability.MeasureRecordResponse(replaced.RecordJson, diagnostics) +
            (replaced.ConflictPreviousJson is null ? 0 : Encoding.UTF8.GetByteCount(replaced.ConflictPreviousJson) + 256);
        var newResponseBytes = addedJson is null ? 0 : FamilyAvailability.MeasureRecordResponse(addedJson, diagnostics) +
            (addedAuditJson is null ? 0 : Encoding.UTF8.GetByteCount(addedAuditJson) + 256);
        var reducing = replaced is not null && addedJson is not null &&
            addedJson.Length + (addedAuditJson?.Length ?? 0) <=
                replaced.RecordJson.Length + (replaced.ConflictPreviousJson?.Length ?? 0) &&
            newResponseBytes <= oldResponseBytes;
        // Legacy histories over the new count cap can still read/edit/delete.
        // Oversized legacy payloads can be reduced without permitting further
        // growth; a snapshot remains explicitly blocked until it fits safely.
        if (reducing) return;
        FamilyAvailability.RequireBudget(stored, 0, count, liveCount, growingCount);
        // A scoped read still enforces the same stored-family safety budget,
        // but its response is measured only after selecting sleep/feed rows.
        // Full snapshots and writes keep the existing complete-response checks.
        if (!includeFullResponse) return;
        var jsonBytes = additionalChildId is Guid nonExtraChildId
            ? await db.Database.SqlQuery<long>($"""
                SELECT COALESCE(SUM(CONVERT(bigint, DATALENGTH(CONVERT(varchar(max), RecordJson COLLATE Latin1_General_100_BIN2_UTF8)))), 0) AS Value
                FROM dbo.FamilyChildRecords WHERE FamilyId = {familyId} AND ChildId = {nonExtraChildId} AND Deleted = 0 AND Collection <> 'extra'
                """).SingleAsync(ct)
            : await db.Database.SqlQuery<long>($"""
                SELECT COALESCE(SUM(CONVERT(bigint, DATALENGTH(CONVERT(varchar(max), RecordJson COLLATE Latin1_General_100_BIN2_UTF8)))), 0) AS Value
                FROM dbo.FamilyRecords WHERE FamilyId = {familyId} AND Deleted = 0 AND Collection <> 'extra'
                """).SingleAsync(ct);
        // Older extras preserved raw JSON. Some Unicode characters are escaped
        // even by the relaxed encoder, so raw UTF-8 length is not a safe estimate.
        // This pass is bounded by the storage/count preflight above; new extras
        // are stored canonically, without inflating photo base64 '+' characters.
        await foreach (var json in ChildRecordQuery(familyId, additionalChildId).AsNoTracking().Where(x => !x.Deleted && x.Collection == "extra")
            .Select(x => x.RecordJson).AsAsyncEnumerable().WithCancellation(ct))
            jsonBytes += FamilyAvailability.MeasureRecordResponse(json, diagnostics);
        jsonBytes += additionalChildId is Guid auditChildId
            ? await db.Database.SqlQuery<long>($"""
                SELECT COALESCE(SUM(CONVERT(bigint, DATALENGTH(CONVERT(varchar(max), ConflictPreviousJson COLLATE Latin1_General_100_BIN2_UTF8)))), 0) AS Value
                FROM dbo.FamilyChildRecords WHERE FamilyId = {familyId} AND ChildId = {auditChildId} AND Deleted = 0 AND ConflictPreviousJson IS NOT NULL
                """).SingleAsync(ct)
            : await db.Database.SqlQuery<long>($"""
                SELECT COALESCE(SUM(CONVERT(bigint, DATALENGTH(CONVERT(varchar(max), ConflictPreviousJson COLLATE Latin1_General_100_BIN2_UTF8)))), 0) AS Value
                FROM dbo.FamilyRecords WHERE FamilyId = {familyId} AND Deleted = 0 AND ConflictPreviousJson IS NOT NULL
                """).SingleAsync(ct);
        jsonBytes += (long)usage.AuditRecords * 256;
        jsonBytes -= replaced is null ? 0 : replaced.Collection == "extra"
            ? FamilyAvailability.MeasureRecordResponse(replaced.RecordJson, diagnostics) : Encoding.UTF8.GetByteCount(replaced.RecordJson);
        if (replaced?.ConflictPreviousJson is not null)
            jsonBytes -= Encoding.UTF8.GetByteCount(replaced.ConflictPreviousJson) + 256;
        jsonBytes += addedJson is null ? 0 : Encoding.UTF8.GetByteCount(addedJson);
        if (addedAuditJson is not null) jsonBytes += Encoding.UTF8.GetByteCount(addedAuditJson) + 256;
        FamilyAvailability.RequireBudget(stored, jsonBytes, count, liveCount, growingCount);
    }

    private static FamilyRecordRow NewRecord(Guid familyId, string collection, JsonElement value, Guid author, string? json = null)
        => NewRecord<FamilyRecordRow>(familyId, collection, value, author, json);

    private static T NewRecord<T>(Guid familyId, string collection, JsonElement value, Guid author, string? json = null)
        where T : FamilyRecordRow, new()
    {
        var id = value.GetProperty("id").GetString()!;
        return new T()
        {
            FamilyId = familyId,
            Collection = collection,
            Id = id,
            IdHash = RecordIdHash(id),
            RecordJson = json ?? RecordJson(collection, value),
            RecordedBy = author,
            LastEditedBy = author
        };
    }
    // Canonical response encoding makes byte accounting stable while avoiding
    // default HTML escaping of base64 '+' that could exceed the avatar SQL cap.
    private static string RecordJson(string collection, JsonElement value) =>
        JsonSerializer.Serialize(value, collection == "extra" ? FamilyAvailability.SnapshotJson : Json);
    private static string RecordIdHash(string id) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(id)));

    private static bool CanOfferConflictReplacement(MembershipRow grant, PilotIdentity user,
        FamilyRecordRow row, FullRecordOperation operation, JsonElement intended)
    {
        if (operation.Kind != "update" || operation.Collection != "entry") return false;
        var current = ReadRecord(row);
        var kind = current.GetProperty("type").GetString();
        if (kind is not ("feed" or "sleep") || intended.GetProperty("type").GetString() != kind) return false;
        if (grant.Role == "owner" || row.RecordedBy == user.ObjectId) return true;
        return operation.TimerCompletion == kind && IsCompetingTimerCompletion(current, intended, kind);
    }

    private static bool IsCompetingTimerCompletion(JsonElement current, JsonElement intended, string kind)
    {
        if (kind is not ("feed" or "sleep") ||
            current.GetProperty("type").GetString() != kind || intended.GetProperty("type").GetString() != kind ||
            !current.TryGetProperty("end", out _) || !intended.TryGetProperty("end", out _) ||
            current.TryGetProperty("feedRunning", out _) || intended.TryGetProperty("feedRunning", out _)) return false;
        return IsPureTimerCompletionFields(current, intended, kind);
    }

    private static bool IsPureTimerCompletionFields(JsonElement previous, JsonElement next, string kind)
    {
        static bool Same(JsonElement left, JsonElement right, string name) =>
            left.TryGetProperty(name, out var one) && right.TryGetProperty(name, out var two) &&
            JsonElement.DeepEquals(one, two);
        return Same(previous, next, "id") && Same(previous, next, "type") &&
            Same(previous, next, "start") && Same(previous, next, "note") &&
            (kind == "sleep" || Same(previous, next, "feedKind"));
    }

    private static string ReplacementJson(JsonElement previous, JsonElement next)
    {
        var kind = previous.GetProperty("type").GetString()!;
        var summary = new ReplacedEntrySummary(
            previous.GetProperty("id").GetString()!, kind,
            previous.GetProperty("start").GetDateTimeOffset(),
            previous.TryGetProperty("end", out var end) ? end.GetDateTimeOffset() : null,
            previous.TryGetProperty("amount", out var amount) ? amount.GetDecimal() : null,
            previous.TryGetProperty("feedKind", out var feedKind) ? feedKind.GetString() : null,
            !JsonElement.DeepEquals(previous.GetProperty("note"), next.GetProperty("note")));
        return JsonSerializer.Serialize(summary, Json);
    }

    private static SharedRecordReplacement? ReadReplacement(FamilyRecordRow row)
    {
        if (row.ConflictReplacedBy is null || row.ConflictReplacedAt is null || row.ConflictPreviousJson is null)
            return null;
        return new(row.ConflictReplacedBy.Value, row.ConflictPreviousEditedBy, row.ConflictReplacedAt.Value,
            JsonSerializer.Deserialize<ReplacedEntrySummary>(row.ConflictPreviousJson, Json)!);
    }

    private static void ClearConflictReplacement(FamilyRecordRow row)
    {
        row.ConflictReplacedBy = null;
        row.ConflictPreviousEditedBy = null;
        row.ConflictReplacedAt = null;
        row.ConflictPreviousJson = null;
    }

    private static bool IsTimerCompletion(JsonElement previous, JsonElement next)
    {
        var kind = PushPolicy.ActiveTimer(previous);
        return kind is not null && next.GetProperty("type").GetString() == kind &&
            PushPolicy.ActiveTimer(next) is null && next.TryGetProperty("end", out _);
    }

    private static bool IsPureTimerCompletion(JsonElement previous, JsonElement next)
    {
        if (!IsTimerCompletion(previous, next)) return false;
        // Finishing a bottle feed may replace its provisional amount with the
        // measured amount. All other feed content belongs to the starter.
        return IsPureTimerCompletionFields(previous, next, previous.GetProperty("type").GetString()!);
    }

    private static bool IsCompletedTimer(JsonElement value) =>
        value.GetProperty("type").GetString() is "sleep" or "feed" && value.TryGetProperty("end", out _);

    private static bool PreservesTimerCompletion(JsonElement previous, JsonElement next) =>
        IsCompletedTimer(previous) && IsCompletedTimer(next) &&
        previous.GetProperty("type").GetString() == next.GetProperty("type").GetString();

    private static JsonElement ReadRecord(FamilyRecordRow row)
    {
        using var json = JsonDocument.Parse(row.RecordJson);
        return json.RootElement.Clone();
    }
    private static void RequireFullFamily(FamilyRow family)
    {
        if (family.SchemaVersion != 2) throw new ApiException(409, "family_schema_unsupported");
    }
    private static void RequireLegacyFamily(FamilyRow family)
    {
        if (family.SchemaVersion != 1) throw new ApiException(409, "family_schema_unsupported");
    }
}
