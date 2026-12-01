using System.Collections.Concurrent;
using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace LittleDays.FamilyApi;

public sealed class PublicIdentitySettings
{
    public string Mode { get; set; } = "Directory";
    public string LocalAccountIssuer { get; set; } = "";
    // Deployment contract: the mobile application's linked user flow must use email OTP only.
    // Graph login identities describe the account, not a per-session OTP claim.
    public bool EmailOtpOnly { get; set; }
    public bool UseAccountDeletionCredentials { get; set; }
    public Guid GraphClientId { get; set; }
    public string GraphClientSecret { get; set; } = "";
    // Owner-approved on 30 November 2026: a successful directory check may be reused
    // for at most this long, and ONLY by the polling reads marked with
    // AdmissionReadCache.Allowed. 0 turns reuse off. See AdmissionReadCache.
    public int ReadCacheSeconds { get; set; } = 60;

    public static PublicIdentitySettings Load(IConfiguration configuration)
    {
        var settings = configuration.GetSection("Admission").Get<PublicIdentitySettings>() ?? new();
        if (settings.Mode is not ("Directory" or "Static"))
            throw new InvalidOperationException("Admission:Mode must be Directory or Static.");
        if (settings.ReadCacheSeconds is < 0 or > AdmissionReadCache.MaxSeconds)
            throw new InvalidOperationException("Admission:ReadCacheSeconds must be between 0 and 120.");
        if (settings.Mode == "Static") return settings;
        settings.LocalAccountIssuer = settings.LocalAccountIssuer.Trim().ToLowerInvariant();
        if (!Regex.IsMatch(settings.LocalAccountIssuer, @"\A[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.onmicrosoft\.com\z") ||
            !settings.EmailOtpOnly)
            throw new InvalidOperationException("Directory admission requires the customer tenant's default issuer and an email-OTP-only user flow.");
        if (settings.UseAccountDeletionCredentials)
        {
            if (settings.GraphClientId != Guid.Empty || settings.GraphClientSecret.Length != 0)
                throw new InvalidOperationException("Choose separate admission credentials or explicit deletion-credential reuse.");
            Guid.TryParse(configuration["AccountDeletion:GraphClientId"], out var clientId);
            settings.GraphClientId = clientId;
            settings.GraphClientSecret = configuration["AccountDeletion:GraphClientSecret"] ?? "";
        }
        if (settings.GraphClientId == Guid.Empty || string.IsNullOrWhiteSpace(settings.GraphClientSecret) ||
            settings.GraphClientSecret.StartsWith("@Microsoft.KeyVault(", StringComparison.Ordinal))
            throw new InvalidOperationException("Directory admission credentials are incomplete.");
        return settings;
    }
}

public interface IPublicIdentityAdmission
{
    Task<PilotIdentity> AdmitAsync(ClaimsPrincipal principal, CancellationToken ct);
}

public static class PublicIdentityAdmission
{
    private static readonly object ContextKey = new();
    public static void Set(HttpContext context, PilotIdentity identity) => context.Items[ContextKey] = identity;
    public static PilotIdentity Get(HttpContext context) => context.Items[ContextKey] as PilotIdentity
        ?? throw new ApiException(401, "unauthorized");

    // The single admission step shared by every protected route group. Only an
    // endpoint that carries AdmissionReadCache.Allowed may reuse a recent directory
    // result; every other endpoint performs the full directory check.
    public static async Task AdmitRequestAsync(HttpContext context)
    {
        // The long-lived device credential is never an API credential.
        if (DeviceSessionPrincipal.IsCredential(context.User)) throw new ApiException(401, "unauthorized");
        // Irreversible operations: a device session must have had its email verified
        // again within the configured window. Checked before the directory is asked.
        if (context.GetEndpoint()?.Metadata.GetMetadata<VerifiedSignInMetadata>() is not null &&
            DeviceSessionPrincipal.IsDevice(context.User))
        {
            var settings = context.RequestServices.GetRequiredService<PilotConfiguration>().DeviceSessions;
            var clock = context.RequestServices.GetService<TimeProvider>() ?? TimeProvider.System;
            if (!DeviceSessionPrincipal.VerifiedWithin(context.User, TimeSpan.FromMinutes(settings.VerificationMinutes), clock.GetUtcNow()))
                throw new ApiException(403, "verification_required");
        }
        var admission = context.RequestServices.GetRequiredService<IPublicIdentityAdmission>();
        var cache = context.RequestServices.GetService<AdmissionReadCache>();
        var reuse = context.GetEndpoint()?.Metadata.GetMetadata<AdmissionReadCacheMetadata>() is not null;
        Set(context, cache is null
            ? await admission.AdmitAsync(context.User, context.RequestAborted)
            : await cache.AdmitAsync(admission, context.User, reuse, context.RequestAborted));
    }

