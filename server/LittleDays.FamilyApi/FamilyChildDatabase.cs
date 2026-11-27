using Microsoft.EntityFrameworkCore;

namespace LittleDays.FamilyApi;

public sealed class FamilyChildRow
{
    public Guid FamilyId { get; set; }
    public Guid Id { get; set; }
    public Guid Epoch { get; set; }
    public Guid? SleepStartId { get; set; }
    public string Name { get; set; } = "";
    public string BirthDate { get; set; } = "";
    public string Sex { get; set; } = "unspecified";
    public long Revision { get; set; }
    public DateTimeOffset? ArchivedAt { get; set; }
    public byte[] ProfileVersion { get; set; } = [];
}

public sealed class FamilyChildRecordRow : FamilyRecordRow
{
    public Guid ChildId { get; set; }
}

// An opaque marker for a permanently deleted additional child. It never stores
// a profile, record content or the account that requested the deletion.
public sealed class FamilyDeletedChildRow
{
    public Guid FamilyId { get; set; }
    public Guid ChildId { get; set; }
    public DateTimeOffset DeletedAt { get; set; }
}

public sealed partial class PilotDatabase
{
    private static void ConfigureFamilyChildren(ModelBuilder model)
    {
        model.Entity<FamilyChildRow>(child =>
        {
            child.ToTable("FamilyChildren");
            child.HasKey(x => new { x.FamilyId, x.Id });
            child.Property(x => x.Name).HasMaxLength(100);
            child.Property(x => x.BirthDate).HasMaxLength(10);
            child.Property(x => x.Sex).HasMaxLength(11);
            child.Property(x => x.ProfileVersion).IsRowVersion();
            child.HasOne<FamilyRow>().WithMany().HasForeignKey(x => x.FamilyId).OnDelete(DeleteBehavior.Restrict);
        });
        model.Entity<FamilyChildRecordRow>(record =>
        {
            // Reuse the CLR fields, but keep two independent EF entities and key spaces.
            record.HasBaseType((Type?)null);
            record.ToTable("FamilyChildRecords");
            record.HasKey(x => new { x.FamilyId, x.ChildId, x.Collection, x.IdHash });
            record.Property(x => x.Collection).HasMaxLength(5).IsUnicode(false);
            record.Property(x => x.IdHash).HasMaxLength(64).IsUnicode(false);
            record.Property(x => x.Id).HasMaxLength(128);
            record.Property(x => x.Version).IsRowVersion();
            record.Property(x => x.ConflictPreviousJson).HasMaxLength(1024);
            record.HasOne<FamilyChildRow>().WithMany()
                .HasForeignKey(x => new { x.FamilyId, x.ChildId }).OnDelete(DeleteBehavior.Restrict);
        });
        model.Entity<FamilyDeletedChildRow>(deleted =>
        {
            deleted.ToTable("FamilyDeletedChildren");
            deleted.HasKey(x => new { x.FamilyId, x.ChildId });
            deleted.HasOne<FamilyRow>().WithMany().HasForeignKey(x => x.FamilyId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
