-- Record the last committed sleep-start intent separately for each child.
-- Nullable columns preserve the existing data and previous API schema contract.
ALTER TABLE dbo.Families ADD SleepStartId uniqueidentifier NULL;
ALTER TABLE dbo.FamilyChildren ADD SleepStartId uniqueidentifier NULL;
