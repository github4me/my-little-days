-- The primary child is identified by Families.Id and remains in the legacy tables.
-- Additional children never occupy an old endpoint's record key space.
CREATE TABLE dbo.FamilyChildren (
    FamilyId uniqueidentifier NOT NULL,
    Id uniqueidentifier NOT NULL,
    Epoch uniqueidentifier NOT NULL,
    Name nvarchar(100) NOT NULL,
    BirthDate nvarchar(10) NOT NULL,
    Sex nvarchar(11) NOT NULL,
    Revision bigint NOT NULL,
    ArchivedAt datetimeoffset(7) NULL,
    ProfileVersion rowversion NOT NULL,
    CONSTRAINT PK_FamilyChildren PRIMARY KEY (FamilyId, Id),
    CONSTRAINT FK_FamilyChildren_Families_FamilyId FOREIGN KEY (FamilyId) REFERENCES dbo.Families (Id),
    CONSTRAINT CK_FamilyChildren_Id CHECK (Id <> FamilyId),
    CONSTRAINT CK_FamilyChildren_Sex CHECK (Sex IN ('male','female','unspecified')),
    CONSTRAINT CK_FamilyChildren_Revision CHECK (Revision >= 1)
);

CREATE TABLE dbo.FamilyChildRecords (
    FamilyId uniqueidentifier NOT NULL,
    ChildId uniqueidentifier NOT NULL,
    Collection varchar(5) NOT NULL,
    IdHash varchar(64) NOT NULL,
    Id nvarchar(128) NOT NULL,
    RecordJson nvarchar(max) NOT NULL,
    RecordedBy uniqueidentifier NOT NULL,
    LastEditedBy uniqueidentifier NOT NULL,
    TimerEndedBy uniqueidentifier NULL,
    ConflictReplacedBy uniqueidentifier NULL,
    ConflictPreviousEditedBy uniqueidentifier NULL,
    ConflictReplacedAt datetimeoffset(7) NULL,
    ConflictPreviousJson nvarchar(1024) NULL,
    Deleted bit NOT NULL,
    Version rowversion NOT NULL,
    ActiveTimerKind AS (CONVERT(varchar(5), CASE WHEN Deleted = 0 AND Collection = 'entry' AND JSON_VALUE(RecordJson, '$.type') = 'sleep' AND JSON_VALUE(RecordJson, '$.end') IS NULL THEN 'sleep' WHEN Deleted = 0 AND Collection = 'entry' AND JSON_VALUE(RecordJson, '$.type') = 'feed' AND JSON_VALUE(RecordJson, '$.feedRunning') = 'true' THEN 'feed' ELSE NULL END)) PERSISTED,
    CONSTRAINT PK_FamilyChildRecords PRIMARY KEY (FamilyId, ChildId, Collection, IdHash),
    CONSTRAINT FK_FamilyChildRecords_FamilyChildren FOREIGN KEY (FamilyId, ChildId) REFERENCES dbo.FamilyChildren (FamilyId, Id),
    CONSTRAINT CK_FamilyChildRecords_Collection CHECK (Collection IN ('entry','care','extra')),
    CONSTRAINT CK_FamilyChildRecords_Json CHECK (ISJSON(RecordJson) = 1 AND (DATALENGTH(RecordJson) <= 131072 OR (Collection = 'extra' AND Id = 'avatar' AND COALESCE(JSON_VALUE(RecordJson, '$.kind'), '') = 'avatar' AND DATALENGTH(RecordJson) <= 35651584))),
    CONSTRAINT CK_FamilyChildRecords_ConflictReplacement CHECK (
        (ConflictReplacedBy IS NULL AND ConflictPreviousEditedBy IS NULL AND ConflictReplacedAt IS NULL AND ConflictPreviousJson IS NULL)
        OR (ConflictReplacedBy IS NOT NULL AND ConflictReplacedAt IS NOT NULL AND ConflictPreviousJson IS NOT NULL AND
            Collection = 'entry' AND ISJSON(ConflictPreviousJson) = 1 AND DATALENGTH(ConflictPreviousJson) <= 2048))
);
CREATE INDEX IX_FamilyChildRecords_ActiveTimer ON dbo.FamilyChildRecords (FamilyId, ChildId, ActiveTimerKind);
CREATE INDEX IX_FamilyChildRecords_RecordedBy ON dbo.FamilyChildRecords (RecordedBy);
CREATE INDEX IX_FamilyChildRecords_LastEditedBy ON dbo.FamilyChildRecords (LastEditedBy);
CREATE INDEX IX_FamilyChildRecords_TimerEndedBy ON dbo.FamilyChildRecords (TimerEndedBy) WHERE TimerEndedBy IS NOT NULL;
CREATE INDEX IX_FamilyChildRecords_ConflictReplacedBy ON dbo.FamilyChildRecords (ConflictReplacedBy) WHERE ConflictReplacedBy IS NOT NULL;
CREATE INDEX IX_FamilyChildRecords_ConflictPreviousEditedBy ON dbo.FamilyChildRecords (ConflictPreviousEditedBy) WHERE ConflictPreviousEditedBy IS NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.FamilyChildren TO [family_pilot_runtime];
GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.FamilyChildRecords TO [family_pilot_runtime];
