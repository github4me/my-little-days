using System.Text.Json;

namespace LittleDays.FamilyApi;

/// <summary>Version and limits for the child-scoped family APIs.</summary>
public sealed record FamilyChildrenCapabilities(int MultiChildSchemaVersion, bool CanAddChild, int MaxChildren,
    bool CanDeleteChild = false, bool CanImportChildren = false);

/// <summary>Stable child identity, profile and synchronization metadata.</summary>
public sealed record FamilyChild(Guid Id, Guid Epoch, bool IsPrimary, FullFamilyProfile Profile, string ProfileVersion,
    string Revision, DateTimeOffset? ArchivedAt, Guid SleepStartId = default,
    string? AvatarVersion = null, bool HasReminders = false,
    [property: System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)] DateTimeOffset? DeletedAt = null);

/// <summary>The authorized grant and its complete child directory, without record bodies.</summary>
public sealed record FamilyChildDirectory(int SchemaVersion, Guid FamilyId, Guid UserId, Guid MembershipId, Guid HistoryId,
    string Role, bool CanAddChild, int MaxChildren, FamilyChild[] Children, bool CanArchivePrimary = false,
    bool CanDeleteChild = false, Guid[]? DeletedChildIds = null);

/// <summary>All current records for one child, with original writer and version information.</summary>
public sealed record FamilyChildSnapshot(int SchemaVersion, Guid FamilyId, Guid UserId, Guid MembershipId, Guid HistoryId,
    string Role, FamilyChild Child, SharedEntry[] Entries, SharedCareRecord[] CareRecords, SharedExtraRecord[] ExtraRecords);

/// <summary>Current sleep and feeding records for one child.</summary>
public sealed record FamilyChildSleepFeedSnapshot(int SchemaVersion, Guid FamilyId, Guid UserId, Guid MembershipId, Guid HistoryId,
    string Role, Guid ChildId, Guid ChildEpoch, string Revision, SharedEntry[] Entries, Guid SleepStartId = default);

/// <summary>A single child portrait with its authorized family, child and lifecycle scope.</summary>
public sealed record FamilyChildAvatar(int SchemaVersion, Guid FamilyId, Guid UserId, Guid MembershipId, Guid HistoryId,
    string Role, Guid ChildId, Guid ChildEpoch, SharedExtraRecord? Avatar);

/// <summary>Create an additional child for the active owner's family.</summary>
public sealed record CreateFamilyChildRequest(Guid OperationId, Guid? MembershipId, Guid? HistoryId, JsonElement Profile) : IGrantContext;

/// <summary>Update the selected child's profile with its current version.</summary>
public sealed record UpdateFamilyChildRequest(Guid OperationId, Guid? MembershipId, Guid? HistoryId, Guid ChildId,
    Guid ChildEpoch, string BaseVersion, JsonElement Profile) : IGrantContext;

/// <summary>Archive or restore a child, preserving all records.</summary>
public sealed record ArchiveFamilyChildRequest(Guid OperationId, Guid? MembershipId, Guid? HistoryId, Guid ChildId,
    Guid ChildEpoch, string BaseVersion, [property: System.Text.Json.Serialization.JsonRequired] bool Archived) : IGrantContext;

/// <summary>Permanently delete a child and every record stored for it.</summary>
public sealed record DeleteFamilyChildRequest(Guid OperationId, Guid? MembershipId, Guid? HistoryId, Guid ChildId,
    Guid ChildEpoch, string BaseVersion) : IGrantContext;

/// <summary>Durable acknowledgement that a child and its records were removed.</summary>
public sealed record FamilyChildDeletion(Guid ChildId, DateTimeOffset DeletedAt);

/// <summary>An immutable record operation with an explicit child and lifecycle epoch.</summary>
public sealed record FamilyChildRecordOperation(Guid ChildId, Guid ChildEpoch, FullRecordOperation Operation);

/// <summary>Durable acknowledgement of a write, bound to the original child and epoch.</summary>
public sealed record FamilyChildRecordReceipt(Guid ChildId, Guid ChildEpoch, Guid OperationId, Guid HistoryId, string Revision,
    [property: System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingDefault)] bool SleepActionIgnored = false);

/// <summary>One reviewed local child seed, with the local ID used to verify the import.</summary>
/// <remarks>An archived seed is imported as a hidden child. The primary seed is never archived.</remarks>
public sealed record LocalFamilyChildSeed(Guid LocalChildId, JsonElement Seed, bool Archived = false);

/// <summary>Atomically create a family and import its reviewed child roster.</summary>
public sealed record CreateMultiChildFamilyRequest(Guid OperationId, string ConsentRevision, JsonElement PrimarySeed,
    LocalFamilyChildSeed[] AdditionalSeeds, bool DeclinePendingInvitations = false);

/// <summary>Map a reviewed local seed to its durable server child ID and exact seed digest.</summary>
public sealed record ChildSeedReceipt(Guid LocalChildId, Guid ChildId, string SeedDigest);

/// <summary>The primary activation receipt and the acknowledgements for any additional children.</summary>
public sealed record CreateMultiChildFamilyResult(CreateFullFamilyResult Primary, ChildSeedReceipt[] AdditionalChildren);
