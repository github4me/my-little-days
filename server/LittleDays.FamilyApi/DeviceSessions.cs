using System.Buffers.Text;
using System.Data;
using System.Globalization;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace LittleDays.FamilyApi;

// Device sessions: owner-approved on 2 December 2026.
//
// Microsoft limits the refresh token of an email one-time-passcode sign-in to 24
// hours and does not allow that to be configured, so a phone that relied on it had
// to verify its email again every day. After ONE verified Microsoft sign-in this
// service now issues its own long-lived device credential. The phone exchanges it
// for short-lived access tokens; Microsoft's token is no longer needed afterwards.
//
// What does not change: a device session identifies a directory account only. Every
// protected request still performs directory admission and the SQL account, grant
// and history checks, so a disabled or deleted account, a removed member and a
// closed family are refused exactly as before. Released apps keep sending Microsoft
// tokens and never see this.
//
// What is stored: SHA-256 hashes only, never a usable credential or token.
// What still needs a fresh email verification: the irreversible operations marked
// VerifiedSignIn.Required (see PublicIdentityAdmission.AdmitRequestAsync).
public sealed class DeviceSessionSettings
{
    // Off until explicitly enabled per deployment (DeviceSessions__Enabled=true).
    // Turning it off again refuses every device token at once: phones then ask for
    // one email sign-in and continue on Microsoft tokens as before this feature.
    public bool Enabled { get; set; }
    // A device that has not exchanged its credential for this long must sign in again.
    public int InactivityDays { get; set; } = 365;
    public int AccessMinutes { get; set; } = 15;
    // How long after an email verification the irreversible operations stay allowed.
    public int VerificationMinutes { get; set; } = 10;
    public int MaxPerAccount { get; set; } = 10;

    public static DeviceSessionSettings Load(IConfiguration configuration)
    {
        var settings = configuration.GetSection("DeviceSessions").Get<DeviceSessionSettings>() ?? new();
        if (settings.InactivityDays is < 30 or > 730 || settings.AccessMinutes is < 5 or > 60 ||
            settings.VerificationMinutes is < 1 or > 60 || settings.MaxPerAccount is < 1 or > 50)
            throw new InvalidOperationException("DeviceSessions limits must be explicitly valid.");
        return settings;
    }
}

public sealed class DeviceSessionRow
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public byte[] ReuseKey { get; set; } = [];
    public int Generation { get; set; }
    public byte[] CredentialHash { get; set; } = [];
    public byte[]? NextCredentialHash { get; set; }
    public byte[] AccessHash { get; set; } = [];
    public DateTimeOffset AccessExpiresAt { get; set; }
    public byte[]? PreviousAccessHash { get; set; }
    public DateTimeOffset? PreviousAccessExpiresAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset VerifiedAt { get; set; }
    public DateTimeOffset LastUsedAt { get; set; }
    public DateTimeOffset? RevokedAt { get; set; }
    public string? RevokedReason { get; set; }
}

public sealed partial class PilotDatabase
{
    public DbSet<DeviceSessionRow> DeviceSessions => Set<DeviceSessionRow>();

    private static void ConfigureDeviceSessions(ModelBuilder model) => model.Entity<DeviceSessionRow>(session =>
    {
        session.ToTable("DeviceSessions");
        session.HasKey(x => x.Id);
        foreach (var name in new[] { nameof(DeviceSessionRow.ReuseKey), nameof(DeviceSessionRow.CredentialHash),
            nameof(DeviceSessionRow.NextCredentialHash), nameof(DeviceSessionRow.AccessHash), nameof(DeviceSessionRow.PreviousAccessHash) })
            session.Property(name).HasColumnType("binary(32)");
        session.Property(x => x.RevokedReason).HasMaxLength(16).IsUnicode(false);
        session.HasIndex(x => new { x.UserId, x.LastUsedAt });
    });
}

