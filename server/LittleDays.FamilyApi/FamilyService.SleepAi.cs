using Microsoft.EntityFrameworkCore;

namespace LittleDays.FamilyApi;

public sealed partial class FamilyService
{
    internal Guid SleepAiHistoryEpoch => config.Family.HistoryId;

    internal async Task PurgeSleepAiFailuresForAccount(Guid userId, CancellationToken ct)
    {
        var affectedFamilies = db.Memberships.Where(x => x.UserId == userId).Select(x => x.FamilyId)
            .Union(db.Feeds.Where(x => x.RecordedBy == userId || x.LastEditedBy == userId).Select(x => x.FamilyId))
            .Union(db.FamilyRecords.Where(x => x.RecordedBy == userId || x.LastEditedBy == userId ||
                x.TimerEndedBy == userId || x.ConflictReplacedBy == userId || x.ConflictPreviousEditedBy == userId).Select(x => x.FamilyId));
        // Remove capture authority without cancelling other members' normal AI
        // predictions. Completion checks this authoritative row, not its claim.
        await db.SleepAiJobs.Where(x => x.UserId == userId ||
            x.FamilyId != null && affectedFamilies.Contains(x.FamilyId.Value))
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.DiagnosticsConsentVersion, (string?)null)
                .SetProperty(x => x.DiagnosticsHistoryEpoch, (Guid?)null)
                .SetProperty(x => x.ExchangeHistoryEpoch, (Guid?)null), ct);
        await db.SleepAiFailedOutputs.Where(x => x.UserId == userId ||
            x.FamilyId != null && affectedFamilies.Contains(x.FamilyId.Value)).ExecuteDeleteAsync(ct);
        await db.SleepAiExchanges.Where(x => x.UserId == userId ||
            x.FamilyId != null && affectedFamilies.Contains(x.FamilyId.Value)).ExecuteDeleteAsync(ct);
    }
    // Authorizes client-projected data without creating a family, copying its
    // records to SQL, or holding a lifecycle lock over an external AI request.
    public Task<bool> AuthorizeSleepPrediction(PilotIdentity user, SleepPredictionRequest request, CancellationToken ct) =>
        ReadTransaction(() => AuthorizeSleepPredictionCore(user, request.FamilyId, request.MembershipId, request.HistoryId, ct,
            request.ChildId, request.ChildEpoch), ct);

    internal async Task<bool> AuthorizeSleepPredictionCore(PilotIdentity user, Guid? familyId, Guid? membershipId, Guid? historyId,
        CancellationToken ct, Guid? childId = null, Guid? childEpoch = null)
    {
        var context = new[] { familyId, membershipId, historyId };
        if (context.Any(x => x == Guid.Empty) || context.Any(x => x is null) && context.Any(x => x is not null) ||
            (childId is null) != (childEpoch is null) || childId == Guid.Empty || childEpoch == Guid.Empty ||
            childId is not null && familyId is null)
            throw new ApiException(422, "invalid_input");
        await RequireAccount(user, ct);
        if (familyId is Guid family)
        {
            if (historyId != config.Family.HistoryId) throw new ApiException(409, "history_changed");
            var grant = await (from member in db.Memberships.AsNoTracking()
                join familyRow in db.Families.AsNoTracking() on member.FamilyId equals familyRow.Id
                where member.UserId == user.ObjectId && member.FamilyId == family && member.Active && familyRow.DeletedAt == null
                select new { member.Id, familyRow.PrimaryChildArchivedAt, familyRow.PrimaryChildDeletedAt, familyRow.PrimaryChildEpoch })
                .SingleOrDefaultAsync(ct)
                ?? throw new ApiException(403, "membership_revoked");
            if (grant.Id != membershipId) throw new ApiException(409, "membership_changed");
            if (childId is null || childId == family)
            {
                // A deleted original child stays fenced even if an older API
                // build cleared its archive time.
                if (grant.PrimaryChildArchivedAt is not null || grant.PrimaryChildDeletedAt is not null)
                    throw new ApiException(409, "child_archived");
                if (childEpoch is not null && childEpoch != (grant.PrimaryChildEpoch ?? family))
                    throw new ApiException(409, "child_epoch_changed");
            }
            else
            {
                var child = await db.FamilyChildren.AsNoTracking().Where(x => x.Id == childId && x.FamilyId == family)
                    .Select(x => new { x.Epoch, x.ArchivedAt }).SingleOrDefaultAsync(ct)
                    ?? throw new ApiException(404, "child_not_found");
                if (child.ArchivedAt is not null) throw new ApiException(409, "child_archived");
                if (child.Epoch != childEpoch) throw new ApiException(409, "child_epoch_changed");
            }
        }
        return true;
    }
}
