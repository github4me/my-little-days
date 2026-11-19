-- Preserve the legacy profile and record keys when the original child is archived.
ALTER TABLE dbo.Families ADD PrimaryChildEpoch uniqueidentifier NULL,
    PrimaryChildArchivedAt datetimeoffset(7) NULL;