// VerifiedFor: seconds for which the irreversible operations remain allowed; 0 when
// the account's email must be verified again first.
public sealed record DeviceSessionGrant(int SchemaVersion, string Credential, string AccessToken, int AccessExpiresIn, int VerifiedFor);
public sealed record VerifiedDeviceSession(int VerifiedFor);
public sealed record VerifyDeviceSessionRequest(string AccessToken);
public sealed record RevokeDeviceSessionsRequest(bool KeepCurrent);
public sealed record RevokedDeviceSessions(int Revoked);

// Marks an irreversible operation. A device session may perform it only shortly
// after the account's email was verified again; a Microsoft token is accepted as
// before, because Microsoft issues one only after such a verification.
public sealed record VerifiedSignInMetadata;
public static class VerifiedSignIn
{
    public static readonly VerifiedSignInMetadata Required = new();
}

// access:     lda1.<session id>.<secret>
// credential: ldc1.<session id>.<generation>.<secret>.<tag>
// Secrets are 32 random bytes; the tag is HMAC-SHA256 over everything before it,
// keyed per session. Both are canonical base64url without padding.
public static class DeviceSessionTokens
{
    public const string AccessPrefix = "lda1.";
    public const string CredentialPrefix = "ldc1.";
    private const int Encoded = 43;

    public sealed record Access(Guid SessionId, byte[] Hash);
    public sealed record Credential(Guid SessionId, int Generation, byte[] Hash, byte[] Tag, string Signed);

    public static bool IsDeviceToken(string? authorization) => authorization is not null &&
        (authorization.StartsWith("Bearer " + AccessPrefix, StringComparison.Ordinal) ||
         authorization.StartsWith("Bearer " + CredentialPrefix, StringComparison.Ordinal));

    public static string NewAccess(Guid sessionId, out byte[] hash) =>
        $"{AccessPrefix}{sessionId:N}.{NewSecret(out hash)}";

    public static string NewCredential(Guid sessionId, int generation, byte[] reuseKey, out byte[] hash)
    {
        var signed = $"{CredentialPrefix}{sessionId:N}.{generation.ToString(CultureInfo.InvariantCulture)}.{NewSecret(out hash)}";
        return $"{signed}.{Base64Url.EncodeToString(Tag(signed, reuseKey))}";
    }

    public static Access? ParseAccess(string? token)
    {
        if (token is null || token.Length != AccessPrefix.Length + 32 + 1 + Encoded ||
            !token.StartsWith(AccessPrefix, StringComparison.Ordinal)) return null;
        var parts = token.Split('.');
        if (parts.Length != 3 || !Id(parts[1], out var id) || Bytes(parts[2]) is not { } secret) return null;
        return new(id, SHA256.HashData(secret));
    }

    public static Credential? ParseCredential(string? token)
    {
        if (token is null || token.Length is < 127 or > 136 ||
            !token.StartsWith(CredentialPrefix, StringComparison.Ordinal)) return null;
        var parts = token.Split('.');
        if (parts.Length != 5 || !Id(parts[1], out var id) || parts[2].Length is < 1 or > 10 ||
            parts[2][0] == '0' || !parts[2].All(char.IsAsciiDigit) ||
            !int.TryParse(parts[2], NumberStyles.None, CultureInfo.InvariantCulture, out var generation) ||
            Bytes(parts[3]) is not { } secret || Bytes(parts[4]) is not { } tag) return null;
        return new(id, generation, SHA256.HashData(secret), tag, token[..token.LastIndexOf('.')]);
    }

    public static bool TagMatches(Credential credential, byte[] reuseKey) =>
        CryptographicOperations.FixedTimeEquals(Tag(credential.Signed, reuseKey), credential.Tag);

    public static bool Same(byte[]? stored, byte[] presented) =>
        stored is { Length: 32 } && CryptographicOperations.FixedTimeEquals(stored, presented);

    private static byte[] Tag(string signed, byte[] reuseKey) => HMACSHA256.HashData(reuseKey, Encoding.ASCII.GetBytes(signed));

    private static string NewSecret(out byte[] hash)
    {
        var secret = RandomNumberGenerator.GetBytes(32);
        hash = SHA256.HashData(secret);
        return Base64Url.EncodeToString(secret);
    }

