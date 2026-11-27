-- Permanent child deletion keeps only an opaque marker. No profile, record or
-- account data is retained for a deleted child. Both changes are additive: the
-- previous API ignores the new column and never reads the new table.
ALTER TABLE dbo.Families ADD PrimaryChildDeletedAt datetimeoffset(7) NULL;
GO

CREATE TABLE dbo.FamilyDeletedChildren (
    FamilyId uniqueidentifier NOT NULL,
    ChildId uniqueidentifier NOT NULL,
    DeletedAt datetimeoffset(7) NOT NULL,
    CONSTRAINT PK_FamilyDeletedChildren PRIMARY KEY (FamilyId, ChildId),
    CONSTRAINT FK_FamilyDeletedChildren_Families_FamilyId FOREIGN KEY (FamilyId) REFERENCES dbo.Families (Id),
    CONSTRAINT CK_FamilyDeletedChildren_ChildId CHECK (ChildId <> FamilyId)
);
GRANT SELECT, INSERT, DELETE ON OBJECT::dbo.FamilyDeletedChildren TO [family_pilot_runtime];
