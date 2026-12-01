-- Device sessions let a phone stay signed in after one verified email sign-in.
-- Additive only: the previous API never reads this table, and released apps keep
-- using Microsoft-issued tokens. No family, profile or record data is stored here.
-- Only SHA-256 hashes of the device credential and access token are kept. ReuseKey
-- authenticates credentials this service issued earlier, so a replayed one can be
-- recognised and the session revoked; it cannot create a credential or a token.
-- No foreign key: sessions belong to a directory account, not to a family.
CREATE TABLE dbo.DeviceSessions (
    Id uniqueidentifier NOT NULL,
    UserId uniqueidentifier NOT NULL,
    ReuseKey binary(32) NOT NULL,
    Generation int NOT NULL,
    CredentialHash binary(32) NOT NULL,
    NextCredentialHash binary(32) NULL,
    AccessHash binary(32) NOT NULL,
    AccessExpiresAt datetimeoffset(7) NOT NULL,
    PreviousAccessHash binary(32) NULL,
    PreviousAccessExpiresAt datetimeoffset(7) NULL,
    CreatedAt datetimeoffset(7) NOT NULL,
    VerifiedAt datetimeoffset(7) NOT NULL,
    LastUsedAt datetimeoffset(7) NOT NULL,
    RevokedAt datetimeoffset(7) NULL,
    RevokedReason varchar(16) NULL,
    CONSTRAINT PK_DeviceSessions PRIMARY KEY (Id),
    CONSTRAINT CK_DeviceSessions_Generation CHECK (Generation >= 1),
    CONSTRAINT CK_DeviceSessions_PreviousAccess CHECK (
        (PreviousAccessHash IS NULL AND PreviousAccessExpiresAt IS NULL)
        OR (PreviousAccessHash IS NOT NULL AND PreviousAccessExpiresAt IS NOT NULL)),
    CONSTRAINT CK_DeviceSessions_Revoked CHECK (
        (RevokedAt IS NULL AND RevokedReason IS NULL)
        OR (RevokedAt IS NOT NULL AND RevokedReason IS NOT NULL AND RevokedReason IN
            ('signed_out', 'all_devices', 'reuse', 'limit', 'account_deleted')))
);
CREATE INDEX IX_DeviceSessions_UserId_LastUsedAt ON dbo.DeviceSessions (UserId, LastUsedAt);
GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.DeviceSessions TO [family_pilot_runtime];
