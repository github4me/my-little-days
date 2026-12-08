using Microsoft.EntityFrameworkCore;

namespace LittleDays.FamilyApi;

// Silent "family changed" pushes, so a phone can refresh its records, widgets and
// Watch while the app is in the background. They carry no record content: only
// identifiers the phone already holds. Best effort by design: the queue lives in
// memory, so a restart loses at most one pending signal per family, and the phone
// still refreshes as before when it is opened. No SQL row is written per change.
public sealed class BackgroundRefreshQueue(PushSettings settings, TimeProvider clock)
{
    private const int MaxFamilies = 10_000;
    private readonly object gate = new();
    private readonly Dictionary<Guid, Pending> pending = new();
    private readonly Dictionary<Guid, DateTimeOffset> lastSent = new();
    private readonly PushWakeSignal signal = new();
    private TimeSpan Gap => TimeSpan.FromSeconds(settings.BackgroundRefreshSeconds);

    private sealed class Pending
    {
        public DateTimeOffset DueAt;
        // The one account that made every change in this window, if there is one.
        // Its own phones already hold the change and are not woken for it.
        public Guid? OnlyActor;
        public bool MixedActors;
    }
    public sealed record Due(Guid FamilyId, Guid? ExcludedUserId);

    public void Changed(Guid familyId, Guid? actor)
    {
        if (!settings.BackgroundRefreshEnabled || familyId == Guid.Empty) return;
        var now = clock.GetUtcNow();
        lock (gate)
        {
            if (!pending.TryGetValue(familyId, out var item))
            {
                if (pending.Count >= MaxFamilies) return;
                // The first change after a quiet period goes out at once; later
                // changes inside the gap share one trailing push.
                var due = lastSent.TryGetValue(familyId, out var sent) && sent + Gap > now ? sent + Gap : now;
                item = new Pending { DueAt = due, OnlyActor = actor, MixedActors = actor is null };
                pending[familyId] = item;
            }
            else if (item.OnlyActor != actor) { item.MixedActors = true; item.OnlyActor = null; }
        }
        signal.Notify();
    }

    public IReadOnlyList<Due> TakeDue()
    {
        var now = clock.GetUtcNow();
        lock (gate)
        {
            var due = pending.Where(x => x.Value.DueAt <= now).Select(x => x.Key).ToArray();
            var result = new List<Due>(due.Length);
            foreach (var id in due)
            {
                var item = pending[id];
                pending.Remove(id);
                lastSent[id] = now;
                result.Add(new(id, item.MixedActors ? null : item.OnlyActor));
            }
            foreach (var old in lastSent.Where(x => x.Value + Gap <= now).Select(x => x.Key).ToArray()) lastSent.Remove(old);
            return result;
        }
    }

    public TimeSpan Delay()
    {
        var now = clock.GetUtcNow();
        lock (gate)
        {
            if (pending.Count == 0) return TimeSpan.FromMinutes(1);
            var next = pending.Values.Min(x => x.DueAt) - now;
            return next <= TimeSpan.Zero ? TimeSpan.Zero : next < TimeSpan.FromMinutes(1) ? next : TimeSpan.FromMinutes(1);
        }
    }

    public Task Wait(TimeSpan delay, CancellationToken ct) => signal.Wait(delay, ct);
}

public sealed class BackgroundRefreshSender(PilotDatabase db, PilotConfiguration config, TimeProvider clock, RecoveryGate recovery,
    IPushGateway gateway)
{
    private const int MaxInstallationsPerFamily = 60;

    // Every check the visible alerts make is repeated here at send time: current
    // history, active membership, live family, undeleted account, cohort, project.
    public async Task<int> Send(BackgroundRefreshQueue.Due due, CancellationToken ct)
    {
        if (recovery.Blocked || !config.Push.BackgroundRefreshEnabled) return 0;
        var now = clock.GetUtcNow();
        var excluded = due.ExcludedUserId ?? Guid.Empty;
        var devices = await (from device in db.PushInstallations.AsNoTracking()
            join grant in db.Memberships on device.MembershipId equals grant.Id
            join family in db.Families on device.FamilyId equals family.Id
            where device.FamilyId == due.FamilyId && device.HistoryId == config.Family.HistoryId && device.UserId != excluded &&
                device.Enabled && device.CategoryMask == 0 && device.ExpiresAt > now &&
                device.TokenHash != null && device.ProtectedToken != "" &&
                device.ProjectId == config.Push.ProjectId && device.Environment == config.Push.Environment &&
                grant.Active && grant.UserId == device.UserId && grant.FamilyId == device.FamilyId && family.DeletedAt == null &&
                !db.AccountDeletions.Any(x => x.UserId == device.UserId)
            orderby device.Id
            select device).Take(MaxInstallationsPerFamily).ToArrayAsync(ct);
        var sent = 0;
        foreach (var device in devices.Where(x => config.Push.Allows(x.UserId)))
        {
            if (recovery.Blocked) break;
            string token;
            try { token = new PushTokenProtector(config.Push).Unprotect(device.ProtectedToken); }
            catch (System.Security.Cryptography.CryptographicException) { continue; }
            catch (FormatException) { continue; }
            var result = await gateway.Send(new PushEnvelope(token, device.Locale, Guid.NewGuid(), device.FamilyId,
                device.MembershipId, device.HistoryId, device.Id, device.Generation, now.AddHours(1), PushEnvelope.RefreshKind), ct);
            if (result.Outcome == "unregistered")
                await db.PushInstallations.Where(x => x.Id == device.Id && x.Generation == device.Generation)
                    .ExecuteUpdateAsync(s => s.SetProperty(x => x.Enabled, false).SetProperty(x => x.ProtectedToken, "")
                        .SetProperty(x => x.TokenHash, (string?)null), ct);
            if (result.Outcome is "accepted" or "sent") sent++;
        }
        return sent;
    }
}

public sealed class BackgroundRefreshWorker(IServiceScopeFactory scopes, BackgroundRefreshQueue queue, RecoveryGate recovery,
    ILogger<BackgroundRefreshWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                if (!recovery.Blocked)
                    foreach (var due in queue.TakeDue())
                    {
                        await using var scope = scopes.CreateAsyncScope();
                        await scope.ServiceProvider.GetRequiredService<BackgroundRefreshSender>().Send(due, stoppingToken);
                    }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { return; }
            catch (Exception) { logger.LogWarning("A background refresh push was not sent. No private details logged."); }
            try { await queue.Wait(queue.Delay(), stoppingToken); }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { return; }
        }
    }
}