    private static bool Id(string text, out Guid id) =>
        Guid.TryParseExact(text, "N", out id) && id != Guid.Empty && text == id.ToString("N");

    // Exactly 32 bytes in the one canonical spelling, so a token has a single text form.
    private static byte[]? Bytes(string text)
    {
        // The decoder throws on a character outside the alphabet; a malformed token
        // must be an ordinary refusal, never an error.
        if (text.Length != Encoded || !text.All(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_')) return null;
        var bytes = new byte[32];
        try
        {
            return Base64Url.TryDecodeFromChars(text, bytes, out var written) && written == 32 &&
                Base64Url.EncodeToString(bytes) == text ? bytes : null;
        }
        catch (FormatException) { return null; }
    }
}

public sealed class DeviceSessionService(PilotDatabase db, PilotConfiguration config, TimeProvider clock)
{
    private DeviceSessionSettings Settings => config.DeviceSessions;
    private DateTimeOffset Now => clock.GetUtcNow();
    private static ApiException Invalid() => new(401, "device_session_invalid");

    private bool Usable(DeviceSessionRow row, DateTimeOffset now) =>
        row.RevokedAt is null && row.LastUsedAt.AddDays(Settings.InactivityDays) > now;

    private static bool AccessMatches(DeviceSessionRow row, DeviceSessionTokens.Access access, DateTimeOffset now) =>
        (row.AccessExpiresAt > now && DeviceSessionTokens.Same(row.AccessHash, access.Hash)) ||
        (row.PreviousAccessExpiresAt > now && DeviceSessionTokens.Same(row.PreviousAccessHash, access.Hash));

    // Authentication only. One primary-key read; nothing is written, so a request
    // with a device token never extends the session. Only an exchange does.
    public async Task<DeviceSessionRow?> FindByAccess(string token, CancellationToken ct)
    {
        if (!Settings.Enabled || DeviceSessionTokens.ParseAccess(token) is not { } access) return null;
        var row = await db.DeviceSessions.AsNoTracking().SingleOrDefaultAsync(x => x.Id == access.SessionId, ct);
        var now = Now;
        return row is not null && Usable(row, now) && AccessMatches(row, access, now) ? row : null;
    }

    // Proves only that this service issued the credential for that session. Whether
    // it is still the current one is decided inside the exchange transaction.
    public async Task<DeviceSessionRow?> FindByCredential(string token, CancellationToken ct)
    {
        if (!Settings.Enabled || DeviceSessionTokens.ParseCredential(token) is not { } credential) return null;
        var row = await db.DeviceSessions.AsNoTracking().SingleOrDefaultAsync(x => x.Id == credential.SessionId, ct);
        return row is not null && DeviceSessionTokens.TagMatches(credential, row.ReuseKey) ? row : null;
    }

    public async Task<DeviceSessionGrant> Create(PilotIdentity user, CancellationToken ct)
    {
        RequireEnabled();
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, ct);
        // One creation per account at a time, so the per-account limit cannot be raced.
        await db.Database.ExecuteSqlInterpolatedAsync($"""
            DECLARE @result int;
            EXEC @result = sys.sp_getapplock @Resource = {$"LittleDays:DeviceSessions:{user.ObjectId:D}"},
                @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 10000;
            IF @result < 0 THROW 51000, 'Device session lock unavailable.', 1;
            """, ct);
        if (await db.AccountDeletions.AnyAsync(x => x.UserId == user.ObjectId, ct)) throw new ApiException(410, "account_deleted");
        var now = Now;
        var idle = now.AddDays(-Settings.InactivityDays);
        var forgotten = now.AddDays(-30);
        // Sessions that ended more than 30 days ago are of no further use.
        await db.DeviceSessions.Where(x => x.UserId == user.ObjectId &&
            (x.RevokedAt < forgotten || x.LastUsedAt < idle.AddDays(-30))).ExecuteDeleteAsync(ct);
        var active = await db.DeviceSessions.Where(x => x.UserId == user.ObjectId && x.RevokedAt == null && x.LastUsedAt > idle)
            .OrderBy(x => x.LastUsedAt).ThenBy(x => x.Id).ToListAsync(ct);
        // The least recently used devices make room; they must sign in again.
        for (var i = 0; active.Count - i >= Settings.MaxPerAccount; i++)
        {
            active[i].RevokedAt = now;
            active[i].RevokedReason = "limit";
        }
        var row = new DeviceSessionRow
        {
            Id = Guid.NewGuid(), UserId = user.ObjectId, ReuseKey = RandomNumberGenerator.GetBytes(32), Generation = 1,
            CreatedAt = now, VerifiedAt = now, LastUsedAt = now
        };
        var credential = DeviceSessionTokens.NewCredential(row.Id, 1, row.ReuseKey, out var credentialHash);
        row.CredentialHash = credentialHash;
        var access = DeviceSessionTokens.NewAccess(row.Id, out var accessHash);
        row.AccessHash = accessHash;
        row.AccessExpiresAt = now.AddMinutes(Settings.AccessMinutes);
        db.DeviceSessions.Add(row);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return new(1, credential, access, Settings.AccessMinutes * 60, VerifiedFor(row, now));
    }

    // The presented credential is replaced on every exchange. The replacement
    // becomes current only when the device presents it, so a lost response can be
    // repeated with the credential the device still holds. Any other credential this
    // service issued for the session has been replaced: presenting it means two
    // parties hold copies, and the whole session ends for both.
    public async Task<DeviceSessionGrant> Exchange(string token, CancellationToken ct)
    {
        if (!Settings.Enabled || DeviceSessionTokens.ParseCredential(token) is not { } credential) throw Invalid();
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, ct);
        var row = await Lock(credential.SessionId, ct);
        var now = Now;
        if (row is null || !DeviceSessionTokens.TagMatches(credential, row.ReuseKey) || !Usable(row, now)) throw Invalid();
        if (credential.Generation == row.Generation + 1 && DeviceSessionTokens.Same(row.NextCredentialHash, credential.Hash))
        {
            row.Generation = credential.Generation;
            row.CredentialHash = credential.Hash;
        }
        else if (credential.Generation != row.Generation || !DeviceSessionTokens.Same(row.CredentialHash, credential.Hash))
        {
            row.RevokedAt = now;
            row.RevokedReason = "reuse";
            await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            throw Invalid();
        }
        var next = DeviceSessionTokens.NewCredential(row.Id, checked(row.Generation + 1), row.ReuseKey, out var nextHash);
        row.NextCredentialHash = nextHash;
        // Requests already in flight with the token being replaced must still succeed.
        // An earlier token that is still valid is kept in preference to one whose
        // response may never have arrived.
        if (row.PreviousAccessExpiresAt is null || row.PreviousAccessExpiresAt <= now)
        {
            var keep = row.AccessExpiresAt > now;
            row.PreviousAccessHash = keep ? row.AccessHash : null;
            row.PreviousAccessExpiresAt = keep ? row.AccessExpiresAt : null;
        }
        var access = DeviceSessionTokens.NewAccess(row.Id, out var accessHash);
        row.AccessHash = accessHash;
        row.AccessExpiresAt = now.AddMinutes(Settings.AccessMinutes);
        row.LastUsedAt = now;
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return new(1, next, access, Settings.AccessMinutes * 60, VerifiedFor(row, now));
    }

