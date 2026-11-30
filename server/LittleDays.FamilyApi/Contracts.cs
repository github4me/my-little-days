using System.Text.Json;
using System.Text.Json.Serialization;

namespace LittleDays.FamilyApi;

// Authentication acknowledgment only. This is never an account/family authorization result.
public sealed record TokenSession(Guid UserId)
{
    public string Status => "token_valid";
    public string AccountAccess => "pending";
    public string FamilyAccess => "pending";
}

public sealed record FamilyUser(Guid Id, string DisplayName, string Email);
public sealed record FamilySummary(Guid Id, string BabyName, string Role, Guid MembershipId, string? BabyBirthDate, string ProfileVersion);
public sealed record FamilyMember(Guid Id, string DisplayName, string? Email, string Role, Guid MembershipId, string Status, DateTimeOffset? EndedAt);
public sealed record FamilyInvitation(Guid Id, string Email, DateTimeOffset ExpiresAt, string Status, string? DeclineReason = null, Guid? AcceptedMembershipId = null);
public sealed record PendingFamilyInvitation(Guid Id, Guid FamilyId, string OwnerDisplayName, DateTimeOffset ExpiresAt);
public sealed record OwnershipTransfer(Guid Id, Guid FromUserId, Guid ToUserId, string Status, DateTimeOffset CreatedAt);
public sealed record AccountDeletion(Guid DeletionId, string Status, DateTimeOffset RequestedAt);
public sealed record DeleteAccountRequest(Guid OperationId, string ReceiptSecret);
public sealed record DeletionStatusRequest(Guid DeletionId, string ReceiptSecret);
public sealed record SharedFeedInput(DateTimeOffset Start, DateTimeOffset End, decimal Amount, string Note);
public sealed record SharedFeed(Guid Id, string Version, Guid RecordedBy, Guid LastEditedBy,
    DateTimeOffset Start, DateTimeOffset End, decimal Amount, string Note);
public sealed record FamilySnapshot(FamilySummary Family, Guid HistoryId, string Revision,
    FamilyMember[] Members, FamilyInvitation[] Invitations, SharedFeed[] Feeds, OwnershipTransfer? OwnershipTransfer);
public sealed record FeedOperation(Guid OperationId, Guid RecordId, Guid MembershipId, Guid HistoryId,
    string Kind, string? BaseVersion, SharedFeedInput? Feed);
public sealed record FeedReceipt(Guid OperationId, Guid HistoryId, string Revision,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)] bool SleepActionIgnored = false);
public sealed record FullFamilyCapabilities(int SchemaVersion, string[] RecordKinds, int MaxSeedBytes,
    int ExtrasSchemaVersion = 1, int CareSchemaVersion = 2, bool ConflictReplacementEnabled = true,
    bool CollaborativeEditingEnabled = true);
public sealed record FullFamilyProfile(string Name, string BirthDate, string Sex);
public sealed record ReplacedEntrySummary(string Id, string Type, DateTimeOffset Start,
    DateTimeOffset? End = null, decimal? Amount = null, string? FeedKind = null, bool NoteChanged = false);
public sealed record SharedRecordReplacement(Guid ReplacedBy, Guid? PreviousEditedBy,
    DateTimeOffset ReplacedAt, ReplacedEntrySummary PreviousEntry);
public sealed record SharedEntry(JsonElement Entry, string Version, Guid RecordedBy, Guid LastEditedBy,
    Guid? EndedBy = null, SharedRecordReplacement? Replacement = null);
/// <summary>Authoritative live sleep/feed records for one account and current family grant; not a full family snapshot.</summary>
public sealed record SleepFeedSnapshot(int SchemaVersion, Guid FamilyId, Guid UserId, Guid MembershipId,
    Guid HistoryId, string Role, string Revision, SharedEntry[] Entries, Guid SleepStartId = default);
