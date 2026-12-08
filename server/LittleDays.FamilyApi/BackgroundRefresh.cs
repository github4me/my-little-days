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
    private const int MaxReceipts = 10_000;
    // Expo suggests checking receipts about 15 minutes after sending.
    public static readonly TimeSpan ReceiptDelay = TimeSpan.FromMinutes(15);
    private readonly object gate = new();
    private readonly Dictionary<Guid, Pending> pending = new();
    private readonly List<ReceiptCheck> receipts = new();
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
    /// A provider ticket to look up later. Held in memory only, like the queue.
    public sealed record ReceiptCheck(string ReceiptId, Guid InstallationId, int Generation, DateTimeOffset DueAt, int Attempt);

    public void AddReceipts(IEnumerable<ReceiptCheck> checks)
    {
        lock (gate)
            foreach (var check in checks)
                if (receipts.Count < MaxReceipts) receipts.Add(check);
    }

    public IReadOnlyList<ReceiptCheck> TakeDueReceipts(int max = 100)
    {
        var now = clock.GetUtcNow();
        lock (gate)
        {
            var due = receipts.Where(x => x.DueAt <= now).Take(max).ToArray();
            foreach (var item in due) receipts.Remove(item);
            return due;
        }
    }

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
            if (pending.Count == 0 && receipts.Count == 0) return TimeSpan.FromMinutes(1);
            var next = pending.Values.Select(x => x.DueAt).Concat(receipts.Select(x => x.DueAt)).Min() - now;
            return next <= TimeSpan.Zero ? TimeSpan.Zero : next < TimeSpan.FromMinutes(1) ? next : TimeSpan.FromMinutes(1);
        }
    }

    public Task Wait(TimeSpan delay, CancellationToken ct) => signal.Wait(delay, ct);
}

public sealed class BackgroundRefreshSender(PilotDatabase db, PilotConfiguration config, TimeProvider clock, RecoveryGate recovery,
    IPushGateway gateway, BackgroundRefreshQueue? queue = null, ILogger<BackgroundRefreshSender>? logger = null)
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
        var allowed = devices.Where(x => config.Push.Allows(x.UserId)).ToArray();
        int sent = 0, unregistered = 0, failed = 0;
        var errors = new SortedSet<string>(StringComparer.Ordinal);
        var tickets = new List<BackgroundRefreshQueue.ReceiptCheck>();
        foreach (var device in allowed)
        {
            if (recovery.Blocked) break;
            string token;
            try { token = new PushTokenProtector(config.Push).Unprotect(device.ProtectedToken); }
            catch (System.Security.Cryptography.CryptographicException) { failed++; errors.Add("token_key_unavailable"); continue; }
            catch (FormatException) { failed++; errors.Add("token_key_unavailable"); continue; }
            var result = await gateway.Send(new PushEnvelope(token, device.Locale, Guid.NewGuid(), device.FamilyId,
                device.MembershipId, device.HistoryId, device.Id, device.Generation, now.AddHours(1), PushEnvelope.RefreshKind), ct);
            if (result.Outcome == "unregistered")
            {
                unregistered++;
                await Disable(device.Id, device.Generation, ct);
            }
            else if (result.Outcome is "accepted" or "sent")
            {
                sent++;
                if (result.ReceiptId is { } receipt)
                    tickets.Add(new(receipt, device.Id, device.Generation, now + BackgroundRefreshQueue.ReceiptDelay, 1));
            }
            else
            {
                failed++;
                if (result.Error.Length > 0) errors.Add(result.Error);
            }
        }
        queue?.AddReceipts(tickets);
        // Counts and fixed error codes only: no family, account, device or token.
        logger?.LogInformation(
            "Silent refresh push: {Devices} devices, {Accepted} accepted by the provider, {Unregistered} no longer installed, {Failed} failed{Errors}.",
            allowed.Length, sent, unregistered, failed, errors.Count == 0 ? "" : " (" + string.Join(", ", errors) + ")");
        return sent;
    }

    /// Looks up provider receipts: whether Apple accepted each push for
    /// delivery. Whether iOS then woke the app is not visible to the server.
    public async Task<int> CheckReceipts(IReadOnlyList<BackgroundRefreshQueue.ReceiptCheck> checks, CancellationToken ct)
    {
        if (checks.Count == 0 || recovery.Blocked || !config.Push.BackgroundRefreshEnabled) return 0;
        int delivered = 0, unregistered = 0, failed = 0, pendingAgain = 0;
        var errors = new SortedSet<string>(StringComparer.Ordinal);
        var again = new List<BackgroundRefreshQueue.ReceiptCheck>();
        foreach (var check in checks)
        {
            if (recovery.Blocked) break;
            var result = await gateway.Receipt(check.ReceiptId, ct);
            switch (result.Outcome)
            {
                case "sent": delivered++; break;
                case "unregistered":
                    unregistered++;
                    await Disable(check.InstallationId, check.Generation, ct);
                    break;
                case "retry" when check.Attempt < 2:
                    pendingAgain++;
                    again.Add(check with { DueAt = clock.GetUtcNow() + BackgroundRefreshQueue.ReceiptDelay, Attempt = check.Attempt + 1 });
                    break;
                default:
                    failed++;
                    if (result.Error.Length > 0) errors.Add(result.Error);
                    break;
            }
        }
        queue?.AddReceipts(again);
        logger?.LogInformation(
            "Silent refresh receipts: {Checked} checked, {Delivered} accepted by Apple, {Unregistered} no longer installed, {Failed} failed{Errors}, {Pending} not ready yet.",
            checks.Count, delivered, unregistered, failed, errors.Count == 0 ? "" : " (" + string.Join(", ", errors) + ")", pendingAgain);
        return delivered;
    }

    private Task<int> Disable(Guid installationId, int generation, CancellationToken ct) =>
        db.PushInstallations.Where(x => x.Id == installationId && x.Generation == generation)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.Enabled, false).SetProperty(x => x.ProtectedToken, "")
                .SetProperty(x => x.TokenHash, (string?)null), ct);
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
                {
                    foreach (var due in queue.TakeDue())
                    {
                        await using var scope = scopes.CreateAsyncScope();
                        await scope.ServiceProvider.GetRequiredService<BackgroundRefreshSender>().Send(due, stoppingToken);
                    }
                    var receipts = queue.TakeDueReceipts();
                    if (receipts.Count > 0)
                    {
                        await using var scope = scopes.CreateAsyncScope();
                        await scope.ServiceProvider.GetRequiredService<BackgroundRefreshSender>().CheckReceipts(receipts, stoppingToken);
                    }
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { return; }
            catch (Exception) { logger.LogWarning("A background refresh push was not sent. No private details logged."); }
            try { await queue.Wait(queue.Delay(), stoppingToken); }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { return; }
        }
    }
}