    // Called with a Microsoft token obtained by a fresh email verification. Only the
    // same directory account can mark its own device session as recently verified.
    public async Task<VerifiedDeviceSession> Verify(PilotIdentity user, VerifyDeviceSessionRequest request, CancellationToken ct)
    {
        RequireEnabled();
        if (DeviceSessionTokens.ParseAccess(request.AccessToken) is not { } access) throw new ApiException(422, "invalid_input");
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, ct);
        var row = await Lock(access.SessionId, ct);
        var now = Now;
        if (row is null || !Usable(row, now) || !AccessMatches(row, access, now)) throw new ApiException(409, "device_session_invalid");
        if (row.UserId != user.ObjectId) throw new ApiException(403, "account_mismatch");
        row.VerifiedAt = now;
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return new(VerifiedFor(row, now));
    }

    // Sign-out. Any credential this service issued for the session may end it, so a
    // device that missed its latest replacement can still sign out. Idempotent.
    public async Task<OkResult> Revoke(string token, CancellationToken ct)
    {
        if (DeviceSessionTokens.ParseCredential(token) is not { } credential) throw Invalid();
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, ct);
        var row = await Lock(credential.SessionId, ct);
        if (row is null || !DeviceSessionTokens.TagMatches(credential, row.ReuseKey)) throw Invalid();
        if (row.RevokedAt is null)
        {
            row.RevokedAt = Now;
            row.RevokedReason = "signed_out";
            await db.SaveChangesAsync(ct);
        }
        await transaction.CommitAsync(ct);
        return new();
    }

    public async Task<RevokedDeviceSessions> RevokeAll(PilotIdentity user, Guid? keep, CancellationToken ct)
    {
        var now = Now;
        return new(await db.DeviceSessions.Where(x => x.UserId == user.ObjectId && x.RevokedAt == null && x.Id != keep)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.RevokedAt, now).SetProperty(x => x.RevokedReason, "all_devices"), ct));
    }

    private int VerifiedFor(DeviceSessionRow row, DateTimeOffset now) =>
        (int)Math.Clamp((row.VerifiedAt.AddMinutes(Settings.VerificationMinutes) - now).TotalSeconds, 0, Settings.VerificationMinutes * 60);

    private void RequireEnabled()
    {
        if (!Settings.Enabled) throw new ApiException(404, "device_sessions_unavailable");
    }

    private Task<DeviceSessionRow?> Lock(Guid id, CancellationToken ct) => db.DeviceSessions
        .FromSqlInterpolated($"SELECT * FROM dbo.DeviceSessions WITH (UPDLOCK, ROWLOCK) WHERE Id = {id}")
        .SingleOrDefaultAsync(ct);
}

