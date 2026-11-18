using LittleDays.DatabaseMigrator;

namespace LittleDays.DatabaseMigrator.Tests;

public sealed class SleepAiExchangeMigrationTests
{
    [Theory]
    [InlineData("[RequestBytes]>=(-1)", "RequestBytes >= -1")]
    [InlineData("[ResponseBytes]>=(-(1))", "ResponseBytes >= -1")]
    [InlineData("([HttpStatus]>=(100) AND [HttpStatus]<=(599))", "HttpStatus BETWEEN 100 AND 599")]
    [InlineData("[HttpStatus] IS NULL OR ([HttpStatus]>=(100) AND [HttpStatus]<=(599))", "HttpStatus IS NULL OR HttpStatus BETWEEN 100 AND 599")]
    [InlineData("([SchemaVersion]=(3) OR [SchemaVersion]=(2) OR [SchemaVersion]=(1)) AND [RequestBytes]>=(-1)", "SchemaVersion IN (1,2,3) AND RequestBytes >= -1")]
    public void CaptureBoundsParserMatchesCatalogNegativeLiteralsAndBetweenExpansion(string catalog, string approved) =>
        Assert.Equal(SchemaVerifier.NormalizeExpression(approved), SchemaVerifier.NormalizeExpression(catalog));

    [Theory]
    [InlineData("HttpStatus BETWEEN 100 AND 599", "HttpStatus >= 100 AND HttpStatus <= 600")]
    [InlineData("HttpStatus BETWEEN 100 AND 599", "HttpStatus > 100 AND HttpStatus <= 599")]
    [InlineData("RequestBytes >= -1", "RequestBytes >= 1")]
    [InlineData("RequestBytes >= -1 AND ResponseBytes >= -1", "RequestBytes >= -1 OR ResponseBytes >= -1")]
    public void CaptureBoundsParserRejectsChangedBoundsAndLogicalGrouping(string approved, string changed) =>
        Assert.NotEqual(SchemaVerifier.NormalizeExpression(approved), SchemaVerifier.NormalizeExpression(changed));

    [Theory]
    [InlineData("RequestBytes >= -OtherColumn")]
    [InlineData("RequestBytes >= --1")]
    [InlineData("RequestBytes >= -(-1)")]
    [InlineData("HttpStatus BETWEEN 100 OR 599")]
    [InlineData("HttpStatus BETWEEN 100 AND")]
    public void CaptureBoundsParserRemainsFailClosedForUnapprovedArithmetic(string expression) =>
        Assert.Throws<FormatException>(() => SchemaVerifier.NormalizeExpression(expression));

    [Fact]
    public void FullCaptureMigrationIsAdditiveAndVerifiesSevenDayRetentionAndIndexes()
    {
        var scripts = MigrationRunner.Scripts().Take(14).ToArray(); var script = scripts.Last();
        Assert.Equal("0014_SleepAiExchangeCapture.sql", script.Name);
        Assert.Equal(14, SchemaVerifier.Version(scripts.Select(x => x.Name)));
        Assert.Contains("ALTER TABLE dbo.SleepAiJobs ADD ExchangeHistoryEpoch uniqueidentifier NULL", script.Contents);
        Assert.Contains("CREATE TABLE dbo.SleepAiExchanges", script.Contents);
        Assert.Contains("ExpiresAt = DATEADD(day,7,StartedAt)", script.Contents);
        Assert.Contains("GRANT SELECT, INSERT, UPDATE, DELETE", script.Contents);
        Assert.DoesNotContain("UPDATE dbo", script.Contents); Assert.DoesNotContain("DELETE FROM", script.Contents);
    }

    [SqlFact]
    public async Task ExchangeUpgradePreservesOldJobsAndVerifiesNoPendingScripts()
    {
        await using var db = await TestDatabase.Create();
        db.Runner(scripts: MigrationRunner.Scripts().Take(13).ToArray()).Apply();
        const string insert = "INSERT dbo.SleepAiJobs(UserId,Id,ConsentGeneration,InputRevision,RequestHash,State,RequestNow,CreatedAt,UpdatedAt,ExpiresAt,Runs) VALUES(NEWID(),NEWID(),NEWID(),REPLICATE('a',64),REPLICATE('b',64),'queued',SYSUTCDATETIME(),SYSUTCDATETIME(),SYSUTCDATETIME(),DATEADD(day,1,SYSUTCDATETIME()),0)";
        await db.Execute(insert);
        var upgrade = db.Runner(scripts: MigrationRunner.Scripts().Take(14).ToArray());
        Assert.Single(upgrade.Pending()); upgrade.Apply();
        await db.Execute(insert);
        Assert.Equal(2, await db.Count("SELECT COUNT(*) FROM dbo.SleepAiJobs WHERE ExchangeHistoryEpoch IS NULL"));
        Assert.Equal(0, await db.Count("SELECT COUNT(*) FROM dbo.SleepAiExchanges"));
        Assert.Equal(4, await db.Count("SELECT COUNT(*) FROM sys.database_permissions WHERE grantee_principal_id=DATABASE_PRINCIPAL_ID('family_pilot_runtime') AND major_id=OBJECT_ID('dbo.SleepAiExchanges') AND state='G' AND permission_name IN ('SELECT','INSERT','UPDATE','DELETE')"));
        Assert.Empty(upgrade.Pending()); upgrade.Apply(); Assert.Empty(upgrade.Pending());
        Assert.Equal(14, await db.Count("SELECT COUNT(*) FROM dbo.DatabaseMigrations"));
    }

    [SqlTheory]
    [InlineData("ALTER TABLE dbo.SleepAiJobs DROP COLUMN ExchangeHistoryEpoch")]
    [InlineData("DROP INDEX IX_SleepAiExchanges_ExpiresAt ON dbo.SleepAiExchanges")]
    [InlineData("ALTER TABLE dbo.SleepAiExchanges DROP CONSTRAINT CK_SleepAiExchanges_Retention")]
    [InlineData("ALTER TABLE dbo.SleepAiExchanges NOCHECK CONSTRAINT CK_SleepAiExchanges_Bounds")]
    public async Task ExchangeCatalogRejectsMissingExpiryEpochAndDisabledChecks(string mutation)
    {
        await using var db = await TestDatabase.Create(); db.Runner().Apply(); await db.Execute(mutation);
        Assert.Contains("Schema verification failed", Assert.ThrowsAny<Exception>(() => db.Runner().Pending()).ToString());
    }
}