    public static IServiceCollection AddPublicIdentityAdmission(this IServiceCollection services,
        PilotConfiguration config)
    {
        // Static admission reads configuration only; there is no directory result to reuse.
        if (config.Admission.Mode == "Static")
            return services.AddSingleton<IPublicIdentityAdmission, StaticPublicIdentityAdmission>();
        services.AddSingleton(provider => new AdmissionReadCache(config,
            provider.GetService<TimeProvider>() ?? TimeProvider.System));
        services.AddHttpClient("GraphAdmissionToken", client =>
        {
            client.Timeout = TimeSpan.FromSeconds(15);
            client.MaxResponseContentBufferSize = 64 * 1024;
        }).ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
        {
            AllowAutoRedirect = false,
            UseCookies = false,
            PooledConnectionLifetime = TimeSpan.FromMinutes(5)
        }).SetHandlerLifetime(Timeout.InfiniteTimeSpan).RemoveAllLoggers();
        // Cache the resolved application credential for either explicit admission
        // credentials or approved reuse of the existing directory/deletion app.
        // /.default retains that app's full Graph permissions: this is NOT a
        // read-only token or a cache of user/family authorization results.
        services.AddSingleton<IGraphAdmissionTokenProvider>(provider =>
        {
            var tokenHttp = provider.GetRequiredService<IHttpClientFactory>().CreateClient("GraphAdmissionToken");
            return new CachedGraphAdmissionTokens(new MsalGraphApplicationTokenSource(config, tokenHttp),
                provider.GetService<TimeProvider>() ?? TimeProvider.System);
        });
        services.AddHttpClient<IPublicIdentityAdmission, GraphPublicIdentityAdmission>(client =>
        {
            client.Timeout = TimeSpan.FromSeconds(15);
            client.MaxResponseContentBufferSize = 64 * 1024;
        }).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler
        {
            AllowAutoRedirect = false,
            UseCookies = false
        }).RemoveAllLoggers();
        return services;
    }

    public static Guid ObjectId(ClaimsPrincipal principal, Guid tenantId)
    {
        if (principal.Identity?.IsAuthenticated != true ||
            !Guid.TryParse(principal.FindFirstValue("tid"), out var tenant) || tenant != tenantId ||
            !Guid.TryParse(principal.FindFirstValue("oid"), out var objectId) || objectId == Guid.Empty)
            throw new ApiException(401, "unauthorized");
        return objectId;
    }
}

public sealed record AdmissionReadCacheMetadata;

// Short-lived, process-local reuse of a SUCCESSFUL directory admission.
//
// What it changes: for the polling reads marked with Allowed, a directory account
// that is disabled, deleted or re-bound can keep reading for up to the configured
// lifetime (default 60 seconds) after its last successful directory check.
// What it does not change: token validation, SQL account-deletion checks and SQL
// family grant/history checks still run on every request, so leaving or being
// removed from a family, family closure and in-app account deletion are still
// refused immediately. Writes, /me, invitations, creation, deletion and every
// other unmarked endpoint always perform the full directory check, and a refusal
// there ends reuse for that account at once.
// Refusals and directory outages are never cached. Nothing is written to disk.
public sealed class AdmissionReadCache(PilotConfiguration config, TimeProvider clock)
{
    public const int MaxSeconds = 120;
    private const int MaxEntries = 10_000;
    public static readonly AdmissionReadCacheMetadata Allowed = new();
    private readonly TimeSpan lifetime = TimeSpan.FromSeconds(Math.Clamp(config.Admission.ReadCacheSeconds, 0, MaxSeconds));
    private readonly ConcurrentDictionary<Guid, Entry> entries = new();

    // Identity is null for a refusal. A refusal is never served; it only stops an
    // older, slower success from being stored after the account was refused.
    private sealed record Entry(PilotIdentity? Identity, long CheckedAt);