public static class DeviceSessionPrincipal
{
    public const string SessionClaim = "lds";
    public const string KindClaim = "ldk";
    public const string VerifiedClaim = "ldv";

    public static bool IsDevice(ClaimsPrincipal principal) => principal.HasClaim(claim => claim.Type == SessionClaim);
    public static bool IsCredential(ClaimsPrincipal principal) => principal.HasClaim(KindClaim, "credential");
    public static Guid? SessionId(ClaimsPrincipal principal) =>
        Guid.TryParse(principal.FindFirstValue(SessionClaim), out var id) ? id : null;

    public static bool VerifiedWithin(ClaimsPrincipal principal, TimeSpan window, DateTimeOffset now) =>
        long.TryParse(principal.FindFirstValue(VerifiedClaim), NumberStyles.None, CultureInfo.InvariantCulture, out var seconds) &&
        now - DateTimeOffset.FromUnixTimeSeconds(seconds) <= window;
}

// Selected only for a bearer value that starts with a device-token prefix; every
// other request reaches the Microsoft token validation unchanged.
public sealed class DeviceSessionAuthenticationHandler(IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger, UrlEncoder encoder) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public const string SchemeName = "DeviceSession";
    public const string ExchangePath = "/v1/device-sessions/token";
    public const string RevokePath = "/v1/device-sessions/revoke";

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var header = Request.Headers.Authorization.ToString();
        if (!DeviceSessionTokens.IsDeviceToken(header)) return AuthenticateResult.NoResult();
        var token = header["Bearer ".Length..];
        var config = Context.RequestServices.GetRequiredService<PilotConfiguration>();
        var sessions = Context.RequestServices.GetRequiredService<DeviceSessionService>();
        var credential = token.StartsWith(DeviceSessionTokens.CredentialPrefix, StringComparison.Ordinal);
        // The long-lived credential is recognised on its two own routes and nowhere
        // else: it can be exchanged or ended, never used to call the family API.
        if (credential && !(HttpMethods.IsPost(Request.Method) && (Request.Path == ExchangePath || Request.Path == RevokePath)))
            return AuthenticateResult.Fail("Device credential is not accepted here.");
        // A database failure propagates as 503. It must never look like a refusal,
        // because a refusal makes the phone ask its owner to sign in again.
        var row = credential ? await sessions.FindByCredential(token, Context.RequestAborted)
            : await sessions.FindByAccess(token, Context.RequestAborted);
        if (row is null) return AuthenticateResult.Fail("Device session is not valid.");
        var identity = new ClaimsIdentity([
            new Claim("tid", config.Entra.TenantId.ToString("D")),
            new Claim("oid", row.UserId.ToString("D")),
            new Claim(DeviceSessionPrincipal.SessionClaim, row.Id.ToString("D")),
            new Claim(DeviceSessionPrincipal.KindClaim, credential ? "credential" : "access"),
            new Claim(DeviceSessionPrincipal.VerifiedClaim, row.VerifiedAt.ToUnixTimeSeconds().ToString(CultureInfo.InvariantCulture))
        ], SchemeName);
        return AuthenticateResult.Success(new(new ClaimsPrincipal(identity), SchemeName));
    }

    protected override async Task HandleChallengeAsync(AuthenticationProperties properties)
    {
        Response.StatusCode = 401;
        Response.Headers.WWWAuthenticate = "Bearer";
        await Response.WriteAsJsonAsync(new { code = "unauthorized" });
    }

    protected override async Task HandleForbiddenAsync(AuthenticationProperties properties)
    {
        Response.StatusCode = 403;
        await Response.WriteAsJsonAsync(new { code = "forbidden" });
    }
}

