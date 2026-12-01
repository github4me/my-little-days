using Microsoft.Data.SqlClient;

namespace LittleDays.DatabaseMigrator.Tests;

public sealed class FamilyChildrenMigrationTests
{
    [SqlFact]
    public async Task AdditiveUpgradePreservesLegacyRowVersionsTombstonesAndAcceptsOldWrites()
    {
        await using var db = await TestDatabase.Create();
        db.Runner(scripts: MigrationRunner.Scripts().Take(14).ToArray()).Apply();
        await db.Execute("""
            DECLARE @a uniqueidentifier='11111111-1111-1111-1111-111111111111';
            INSERT dbo.Families(Id,BabyName,Revision,CreatedAt,SchemaVersion)
            VALUES(@a,N'Synthetic primary',7,SYSUTCDATETIME(),2);
            INSERT dbo.FamilyRecords(FamilyId,Collection,IdHash,Id,RecordJson,RecordedBy,LastEditedBy,Deleted)
            VALUES(@a,'entry',REPLICATE('a',64),'legacy',N'{}',NEWID(),NEWID(),1);
            """);
        const string legacy = "SELECT CHECKSUM_AGG(BINARY_CHECKSUM(FamilyId,IdHash,Id,RecordJson,Deleted,Version)) FROM dbo.FamilyRecords";
        var before = await db.Count(legacy);
        var upgrade = db.Runner();
        Assert.Equal(["0015_FamilyChildren.sql", "0016_SleepStartControl.sql", "0017_PrimaryChildArchive.sql", "0018_SleepAiChildScope.sql",
            "0019_FamilyChildDeletion.sql", "0020_DeviceSessions.sql"], upgrade.Pending());
        upgrade.Apply();
        Assert.Equal(before, await db.Count(legacy));
        Assert.Empty(upgrade.Pending());
        upgrade.Apply();
        Assert.Empty(upgrade.Pending());
        Assert.Equal(8, await db.Count("""
            SELECT COUNT(*) FROM sys.database_permissions
            WHERE grantee_principal_id=DATABASE_PRINCIPAL_ID('family_pilot_runtime')
              AND major_id IN (OBJECT_ID('dbo.FamilyChildren'),OBJECT_ID('dbo.FamilyChildRecords'))
              AND state='G' AND permission_name IN ('SELECT','INSERT','UPDATE','DELETE')
            """));
        await db.Execute("""
            INSERT dbo.FamilyRecords(FamilyId,Collection,IdHash,Id,RecordJson,RecordedBy,LastEditedBy,Deleted)
            VALUES('11111111-1111-1111-1111-111111111111','entry',REPLICATE('b',64),'legacy-new',N'{}',NEWID(),NEWID(),0);
            """);
        Assert.Equal(2, await db.Count("SELECT COUNT(*) FROM dbo.FamilyRecords"));
        Assert.Equal(0, await db.Count("SELECT COUNT(*) FROM dbo.FamilyChildRecords"));
        Assert.Equal(1, await db.Count("SELECT COUNT(*) FROM dbo.Families WHERE SleepStartId IS NULL"));
    }

    [SqlFact]
    public async Task PrimaryArchiveMigrationRetainsOriginalProfileAndRecordVersions()
    {
        await using var db = await TestDatabase.Create();
        db.Runner(scripts: MigrationRunner.Scripts().Take(16).ToArray()).Apply();
        await db.Execute("""
            DECLARE @a uniqueidentifier='11111111-1111-1111-1111-111111111111';
            INSERT dbo.Families(Id,BabyName,Revision,CreatedAt,SchemaVersion,SleepStartId)
            VALUES(@a,N'Synthetic primary',7,SYSUTCDATETIME(),2,NEWID());
            INSERT dbo.FamilyRecords(FamilyId,Collection,IdHash,Id,RecordJson,RecordedBy,LastEditedBy,Deleted)
            VALUES(@a,'entry',REPLICATE('a',64),'legacy',N'{}',NEWID(),NEWID(),1);
            """);
        const string profile = "SELECT BINARY_CHECKSUM(Id,BabyName,Revision,ProfileVersion,SleepStartId) FROM dbo.Families";
        const string record = "SELECT BINARY_CHECKSUM(FamilyId,IdHash,Version,Deleted) FROM dbo.FamilyRecords";
        var before = (await db.Count(profile), await db.Count(record));
        var upgrade = db.Runner();
        Assert.Equal(["0017_PrimaryChildArchive.sql", "0018_SleepAiChildScope.sql", "0019_FamilyChildDeletion.sql", "0020_DeviceSessions.sql"], upgrade.Pending());
        upgrade.Apply();
        Assert.Empty(upgrade.Pending());
        upgrade.Apply();
        Assert.Empty(upgrade.Pending());
        Assert.Equal(before, (await db.Count(profile), await db.Count(record)));
        Assert.Equal(1, await db.Count("""
            SELECT COUNT(*) FROM dbo.Families WHERE PrimaryChildEpoch IS NULL AND PrimaryChildArchivedAt IS NULL
            """));
    }