    public async Task<PilotIdentity> AdmitAsync(IPublicIdentityAdmission admission, ClaimsPrincipal principal,
        bool mayReuse, CancellationToken ct)
    {
        if (lifetime <= TimeSpan.Zero) return await admission.AdmitAsync(principal, ct);
        var objectId = PublicIdentityAdmission.ObjectId(principal, config.Entra.TenantId);
        if (mayReuse && entries.TryGetValue(objectId, out var hit) && hit.Identity is { } known &&
            clock.GetElapsedTime(hit.CheckedAt) < lifetime)
            // PilotIdentity is mutable; never hand the shared instance to a request.
            return new() { ObjectId = known.ObjectId, Email = known.Email, DisplayName = known.DisplayName };
        // Age is counted from before the directory was asked, not from the answer.
        var started = clock.GetTimestamp();
        try
        {
            var identity = await admission.AdmitAsync(principal, ct);
            if (identity.ObjectId == objectId)
                Store(objectId, new(new() { ObjectId = identity.ObjectId, Email = identity.Email, DisplayName = identity.DisplayName }, started));
            return identity;
        }
        catch (ApiException error) when (error.Status is 401 or 403)
        {
            Store(objectId, new(null, clock.GetTimestamp()));
            throw;
        }
    }

    private void Store(Guid objectId, Entry entry)
    {
        if (entries.Count >= MaxEntries)
        {
            foreach (var pair in entries)
                if (clock.GetElapsedTime(pair.Value.CheckedAt) >= lifetime) entries.TryRemove(pair);
            if (entries.Count >= MaxEntries) entries.Clear();
        }
        // The most recent check wins, so a refusal is not replaced by a success that began before it.
        entries.AddOrUpdate(objectId, entry, (_, current) => current.CheckedAt > entry.CheckedAt ? current : entry);
    }
}

public sealed class StaticPublicIdentityAdmission(PilotConfiguration config) : IPublicIdentityAdmission
{
    public Task<PilotIdentity> AdmitAsync(ClaimsPrincipal principal, CancellationToken ct)
    {
        PublicIdentityAdmission.ObjectId(principal, config.Entra.TenantId);
        return Task.FromResult(config.Admit(principal));
    }
}