public static class DeviceSessionEndpoints
{
    // `api` is the directory-admitted /v1 group.
    public static void MapDeviceSessions(this WebApplication app, RouteGroupBuilder api)
    {
        // Only a Microsoft token can start a session or mark it verified: a device
        // session can never extend or re-verify itself.
        api.MapPost("/device-sessions", (HttpContext context, DeviceSessionService sessions, CancellationToken ct) =>
            sessions.Create(RequireMicrosoftToken(context), ct)).RequireRateLimiting("sensitive");
        api.MapPost("/device-sessions/verification", (HttpContext context, VerifyDeviceSessionRequest request,
            DeviceSessionService sessions, CancellationToken ct) =>
            sessions.Verify(RequireMicrosoftToken(context), request, ct)).RequireRateLimiting("sensitive");
        api.MapPost("/device-sessions/revoke-all", (HttpContext context, RevokeDeviceSessionsRequest request,
            DeviceSessionService sessions, CancellationToken ct) =>
            sessions.RevokeAll(PublicIdentityAdmission.Get(context),
                request.KeepCurrent ? DeviceSessionPrincipal.SessionId(context.User) : null, ct)).RequireRateLimiting("sensitive");
        // Outside the admitted group: no directory call. The credential itself was
        // authenticated by DeviceSessionAuthenticationHandler for exactly these routes.
        app.MapPost(DeviceSessionAuthenticationHandler.ExchangePath, (HttpContext context, DeviceSessionService sessions, CancellationToken ct) =>
            sessions.Exchange(Credential(context), ct)).RequireAuthorization();
        app.MapPost(DeviceSessionAuthenticationHandler.RevokePath, (HttpContext context, DeviceSessionService sessions, CancellationToken ct) =>
            sessions.Revoke(Credential(context), ct)).RequireAuthorization();
    }

    private static PilotIdentity RequireMicrosoftToken(HttpContext context)
    {
        if (DeviceSessionPrincipal.IsDevice(context.User)) throw new ApiException(403, "verification_required");
        return PublicIdentityAdmission.Get(context);
    }

    private static string Credential(HttpContext context)
    {
        if (!DeviceSessionPrincipal.IsCredential(context.User)) throw new ApiException(401, "device_session_invalid");
        return context.Request.Headers.Authorization.ToString()["Bearer ".Length..];
    }
}
