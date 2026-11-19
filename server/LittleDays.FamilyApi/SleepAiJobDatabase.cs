using Microsoft.EntityFrameworkCore;

namespace LittleDays.FamilyApi;

public sealed partial class PilotDatabase
{
    public DbSet<SleepAiJobRow> SleepAiJobs => Set<SleepAiJobRow>();
    public DbSet<SleepAiRevocationRow> SleepAiRevocations => Set<SleepAiRevocationRow>();
    public DbSet<SleepAiAttemptRow> SleepAiAttempts => Set<SleepAiAttemptRow>();
    public DbSet<SleepAiFailedOutputRow> SleepAiFailedOutputs => Set<SleepAiFailedOutputRow>();
    public DbSet<SleepAiExchangeRow> SleepAiExchanges => Set<SleepAiExchangeRow>();
    private static void ConfigureSleepAiJobs(ModelBuilder model)
    {
        model.Entity<SleepAiJobRow>(e =>
        {
            e.ToTable("SleepAiJobs"); e.HasKey(x => new { x.UserId, x.Id });
            e.Property(x => x.InputRevision).HasMaxLength(64).IsUnicode(false);
            e.Property(x => x.RequestHash).HasMaxLength(64).IsUnicode(false);
            e.Property(x => x.State).HasMaxLength(12).IsUnicode(false);
            e.Property(x => x.ErrorCode).HasMaxLength(40).IsUnicode(false);
            e.Property(x => x.DiagnosticsConsentVersion).HasMaxLength(40).IsUnicode(false);
            e.Property(x => x.RequestJson).HasColumnType("nvarchar(max)");
            e.Property(x => x.ResultJson).HasColumnType("nvarchar(max)");
            e.HasIndex(x => new { x.State, x.CreatedAt });
            e.HasIndex(x => x.ExpiresAt);
            e.HasIndex(x => new { x.UserId, x.ConsentGeneration });
            e.HasIndex(x => x.MembershipId);
        });
        model.Entity<SleepAiRevocationRow>(e =>
        {
            e.ToTable("SleepAiRevocations"); e.HasKey(x => new { x.UserId, x.Kind, x.Id });
            e.Property(x => x.Kind).HasMaxLength(8).IsUnicode(false);
            e.HasIndex(x => x.ExpiresAt);
        });
        model.Entity<SleepAiAttemptRow>(e =>
        {
            e.ToTable("SleepAiAttempts"); e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.UserId, x.StartedAt });
            e.HasIndex(x => x.StartedAt); e.HasIndex(x => x.LeaseUntil);
        });
        model.Entity<SleepAiFailedOutputRow>(e =>
        {
            e.ToTable("SleepAiFailedOutputs"); e.HasKey(x => new { x.UserId, x.JobId, x.Run, x.Attempt });
            e.Property(x => x.Reason).HasMaxLength(64).IsUnicode(false);
            e.Property(x => x.Model).HasMaxLength(100).IsUnicode(false);
            e.Property(x => x.ResponseText).HasColumnType("nvarchar(max)");
            e.Property(x => x.FailureFieldsJson).HasMaxLength(1024);
            e.HasIndex(x => x.ExpiresAt);
            e.HasIndex(x => new { x.UserId, x.ConsentGeneration });
            e.HasIndex(x => x.FamilyId);
            e.HasIndex(x => x.MembershipId);
            e.HasIndex(x => x.HistoryEpoch);
        });
        model.Entity<SleepAiExchangeRow>(e =>
        {
            e.ToTable("SleepAiExchanges"); e.HasKey(x => new { x.UserId, x.JobId, x.Run, x.Attempt });
            e.Property(x => x.RequestBody).HasColumnType("nvarchar(max)");
            e.Property(x => x.ResponseBody).HasColumnType("nvarchar(max)");
            e.Property(x => x.ProviderRequestId).HasMaxLength(200).IsUnicode(false);
            e.Property(x => x.Outcome).HasMaxLength(32).IsUnicode(false);
            e.HasIndex(x => x.ExpiresAt);
            e.HasIndex(x => new { x.UserId, x.ConsentGeneration });
            e.HasIndex(x => x.FamilyId); e.HasIndex(x => x.MembershipId); e.HasIndex(x => x.HistoryEpoch);
        });
    }
}

public sealed class SleepAiJobRow
{
    public Guid UserId { get; set; }
    public Guid Id { get; set; }
    public Guid ConsentGeneration { get; set; }
    public Guid? FamilyId { get; set; }
    public Guid? MembershipId { get; set; }
    public Guid? HistoryId { get; set; }
    public Guid? ChildId { get; set; }
    public Guid? ChildEpoch { get; set; }
    public string InputRevision { get; set; } = "";
    public string RequestHash { get; set; } = "";
    public string State { get; set; } = "queued";
    public DateTimeOffset RequestNow { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
    public string? RequestJson { get; set; }
    public string? ResultJson { get; set; }
    public string? ErrorCode { get; set; }
    public Guid? LeaseId { get; set; }
    public DateTimeOffset? LeaseUntil { get; set; }
    public int Runs { get; set; }
    public string? DiagnosticsConsentVersion { get; set; }
    public Guid? DiagnosticsHistoryEpoch { get; set; }
    public Guid? ExchangeHistoryEpoch { get; set; }
}

// No public API projection. Administrative access is restricted to unexpired,
// current-epoch rows; no FK because jobs expire before this seven-day evidence.
public sealed class SleepAiExchangeRow
{
    public Guid UserId { get; set; }
    public Guid JobId { get; set; }
    public int Run { get; set; }
    public int Attempt { get; set; }
    public Guid ConsentGeneration { get; set; }
    public Guid? FamilyId { get; set; }
    public Guid? MembershipId { get; set; }
    public Guid HistoryEpoch { get; set; }
    public int SchemaVersion { get; set; }
    public DateTimeOffset StartedAt { get; set; }
    public DateTimeOffset? FinishedAt { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
    public string RequestBody { get; set; } = "";
    public string? ResponseBody { get; set; }
    public long RequestBytes { get; set; }
    public long ResponseBytes { get; set; }
    public bool RequestTruncated { get; set; }
    public bool ResponseTruncated { get; set; }
    public int? HttpStatus { get; set; }
    public string? ProviderRequestId { get; set; }
    public string Outcome { get; set; } = "dispatching";
    public double DurationMs { get; set; }
}

// Restricted diagnostic payloads are independent of midnight-expiring jobs.
// No input history, prompt, credentials or public API projection belongs here.
public sealed class SleepAiFailedOutputRow
{
    public Guid UserId { get; set; }
    public Guid JobId { get; set; }
    public int Run { get; set; }
    public int Attempt { get; set; }
    public Guid ConsentGeneration { get; set; }
    public Guid? FamilyId { get; set; }
    public Guid? MembershipId { get; set; }
    public Guid HistoryEpoch { get; set; }
    public string Reason { get; set; } = "";
    public int? PeriodIndex { get; set; }
    public string? FailureFieldsJson { get; set; }
    public string? ResponseText { get; set; }
    public int OriginalLength { get; set; }
    public bool Truncated { get; set; }
    public DateTimeOffset OccurredAt { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
    public double DurationMs { get; set; }
    public string Model { get; set; } = "";
}

public sealed class SleepAiRevocationRow
{
    public Guid UserId { get; set; }
    public string Kind { get; set; } = "";
    public Guid Id { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
}

public sealed class SleepAiAttemptRow
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public DateTimeOffset StartedAt { get; set; }
    public DateTimeOffset? LeaseUntil { get; set; }
}