public sealed class GraphPublicIdentityAdmission(HttpClient http, PilotConfiguration config,
    IGraphAdmissionTokenProvider? tokenProvider = null, FamilySyncDiagnostics? diagnostics = null) : IPublicIdentityAdmission
{
    private readonly IGraphAdmissionTokenProvider tokens = tokenProvider ?? new UncachedGraphAdmissionTokens(http, config);
    public async Task<PilotIdentity> AdmitAsync(ClaimsPrincipal principal, CancellationToken ct)
    {
        var objectId = PublicIdentityAdmission.ObjectId(principal, config.Entra.TenantId);
        if (config.Admission.Mode != "Directory" || !config.Admission.EmailOtpOnly)
            throw new ApiException(503, "identity_unavailable");
        try
        {
            for (var attempt = 0; ; attempt++)
            {
                string token;
                using (diagnostics?.Measure(FamilySyncPhase.DirectoryToken)) token = await tokens.GetAsync(ct);
                try
                {
                    JsonDocument userResult;
                    using (diagnostics?.Measure(FamilySyncPhase.DirectoryLookup))
                        userResult = await Get($"users/{objectId:D}?$select=id,accountEnabled,creationType,displayName,identities", token, ct);
                    using var user = userResult;
                    var identity = ParseLocalAccount(user.RootElement, objectId, config.Admission.LocalAccountIssuer, out var identityIssuer);
                    // Directory results are fresh on EVERY call of this method, even
                    // when the application's credential came from MSAL's memory cache.
                    // Reuse of a result exists only in AdmissionReadCache, for marked reads.
                    var filter = $"identities/any(i:i/issuerAssignedId eq '{identity.Email.Replace("'", "''")}' and i/issuer eq '{identityIssuer}')";
                    JsonDocument matchesResult;
                    using (diagnostics?.Measure(FamilySyncPhase.DirectoryUniqueness))
                        matchesResult = await Get($"users?$select=id,accountEnabled,creationType,displayName,identities&$top=2&$filter={Uri.EscapeDataString(filter)}", token, ct);
                    using var matches = matchesResult;
                    if (matches.RootElement.TryGetProperty("@odata.nextLink", out _) ||
                        !matches.RootElement.TryGetProperty("value", out var users) || users.ValueKind != JsonValueKind.Array || users.GetArrayLength() != 1)
                        throw new ApiException(403, "identity_not_supported");
                    var verified = ParseLocalAccount(users[0], objectId, config.Admission.LocalAccountIssuer, out var verifiedIssuer);
                    if (verified.Email != identity.Email || verifiedIssuer != identityIssuer)
                        throw new ApiException(403, "identity_not_supported");
                    return identity;
                }
                catch (GraphTokenRejectedException)
                {
                    tokens.Reject(token);
                    if (attempt != 0) throw new ApiException(503, "identity_unavailable");
                    // Only one token refresh per admission flow. Restart BOTH
                    // user checks; do not reuse partially verified identity data.
                }
            }
        }
        catch (ApiException) { throw; }
        catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
        catch (Exception)
        {
            // Graph/OAuth bodies can contain private identity and tenant information.
            throw new ApiException(503, "identity_unavailable");
        }
    }

    public static PilotIdentity ParseLocalAccount(JsonElement user, Guid objectId, string issuer)
        => ParseLocalAccount(user, objectId, issuer, out _);

    private static PilotIdentity ParseLocalAccount(JsonElement user, Guid objectId, string issuer, out string identityIssuer)
    {
        if (user.ValueKind != JsonValueKind.Object ||
            !Guid.TryParse(String(user, "id"), out var id) || id != objectId || id == Guid.Empty ||
            !user.TryGetProperty("accountEnabled", out var enabled) || enabled.ValueKind != JsonValueKind.True ||
            !user.TryGetProperty("creationType", out var creationType) ||
            !user.TryGetProperty("identities", out var identities) || identities.ValueKind != JsonValueKind.Array)
            throw new ApiException(403, "identity_not_supported");
        var localEmail = creationType.ValueKind == JsonValueKind.String && creationType.GetString() == "LocalAccount";
        // External ID email-code sign-ups are represented as creationType=null and
        // federated/mail. This is NOT permission to admit arbitrary federated accounts.
        var emailOtp = creationType.ValueKind == JsonValueKind.Null;
        if (!localEmail && !emailOtp) throw new ApiException(403, "identity_not_supported");
        identityIssuer = emailOtp ? "mail" : issuer;
        string? email = null;
        var tenantUpnCount = 0;
        foreach (var identity in identities.EnumerateArray())
        {
            if (identity.ValueKind != JsonValueKind.Object) throw new ApiException(403, "identity_not_supported");
            var signInType = String(identity, "signInType");
            // UPN is only a tenant anchor, never mailbox proof or an email fallback.
            if (signInType == "userPrincipalName")
            {
                if (!string.Equals(String(identity, "issuer"), issuer, StringComparison.OrdinalIgnoreCase) || ++tenantUpnCount > 1)
                    throw new ApiException(403, "identity_not_supported");
                continue;
            }
            if (signInType != (emailOtp ? "federated" : "emailAddress") || email is not null ||
                !string.Equals(String(identity, "issuer"), identityIssuer, StringComparison.OrdinalIgnoreCase))
                throw new ApiException(403, "identity_not_supported");
            email = PilotConfiguration.NormalizeEmail(String(identity, "issuerAssignedId"));
            if (!PilotConfiguration.IsEmail(email)) throw new ApiException(403, "identity_not_supported");
        }
        if (email is null || (emailOtp && tenantUpnCount != 1)) throw new ApiException(403, "identity_not_supported");
        return new() { ObjectId = objectId, Email = email, DisplayName = DisplayName(String(user, "displayName")) };
    }

    private static string? String(JsonElement element, string property) =>
        element.TryGetProperty(property, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;

    private static string DisplayName(string? name)
    {
        var result = new StringBuilder();
        foreach (var rune in (name ?? "").EnumerateRunes())
        {
            if (Rune.GetUnicodeCategory(rune) is UnicodeCategory.Control or UnicodeCategory.Format or UnicodeCategory.Surrogate) continue;
            if (result.Length + rune.Utf16SequenceLength > 80) break;
            result.Append(rune.ToString());
        }
        var clean = result.ToString().Trim();
        return clean.Length == 0 ? "Family member" : clean;
    }

    private async Task<JsonDocument> Get(string relative, string token, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, $"https://graph.microsoft.com/v1.0/{relative}");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        using var response = await http.SendAsync(request, ct);
        if (response.StatusCode == HttpStatusCode.Unauthorized) throw new GraphTokenRejectedException();
        if (response.StatusCode == HttpStatusCode.NotFound) throw new ApiException(403, "identity_not_supported");
        if (response.StatusCode != HttpStatusCode.OK) throw new ApiException(503, "identity_unavailable");
        return JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
    }
    private sealed class GraphTokenRejectedException : Exception;
}
