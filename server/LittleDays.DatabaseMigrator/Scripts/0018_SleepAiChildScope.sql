ALTER TABLE dbo.SleepAiJobs
    ADD ChildId uniqueidentifier NULL, ChildEpoch uniqueidentifier NULL;
GO

ALTER TABLE dbo.SleepAiJobs WITH CHECK
    ADD CONSTRAINT CK_SleepAiJobs_ChildScope CHECK (
        (ChildId IS NULL AND ChildEpoch IS NULL)
        OR (ChildId IS NOT NULL AND ChildEpoch IS NOT NULL AND FamilyId IS NOT NULL
            AND ChildId <> '00000000-0000-0000-0000-000000000000'
            AND ChildEpoch <> '00000000-0000-0000-0000-000000000000')
    );