public sealed record SharedCareRecord(JsonElement Record, string Version, Guid RecordedBy, Guid LastEditedBy);
public sealed record SharedExtraRecord(JsonElement Record, string Version, Guid RecordedBy, Guid LastEditedBy);
public sealed record FullFamilySnapshot(int SchemaVersion, FullFamilyProfile Profile,
    SharedEntry[] Entries, SharedCareRecord[] CareRecords, FamilySummary Family, Guid HistoryId, string Revision,
    FamilyMember[] Members, FamilyInvitation[] Invitations, SharedFeed[] Feeds, OwnershipTransfer? OwnershipTransfer,
    int ExtrasSchemaVersion = 1, SharedExtraRecord[]? ExtraRecords = null, bool WatchRecordingEnabled = false,
    int CareSchemaVersion = 2, bool CrossMemberTimerCompletionEnabled = false,
    bool ConflictReplacementEnabled = false, bool CollaborativeEditingEnabled = false, Guid SleepStartId = default,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)] int ChildDirectorySchemaVersion = 0)
{
    // Legacy apps reject new care kinds. Omit them from the old representation,
    // never relabel them or delete the underlying records. Existing per-record
    // operations/version checks still protect all writes.
    public FullFamilySnapshot ForCareSchema(int version) => version == 2 ? this : this with
    {
        CareSchemaVersion = 1,
        CareRecords = CareRecords.Where(item => item.Record.GetProperty("kind").GetString() != "supplement").ToArray()
    };
}
/// <summary>
/// Records changed since a cursor issued by the complete V2 snapshot (or by an
/// earlier change set), plus everything else a complete snapshot carries.
/// <c>Snapshot</c> lists only changed live records; the three Deleted lists name
/// records that no longer exist. RecordCount and RecordDigest describe EVERY live
/// record, so a client can prove its merged copy equals a complete snapshot and
/// otherwise fall back to one. Reset means "read the complete snapshot instead".
/// </summary>
public sealed record FamilyChangeSet(int SchemaVersion, string Cursor, bool Reset, FullFamilySnapshot? Snapshot,
    string[] DeletedEntryIds, string[] DeletedCareRecordIds, string[] DeletedExtraRecordIds,
    int RecordCount, string RecordDigest);
public sealed record CreateFullFamilyRequest(Guid OperationId, string ConsentRevision, JsonElement Seed, bool DeclinePendingInvitations = false);
public sealed record CreateFullFamilyResult(Guid OperationId, Guid FamilyId, Guid MembershipId, Guid HistoryId, string SeedDigest, FullFamilySnapshot Snapshot);
public sealed record FullRecordOperation(Guid OperationId, string RecordId, Guid MembershipId, Guid HistoryId,
    string Kind, string Collection, string? BaseVersion, JsonElement? Entry, JsonElement? CareRecord,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] JsonElement? ExtraRecord = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] Guid? ReplacesOperationId = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? TimerCompletion = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? EditPolicy = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] Guid? ObservedSleepStartId = null);
public sealed record FullProfileRequest(Guid OperationId, Guid? MembershipId, Guid? HistoryId,
    string BaseVersion, JsonElement Profile) : IGrantContext;
public sealed record CreateFamilyRequest(Guid OperationId, string BabyName);
public interface IGrantContext { Guid? MembershipId { get; } Guid? HistoryId { get; } }
public sealed record CreateInvitationRequest(Guid OperationId, string Email, Guid? MembershipId = null, Guid? HistoryId = null) : IGrantContext;
public sealed record OperationRequest(Guid OperationId, Guid? MembershipId = null, Guid? HistoryId = null, Guid? TargetMembershipId = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)] bool DeclineOtherInvitations = false,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)] int? RequiredSchemaVersion = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? RequiredExtrasSchemaVersion = null) : IGrantContext;
public sealed record ProfileRequest(Guid OperationId, string BaseVersion, string BabyName, string? BabyBirthDate, Guid? MembershipId = null, Guid? HistoryId = null) : IGrantContext;
public sealed record NominateOwnerRequest(Guid OperationId, Guid UserId, Guid? MembershipId = null, Guid? HistoryId = null) : IGrantContext;
public sealed record InvitationResult(FamilyInvitation Invitation);
public sealed record MeResult(FamilyUser User, FamilySummary[] Families, PendingFamilyInvitation[] PendingInvitations, AccountDeletion? AccountDeletion);
public sealed record OkResult(bool Ok = true);
public sealed class ApiException(int status, string code) : Exception(code)
{
    public int Status { get; } = status;
    public string Code { get; } = code;
}