    [SqlFact]
    public async Task ChildDeletionMigrationIsAdditiveGrantsOnlyMarkerAccessAndVerifiesItsCatalog()
    {
        await using var db = await TestDatabase.Create();
        db.Runner(scripts: MigrationRunner.Scripts().Take(18).ToArray()).Apply();
        await db.Execute("""
            DECLARE @a uniqueidentifier='11111111-1111-1111-1111-111111111111';
            INSERT dbo.Families(Id,BabyName,Revision,CreatedAt,SchemaVersion,PrimaryChildEpoch,PrimaryChildArchivedAt)
            VALUES(@a,N'Synthetic primary',7,SYSUTCDATETIME(),2,NEWID(),SYSUTCDATETIME());
            INSERT dbo.FamilyRecords(FamilyId,Collection,IdHash,Id,RecordJson,RecordedBy,LastEditedBy,Deleted)
            VALUES(@a,'entry',REPLICATE('a',64),'legacy',N'{}',NEWID(),NEWID(),0);
            INSERT dbo.FamilyChildren(FamilyId,Id,Epoch,Name,BirthDate,Sex,Revision)
            VALUES(@a,'33333333-3333-3333-3333-333333333333',NEWID(),N'Synthetic sibling','','unspecified',1);
            """);
        const string profile = "SELECT BINARY_CHECKSUM(Id,BabyName,Revision,ProfileVersion,PrimaryChildEpoch,PrimaryChildArchivedAt) FROM dbo.Families";
        const string record = "SELECT BINARY_CHECKSUM(FamilyId,IdHash,Version,Deleted) FROM dbo.FamilyRecords";
        const string sibling = "SELECT BINARY_CHECKSUM(FamilyId,Id,Epoch,Name,Revision,ProfileVersion) FROM dbo.FamilyChildren";
        var before = (await db.Count(profile), await db.Count(record), await db.Count(sibling));
        var upgrade = db.Runner();
        Assert.Equal(["0019_FamilyChildDeletion.sql", "0020_DeviceSessions.sql"], upgrade.Pending());
        upgrade.Apply();
        Assert.Empty(upgrade.Pending());
        upgrade.Apply();
        Assert.Empty(upgrade.Pending());
        Assert.Equal(before, (await db.Count(profile), await db.Count(record), await db.Count(sibling)));
        Assert.Equal(1, await db.Count("SELECT COUNT(*) FROM dbo.Families WHERE PrimaryChildDeletedAt IS NULL"));
        Assert.Equal(0, await db.Count("SELECT COUNT(*) FROM dbo.FamilyDeletedChildren"));
        Assert.Equal(3, await db.Count("""
            SELECT COUNT(*) FROM sys.database_permissions
            WHERE grantee_principal_id=DATABASE_PRINCIPAL_ID('family_pilot_runtime')
              AND major_id=OBJECT_ID('dbo.FamilyDeletedChildren') AND state='G'
            """));
        Assert.Equal(0, await db.Count("""
            SELECT COUNT(*) FROM sys.database_permissions
            WHERE grantee_principal_id=DATABASE_PRINCIPAL_ID('family_pilot_runtime')
              AND major_id=OBJECT_ID('dbo.FamilyDeletedChildren') AND permission_name NOT IN ('SELECT','INSERT','DELETE')
            """));
        await db.Execute("""
            INSERT dbo.FamilyDeletedChildren(FamilyId,ChildId,DeletedAt)
            VALUES('11111111-1111-1111-1111-111111111111','33333333-3333-3333-3333-333333333333',SYSUTCDATETIME());
            """);
        // The original child is marked on its family row, never in the marker table.
        var own = await Assert.ThrowsAsync<SqlException>(() => db.Execute("""
            INSERT dbo.FamilyDeletedChildren(FamilyId,ChildId,DeletedAt)
            VALUES('11111111-1111-1111-1111-111111111111','11111111-1111-1111-1111-111111111111',SYSUTCDATETIME());
            """));
        Assert.Equal(547, own.Number);
        var orphan = await Assert.ThrowsAsync<SqlException>(() => db.Execute("""
            INSERT dbo.FamilyDeletedChildren(FamilyId,ChildId,DeletedAt)
            VALUES('22222222-2222-2222-2222-222222222222','33333333-3333-3333-3333-333333333333',SYSUTCDATETIME());
            """));
        Assert.Equal(547, orphan.Number);
        await db.Execute("ALTER TABLE dbo.FamilyDeletedChildren NOCHECK CONSTRAINT CK_FamilyDeletedChildren_ChildId");
        Assert.Contains("CK_FamilyDeletedChildren_ChildId", Assert.ThrowsAny<Exception>(() => db.Runner().Pending()).ToString());
    }

    [SqlFact]
    public async Task CompositeChildForeignKeyRejectsRecordsFromAnotherFamilyAndCatalogRejectsDisabledKey()
    {
        await using var db = await TestDatabase.Create();
        db.Runner().Apply();
        await db.Execute("""
            INSERT dbo.Families(Id,BabyName,Revision,CreatedAt)
            VALUES('11111111-1111-1111-1111-111111111111',N'Family A',1,SYSUTCDATETIME()),
                  ('22222222-2222-2222-2222-222222222222',N'Family B',1,SYSUTCDATETIME());
            INSERT dbo.FamilyChildren(FamilyId,Id,Epoch,Name,BirthDate,Sex,Revision)
            VALUES('11111111-1111-1111-1111-111111111111','33333333-3333-3333-3333-333333333333',NEWID(),N'Child A','','unspecified',1);
            """);
        var error = await Assert.ThrowsAsync<SqlException>(() => db.Execute("""
            INSERT dbo.FamilyChildRecords(FamilyId,ChildId,Collection,IdHash,Id,RecordJson,RecordedBy,LastEditedBy,Deleted)
            VALUES('22222222-2222-2222-2222-222222222222','33333333-3333-3333-3333-333333333333','entry',
                REPLICATE('a',64),'record',N'{}',NEWID(),NEWID(),0);
            """));
        Assert.Equal(547, error.Number);
        await db.Execute("ALTER TABLE dbo.FamilyChildRecords NOCHECK CONSTRAINT FK_FamilyChildRecords_FamilyChildren");
        Assert.Contains("FK_FamilyChildRecords_FamilyChildren", Assert.ThrowsAny<Exception>(() => db.Runner().Pending()).ToString());
    }
}
