using Microsoft.Data.SqlClient;

namespace LittleDays.DatabaseMigrator.Tests;

public sealed class DeviceSessionsMigrationTests
{
    [Fact]
    public void DeviceSessionsIsTheTwentiethApprovedScript()
    {
        var scripts = MigrationRunner.Scripts().ToArray();
        Assert.Equal("0020_DeviceSessions.sql", scripts[19].Name);
        Assert.Equal(20, SchemaVerifier.Version(scripts.Take(20).Select(x => x.Name)));
    }

    [SqlFact]
    public async Task AdditiveUpgradeLeavesExistingDataAloneAndGrantsOnlyRowAccess()
    {
        await using var db = await TestDatabase.Create();
        db.Runner(scripts: MigrationRunner.Scripts().Take(19).ToArray()).Apply();
        await db.Execute("""
            INSERT dbo.Families(Id,BabyName,Revision,CreatedAt,SchemaVersion)
            VALUES('11111111-1111-1111-1111-111111111111',N'Synthetic primary',7,SYSUTCDATETIME(),2);
            """);
        const string family = "SELECT BINARY_CHECKSUM(Id,BabyName,Revision,ProfileVersion) FROM dbo.Families";
        var before = await db.Count(family);
        var upgrade = db.Runner(scripts: MigrationRunner.Scripts().Take(20).ToArray());
        Assert.Equal(["0020_DeviceSessions.sql"], upgrade.Pending());
        upgrade.Apply();
        Assert.Empty(upgrade.Pending());
        upgrade.Apply();
        Assert.Empty(upgrade.Pending());
        Assert.Equal(before, await db.Count(family));
        Assert.Equal(0, await db.Count("SELECT COUNT(*) FROM dbo.DeviceSessions"));
        Assert.Equal(4, await db.Count("""
            SELECT COUNT(*) FROM sys.database_permissions
            WHERE grantee_principal_id=DATABASE_PRINCIPAL_ID('family_pilot_runtime')
              AND major_id=OBJECT_ID('dbo.DeviceSessions') AND state='G'
              AND permission_name IN ('SELECT','INSERT','UPDATE','DELETE')
            """));
        Assert.Equal(0, await db.Count("""
            SELECT COUNT(*) FROM sys.database_permissions
            WHERE grantee_principal_id=DATABASE_PRINCIPAL_ID('family_pilot_runtime')
              AND major_id=OBJECT_ID('dbo.DeviceSessions') AND permission_name NOT IN ('SELECT','INSERT','UPDATE','DELETE')
            """));
        const string insert = """
            INSERT dbo.DeviceSessions(Id,UserId,ReuseKey,Generation,CredentialHash,AccessHash,AccessExpiresAt,
                PreviousAccessHash,PreviousAccessExpiresAt,CreatedAt,VerifiedAt,LastUsedAt,RevokedAt,RevokedReason)
            VALUES(NEWID(),NEWID(),CRYPT_GEN_RANDOM(32),{0},CRYPT_GEN_RANDOM(32),CRYPT_GEN_RANDOM(32),SYSUTCDATETIME(),
                {1},{2},SYSUTCDATETIME(),SYSUTCDATETIME(),SYSUTCDATETIME(),{3},{4});
            """;
        await db.Execute(string.Format(insert, "1", "NULL", "NULL", "NULL", "NULL"));
        await db.Execute(string.Format(insert, "2", "CRYPT_GEN_RANDOM(32)", "SYSUTCDATETIME()", "SYSUTCDATETIME()", "'reuse'"));
        foreach (var bad in new[]
        {
            string.Format(insert, "0", "NULL", "NULL", "NULL", "NULL"),
            string.Format(insert, "1", "CRYPT_GEN_RANDOM(32)", "NULL", "NULL", "NULL"),
            string.Format(insert, "1", "NULL", "NULL", "SYSUTCDATETIME()", "NULL"),
            string.Format(insert, "1", "NULL", "NULL", "NULL", "'reuse'"),
            string.Format(insert, "1", "NULL", "NULL", "SYSUTCDATETIME()", "'other'")
        })
            Assert.Equal(547, (await Assert.ThrowsAsync<SqlException>(() => db.Execute(bad))).Number);
        await db.Execute("ALTER TABLE dbo.DeviceSessions NOCHECK CONSTRAINT CK_DeviceSessions_Revoked");
        Assert.Contains("CK_DeviceSessions_Revoked", Assert.ThrowsAny<Exception>(() => upgrade.Pending()).ToString());
    }
}
