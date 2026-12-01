using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace LittleDays.FamilyApi.Tests;

// Device sessions keep a phone signed in after one verified email sign-in. These
// tests hold the three promises that make that safe: family access is still decided
// on every request, a copied credential is detected, and irreversible operations
// still need a recent email verification.
public sealed class DeviceSessionSqlTests(SqlFixture sql) : IClassFixture<SqlFixture>
{
    private static readonly Dictionary<string, string?> Enabled = new() { ["DeviceSessions:Enabled"] = "true" };

    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.FromUnixTimeSeconds(DateTimeOffset.UtcNow.ToUnixTimeSeconds());
        public override DateTimeOffset GetUtcNow() => Now;
    }

    private sealed record Error(string Code);

    private sealed class Api(SqlFixture sql, IReadOnlyDictionary<string, string?>? settings = null, Scenario? scenario = null) : IAsyncDisposable
    {
        public Scenario S { get; } = Prepare(scenario ?? new Scenario(sql));
        public Clock Clock { get; } = new();
        private TestHost? host;
        private WebApplicationFactory<Program>? app;
        private HttpClient? client;

        private static Scenario Prepare(Scenario scenario)
        {
            scenario.Config.Pilot.SensitiveRequestsPerMinute = 60;
            scenario.Config.Pilot.RequestsPerMinute = 600;
            return scenario;
        }

        private HttpClient Client()
        {
            if (client is not null) return client;
            host = new TestHost(S.Config, sql.ConnectionString, settings ?? Enabled);
            app = host.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<TimeProvider>();
                services.AddSingleton<TimeProvider>(Clock);
            }));
            return client = app.CreateClient();
        }

        public string Microsoft(PilotIdentity user) { Client(); return host!.Token(user); }

        public async Task<HttpResponseMessage> Send(HttpMethod method, string path, string? bearer, object? body = null)
        {
            using var request = new HttpRequestMessage(method, path);
            if (bearer is not null) request.Headers.TryAddWithoutValidation("Authorization", "Bearer " + bearer);
            if (body is not null) request.Content = JsonContent.Create(body);
            return await Client().SendAsync(request);
        }

        public Task<HttpResponseMessage> Post(string path, string? bearer, object? body = null) => Send(HttpMethod.Post, path, bearer, body);
        public Task<HttpResponseMessage> Get(string path, string? bearer) => Send(HttpMethod.Get, path, bearer);

        public async Task<HttpStatusCode> Status(string path, string? bearer)
        {
            using var response = await Get(path, bearer);
            return response.StatusCode;
        }

        public async Task<DeviceSessionGrant> Start(PilotIdentity user)
        {
            using var response = await Post("/v1/device-sessions", Microsoft(user));
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            return (await response.Content.ReadFromJsonAsync<DeviceSessionGrant>())!;
        }

        public async Task<DeviceSessionGrant> Exchange(string credential)
        {
            using var response = await Post("/v1/device-sessions/token", credential);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            return (await response.Content.ReadFromJsonAsync<DeviceSessionGrant>())!;
        }

        public async Task Refused(Task<HttpResponseMessage> pending, HttpStatusCode status, string code)
        {
            using var response = await pending;
            Assert.Equal(status, response.StatusCode);
            Assert.Equal(code, (await response.Content.ReadFromJsonAsync<Error>())!.Code);
        }

        public async ValueTask DisposeAsync()
        {
            client?.Dispose();
            if (app is not null) await app.DisposeAsync();
            if (host is not null) await host.DisposeAsync();
        }
    }

    [Fact]
    public void TokensHaveOneCanonicalFormAndTheTagBindsEveryPart()
    {
        var id = Guid.Parse("a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d");
        var key = RandomNumberGenerator.GetBytes(32);
        var access = DeviceSessionTokens.NewAccess(id, out var accessHash);
        Assert.Equal(81, access.Length);
        var parsedAccess = DeviceSessionTokens.ParseAccess(access)!;
        Assert.Equal(id, parsedAccess.SessionId);
        Assert.Equal(accessHash, parsedAccess.Hash);
        Assert.Equal(accessHash, SHA256.HashData(System.Buffers.Text.Base64Url.DecodeFromChars(access.AsSpan(38))));

        var credential = DeviceSessionTokens.NewCredential(id, 7, key, out var credentialHash);
        var parsed = DeviceSessionTokens.ParseCredential(credential)!;
        Assert.Equal((id, 7), (parsed.SessionId, parsed.Generation));
        Assert.Equal(credentialHash, parsed.Hash);
        Assert.True(DeviceSessionTokens.TagMatches(parsed, key));
        Assert.False(DeviceSessionTokens.TagMatches(parsed, RandomNumberGenerator.GetBytes(32)));
        // The same secret with another generation or session is not something this service issued.
        var parts = credential.Split('.');
        var regenerated = DeviceSessionTokens.ParseCredential(string.Join('.', parts[0], parts[1], "8", parts[3], parts[4]))!;
        Assert.False(DeviceSessionTokens.TagMatches(regenerated, key));
        var moved = DeviceSessionTokens.ParseCredential(string.Join('.', parts[0], Guid.NewGuid().ToString("N"), parts[2], parts[3], parts[4]))!;
        Assert.False(DeviceSessionTokens.TagMatches(moved, key));

        foreach (var bad in new[]
        {
            null, "", access[..^1], access + "A", "ldc1." + access[5..], access.Replace("lda1.", "LDA1."),
            access[..5] + access[5..37].ToUpperInvariant() + access[37..], access[..5] + new string('0', 32) + access[37..],
            access[..^1] + "=", access[..^1] + "*", access[..^1] + "+", access[..^1] + "/", access[..^1] + " ",
            // The last character carries two unused bits; only the zero spelling is accepted.
            access[..^1] + (access[^1] == 'B' ? 'C' : 'B')
        })
            Assert.Null(DeviceSessionTokens.ParseAccess(bad));
        foreach (var bad in new[]
        {
            null, "", access, credential + "A", credential[..^1],
            string.Join('.', parts[0], parts[1], "07", parts[3], parts[4]),
            string.Join('.', parts[0], parts[1], "0", parts[3], parts[4]),
            string.Join('.', parts[0], parts[1], "-1", parts[3], parts[4]),
            string.Join('.', parts[0], parts[1], "99999999999", parts[3], parts[4]),
            string.Join('.', parts[0], parts[1], parts[2], parts[3]),
            string.Join('.', parts[0], parts[1], parts[2], parts[3], parts[4], "x")
        })
            Assert.Null(DeviceSessionTokens.ParseCredential(bad));
        Assert.True(DeviceSessionTokens.IsDeviceToken("Bearer " + access));
        Assert.True(DeviceSessionTokens.IsDeviceToken("Bearer " + credential));
        Assert.False(DeviceSessionTokens.IsDeviceToken("Bearer eyJhbGciOiJSUzI1NiJ9.e30.signature"));
        Assert.False(DeviceSessionTokens.IsDeviceToken("bearer " + access));
        Assert.False(DeviceSessionTokens.IsDeviceToken(access));
    }

    [Fact]
    public void SettingsAreOffByDefaultAndRejectUnsafeLimits()
    {
        static DeviceSessionSettings Load(params (string Key, string Value)[] values) => DeviceSessionSettings.Load(
            new ConfigurationBuilder().AddInMemoryCollection(values.ToDictionary(x => "DeviceSessions:" + x.Key, x => (string?)x.Value)).Build());
        var defaults = Load();
        Assert.False(defaults.Enabled);
        Assert.Equal((365, 15, 10, 10), (defaults.InactivityDays, defaults.AccessMinutes, defaults.VerificationMinutes, defaults.MaxPerAccount));
        Assert.True(Load(("Enabled", "true")).Enabled);
        foreach (var (key, value) in new[] { ("InactivityDays", "29"), ("InactivityDays", "731"), ("AccessMinutes", "4"), ("AccessMinutes", "61"),
            ("VerificationMinutes", "0"), ("VerificationMinutes", "61"), ("MaxPerAccount", "0"), ("MaxPerAccount", "51") })
            Assert.Throws<InvalidOperationException>(() => Load((key, value)));
    }

    [Fact]
    public async Task ExactlyTheIrreversibleOperationsNeedARecentEmailVerification()
    {
        var scenario = new Scenario(new SqlFixture());
        await using var host = new TestHost(scenario.Config);
        var marked = host.Services.GetRequiredService<EndpointDataSource>().Endpoints.OfType<RouteEndpoint>()
            .Where(endpoint => endpoint.Metadata.GetMetadata<VerifiedSignInMetadata>() is not null)
            .Select(endpoint => endpoint.RoutePattern.RawText).Order(StringComparer.Ordinal).ToArray();
        Assert.Equal(new[]
        {
            "/v1/account/delete",
            "/v1/families/{familyId:guid}/close",
            "/v1/families/{familyId:guid}/ownership-transfer",
            "/v1/families/{familyId:guid}/ownership-transfer/{transferId:guid}/accept",
            "/v3/families/{familyId:guid}/children/{childId:guid}/delete"
        }, marked);
    }

    [SqlFact]
    public async Task ASessionStartsFromAMicrosoftSignInAndThenCarriesEveryRequest()
    {
        await using var api = new Api(sql);
        var family = await api.S.Create();
        var grant = await api.Start(api.S.Owner);
        Assert.Equal((1, 900, 600), (grant.SchemaVersion, grant.AccessExpiresIn, grant.VerifiedFor));

        Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/session", grant.AccessToken));
        Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", grant.AccessToken));
        Assert.Equal(HttpStatusCode.OK, await api.Status($"/v1/families/{family.Id}/snapshot", grant.AccessToken));
        using (var session = await api.Get("/v1/session", grant.AccessToken))
            Assert.Equal(api.S.Owner.ObjectId, JsonDocument.Parse(await session.Content.ReadAsStringAsync()).RootElement.GetProperty("userId").GetGuid());
        // A released app's Microsoft token is accepted exactly as before.
        Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", api.Microsoft(api.S.Owner)));

        // The long-lived credential is not an API credential, on any route.
        foreach (var path in new[] { "/v1/session", "/v1/me", $"/v1/families/{family.Id}/snapshot", "/v2/capabilities" })
            Assert.Equal(HttpStatusCode.Unauthorized, await api.Status(path, grant.Credential));
        await api.Refused(api.Post("/v1/device-sessions/revoke-all", grant.Credential, new { keepCurrent = true }), HttpStatusCode.Unauthorized, "unauthorized");
        // Nor can an access token be exchanged, or a session extend or verify itself.
        await api.Refused(api.Post("/v1/device-sessions/token", grant.AccessToken), HttpStatusCode.Unauthorized, "device_session_invalid");
        await api.Refused(api.Post("/v1/device-sessions/token", api.Microsoft(api.S.Owner)), HttpStatusCode.Unauthorized, "device_session_invalid");
        await api.Refused(api.Post("/v1/device-sessions", grant.AccessToken), HttpStatusCode.Forbidden, "verification_required");
        await api.Refused(api.Post("/v1/device-sessions/verification", grant.AccessToken, new { accessToken = grant.AccessToken }),
            HttpStatusCode.Forbidden, "verification_required");
        await api.Refused(api.Post("/v1/device-sessions", null), HttpStatusCode.Unauthorized, "unauthorized");

        // Only hashes are stored.
        await using var db = sql.Open();
        var row = await db.DeviceSessions.SingleAsync(x => x.UserId == api.S.Owner.ObjectId);
        Assert.Equal(DeviceSessionTokens.ParseAccess(grant.AccessToken)!.Hash, row.AccessHash);
        Assert.Equal(DeviceSessionTokens.ParseCredential(grant.Credential)!.Hash, row.CredentialHash);
        Assert.Equal((1, (byte[]?)null, (DateTimeOffset?)null), (row.Generation, row.NextCredentialHash, row.RevokedAt));
        Assert.Equal((32, 32, 32), (row.ReuseKey.Length, row.CredentialHash.Length, row.AccessHash.Length));
    }

    [SqlFact]
    public async Task FamilyAccessIsStillDecidedOnEveryRequest()
    {
        await using var api = new Api(sql);
        var family = await api.S.Create();
        await api.S.Accept(await api.S.Invite(family.Id));
        var grant = await api.Start(api.S.Caregiver);
        var snapshot = $"/v1/families/{family.Id}/snapshot";
        Assert.Equal(HttpStatusCode.OK, await api.Status(snapshot, grant.AccessToken));
        await api.S.Remove(family, api.S.Caregiver.ObjectId);
        Assert.Equal(HttpStatusCode.Forbidden, await api.Status(snapshot, grant.AccessToken));
        // The session itself is still an account session; it simply grants no family.
        Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", grant.AccessToken));
        // An account the directory step no longer admits is refused with a valid session.
        var stranger = new PilotIdentity { ObjectId = Guid.NewGuid(), Email = "stranger@example.test", DisplayName = "Stranger" };
        await using (var db = sql.Open())
        {
            var row = await db.DeviceSessions.SingleAsync(x => x.UserId == api.S.Caregiver.ObjectId);
            row.UserId = stranger.ObjectId;
            await db.SaveChangesAsync();
        }
        await api.Refused(api.Get("/v1/me", grant.AccessToken), HttpStatusCode.Forbidden, "pilot_not_admitted");
    }

    [SqlFact]
    public async Task ExchangeReplacesTheCredentialAndSurvivesALostResponse()
    {
        await using var api = new Api(sql);
        var first = await api.Start(api.S.Owner);
        api.Clock.Now += TimeSpan.FromMinutes(14);
        var lost = await api.Exchange(first.Credential);
        // The response never arrived: the device repeats with what it still holds.
        var second = await api.Exchange(first.Credential);
        Assert.NotEqual(lost.Credential, second.Credential);
        Assert.Equal(2, DeviceSessionTokens.ParseCredential(second.Credential)!.Generation);
        // The token in use before the exchange keeps working until its own expiry.
        Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", first.AccessToken));
        Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", second.AccessToken));
        api.Clock.Now += TimeSpan.FromMinutes(2);
        Assert.Equal(HttpStatusCode.Unauthorized, await api.Status("/v1/me", first.AccessToken));
        Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", second.AccessToken));

        api.Clock.Now += TimeSpan.FromMinutes(20);
        Assert.Equal(HttpStatusCode.Unauthorized, await api.Status("/v1/me", second.AccessToken));
        var third = await api.Exchange(second.Credential);
        Assert.Equal(3, DeviceSessionTokens.ParseCredential(third.Credential)!.Generation);
        Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", third.AccessToken));
        // Repeating the confirmed credential is still the lost-response case.
        var fourth = await api.Exchange(second.Credential);
        Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", fourth.AccessToken));
        await using var db = sql.Open();
        var row = await db.DeviceSessions.SingleAsync(x => x.UserId == api.S.Owner.ObjectId);
        Assert.Equal((2, (DateTimeOffset?)null, api.Clock.Now), (row.Generation, row.RevokedAt, row.LastUsedAt));
    }

    [SqlFact]
    public async Task AReplacedCredentialEndsTheSessionForEveryHolder()
    {
        // The copy is used after the device has moved on.
        await using (var api = new Api(sql))
        {
            var first = await api.Start(api.S.Owner);
            var second = await api.Exchange(first.Credential);
            var third = await api.Exchange(second.Credential);
            await api.Refused(api.Post("/v1/device-sessions/token", first.Credential), HttpStatusCode.Unauthorized, "device_session_invalid");
            Assert.Equal(HttpStatusCode.Unauthorized, await api.Status("/v1/me", third.AccessToken));
            await api.Refused(api.Post("/v1/device-sessions/token", third.Credential), HttpStatusCode.Unauthorized, "device_session_invalid");
            await using var db = sql.Open();
            Assert.Equal("reuse", (await db.DeviceSessions.SingleAsync(x => x.UserId == api.S.Owner.ObjectId)).RevokedReason);
        }
        // The copy is used first and keeps repeating the stolen credential; the device
        // is the one left holding a replaced credential. The session still ends.
        await using (var api = new Api(sql))
        {
            var stolen = await api.Start(api.S.Owner);
            await api.Exchange(stolen.Credential);
            var device = await api.Exchange(stolen.Credential);
            var thief = await api.Exchange(stolen.Credential);
            Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", thief.AccessToken));
            await api.Refused(api.Post("/v1/device-sessions/token", device.Credential), HttpStatusCode.Unauthorized, "device_session_invalid");
            Assert.Equal(HttpStatusCode.Unauthorized, await api.Status("/v1/me", thief.AccessToken));
            await api.Refused(api.Post("/v1/device-sessions/token", stolen.Credential), HttpStatusCode.Unauthorized, "device_session_invalid");
        }
        // A forged or foreign credential changes nothing.
        await using (var api = new Api(sql))
        {
            var grant = await api.Start(api.S.Owner);
            var parts = grant.Credential.Split('.');
            var forged = string.Join('.', parts[0], parts[1], "2", parts[3], parts[4]);
            await api.Refused(api.Post("/v1/device-sessions/token", forged), HttpStatusCode.Unauthorized, "unauthorized");
            var unknown = DeviceSessionTokens.NewCredential(Guid.NewGuid(), 1, RandomNumberGenerator.GetBytes(32), out _);
            await api.Refused(api.Post("/v1/device-sessions/token", unknown), HttpStatusCode.Unauthorized, "unauthorized");
            Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", grant.AccessToken));
            await api.Exchange(grant.Credential);
        }
    }

    [SqlFact]
    public async Task AnUnusedDeviceMustSignInAgainAfterTheInactivityLimit()
    {
        await using var api = new Api(sql);
        var grant = await api.Start(api.S.Owner);
        api.Clock.Now += TimeSpan.FromDays(364);
        var renewed = await api.Exchange(grant.Credential);
        // Use renews the limit.
        api.Clock.Now += TimeSpan.FromDays(364);
        var again = await api.Exchange(renewed.Credential);
        api.Clock.Now += TimeSpan.FromDays(365);
        await api.Refused(api.Post("/v1/device-sessions/token", again.Credential), HttpStatusCode.Unauthorized, "device_session_invalid");
        // Expiry is not a copy: the row is not marked as reuse.
        await using var db = sql.Open();
        Assert.Null((await db.DeviceSessions.SingleAsync(x => x.UserId == api.S.Owner.ObjectId)).RevokedAt);
    }

    [SqlFact]
    public async Task IrreversibleOperationsNeedAnEmailVerificationWithinTenMinutes()
    {
        await using var api = new Api(sql);
        var family = await api.S.Create();
        var grant = await api.Start(api.S.Caregiver);
        var other = await api.Start(api.S.Other);
        object Delete() => new { operationId = Guid.NewGuid(), receiptSecret = new string('a', 64) };
        api.Clock.Now += TimeSpan.FromMinutes(4);
        grant = await api.Exchange(grant.Credential);
        Assert.Equal(360, grant.VerifiedFor);
        api.Clock.Now += TimeSpan.FromMinutes(7);
        grant = await api.Exchange(grant.Credential);
        Assert.Equal(0, grant.VerifiedFor);
        other = await api.Exchange(other.Credential);

        await api.Refused(api.Post("/v1/account/delete", grant.AccessToken, Delete()), HttpStatusCode.Forbidden, "verification_required");
        var ownerGrant = await api.Start(api.S.Owner);
        var context = api.S.Context(family);
        api.Clock.Now += TimeSpan.FromMinutes(11);
        ownerGrant = await api.Exchange(ownerGrant.Credential);
        grant = await api.Exchange(grant.Credential);
        other = await api.Exchange(other.Credential);
        await api.Refused(api.Post($"/v1/families/{family.Id}/close", ownerGrant.AccessToken, context), HttpStatusCode.Forbidden, "verification_required");
        await api.Refused(api.Post($"/v1/families/{family.Id}/ownership-transfer", ownerGrant.AccessToken,
            new { operationId = Guid.NewGuid(), membershipId = family.MembershipId, historyId = api.S.Config.Family.HistoryId, userId = api.S.Caregiver.ObjectId }),
            HttpStatusCode.Forbidden, "verification_required");
        // Ordinary work is not affected.
        Assert.Equal(HttpStatusCode.OK, await api.Status($"/v1/families/{family.Id}/snapshot", ownerGrant.AccessToken));

        // Another account's verification cannot unlock this session.
        await api.Refused(api.Post("/v1/device-sessions/verification", api.Microsoft(api.S.Other), new { accessToken = grant.AccessToken }),
            HttpStatusCode.Forbidden, "account_mismatch");
        await api.Refused(api.Post("/v1/account/delete", grant.AccessToken, Delete()), HttpStatusCode.Forbidden, "verification_required");
        await api.Refused(api.Post("/v1/device-sessions/verification", api.Microsoft(api.S.Caregiver), new { accessToken = "not-a-token" }),
            HttpStatusCode.UnprocessableEntity, "invalid_input");

        using (var verified = await api.Post("/v1/device-sessions/verification", api.Microsoft(api.S.Caregiver), new { accessToken = grant.AccessToken }))
        {
            Assert.Equal(HttpStatusCode.OK, verified.StatusCode);
            Assert.Equal(600, (await verified.Content.ReadFromJsonAsync<VerifiedDeviceSession>())!.VerifiedFor);
        }
        api.Clock.Now += TimeSpan.FromMinutes(9);
        using (var deleted = await api.Post("/v1/account/delete", grant.AccessToken, Delete()))
            Assert.Equal(HttpStatusCode.OK, deleted.StatusCode);
        // Deleting the account ends every device session of that account, and only that account.
        Assert.Equal(HttpStatusCode.Unauthorized, await api.Status("/v1/session", grant.AccessToken));
        await api.Refused(api.Post("/v1/device-sessions/token", grant.Credential), HttpStatusCode.Unauthorized, "device_session_invalid");
        Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", other.AccessToken));
        await api.Refused(api.Post("/v1/device-sessions", api.Microsoft(api.S.Caregiver)), HttpStatusCode.Gone, "account_deleted");
        await using var db = sql.Open();
        Assert.Equal("account_deleted", (await db.DeviceSessions.SingleAsync(x => x.UserId == api.S.Caregiver.ObjectId)).RevokedReason);
    }

    [SqlFact]
    public async Task SigningOutEndsOneDeviceAndSignOutEverywhereEndsTheRest()
    {
        await using var api = new Api(sql);
        var phone = await api.Start(api.S.Owner);
        var tablet = await api.Start(api.S.Owner);
        var spare = await api.Start(api.S.Owner);
        var partner = await api.Start(api.S.Caregiver);

        // Sign-out works with a credential the device has since replaced, and twice.
        var newer = await api.Exchange(spare.Credential);
        newer = await api.Exchange(newer.Credential);
        using (var signedOut = await api.Post("/v1/device-sessions/revoke", spare.Credential))
            Assert.Equal(HttpStatusCode.OK, signedOut.StatusCode);
        using (var repeated = await api.Post("/v1/device-sessions/revoke", newer.Credential))
            Assert.Equal(HttpStatusCode.OK, repeated.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, await api.Status("/v1/me", newer.AccessToken));
        await api.Refused(api.Post("/v1/device-sessions/revoke", phone.AccessToken), HttpStatusCode.Unauthorized, "device_session_invalid");
        Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", phone.AccessToken));

        using (var others = await api.Post("/v1/device-sessions/revoke-all", phone.AccessToken, new { keepCurrent = true }))
            Assert.Equal(1, (await others.Content.ReadFromJsonAsync<RevokedDeviceSessions>())!.Revoked);
        Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", phone.AccessToken));
        Assert.Equal(HttpStatusCode.Unauthorized, await api.Status("/v1/me", tablet.AccessToken));
        await api.Refused(api.Post("/v1/device-sessions/token", tablet.Credential), HttpStatusCode.Unauthorized, "device_session_invalid");
        using (var all = await api.Post("/v1/device-sessions/revoke-all", phone.AccessToken, new { keepCurrent = false }))
            Assert.Equal(1, (await all.Content.ReadFromJsonAsync<RevokedDeviceSessions>())!.Revoked);
        Assert.Equal(HttpStatusCode.Unauthorized, await api.Status("/v1/me", phone.AccessToken));
        // Another account is untouched.
        Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", partner.AccessToken));
        await using var db = sql.Open();
        Assert.Equal(["all_devices", "all_devices", "signed_out"], (await db.DeviceSessions.Where(x => x.UserId == api.S.Owner.ObjectId)
            .Select(x => x.RevokedReason!).ToListAsync()).Order());
    }

    [SqlFact]
    public async Task TheLeastRecentlyUsedDeviceMakesRoomAtTheAccountLimit()
    {
        await using var api = new Api(sql, new Dictionary<string, string?> { ["DeviceSessions:Enabled"] = "true", ["DeviceSessions:MaxPerAccount"] = "2" });
        var oldest = await api.Start(api.S.Owner);
        api.Clock.Now += TimeSpan.FromMinutes(1);
        var idle = await api.Start(api.S.Owner);
        api.Clock.Now += TimeSpan.FromMinutes(1);
        oldest = await api.Exchange(oldest.Credential);
        var newest = await api.Start(api.S.Owner);
        Assert.Equal(HttpStatusCode.Unauthorized, await api.Status("/v1/me", idle.AccessToken));
        Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", oldest.AccessToken));
        Assert.Equal(HttpStatusCode.OK, await api.Status("/v1/me", newest.AccessToken));
        await using var db = sql.Open();
        Assert.Equal("limit", (await db.DeviceSessions.SingleAsync(x => x.UserId == api.S.Owner.ObjectId && x.RevokedAt != null)).RevokedReason);
        // Sessions that ended long ago are removed the next time the account signs in.
        api.Clock.Now += TimeSpan.FromDays(31);
        await api.Start(api.S.Owner);
        var forgotten = api.Clock.Now.AddDays(-30);
        Assert.Equal(0, await db.DeviceSessions.CountAsync(x => x.UserId == api.S.Owner.ObjectId && x.RevokedAt < forgotten));
        Assert.Equal(3, await db.DeviceSessions.CountAsync(x => x.UserId == api.S.Owner.ObjectId));
    }

    [SqlFact]
    public async Task TurningTheFeatureOffRefusesEveryDeviceTokenAndLeavesMicrosoftTokensWorking()
    {
        var scenario = new Scenario(sql);
        DeviceSessionGrant grant;
        await using (var on = new Api(sql, scenario: scenario))
            grant = await on.Start(scenario.Owner);
        await using var off = new Api(sql, new Dictionary<string, string?>(), scenario);
        Assert.Equal(HttpStatusCode.Unauthorized, await off.Status("/v1/me", grant.AccessToken));
        Assert.Equal(HttpStatusCode.Unauthorized, await off.Status("/v1/session", grant.AccessToken));
        await off.Refused(off.Post("/v1/device-sessions/token", grant.Credential), HttpStatusCode.Unauthorized, "unauthorized");
        await off.Refused(off.Post("/v1/device-sessions", off.Microsoft(scenario.Owner)), HttpStatusCode.NotFound, "device_sessions_unavailable");
        await off.Refused(off.Post("/v1/device-sessions/verification", off.Microsoft(scenario.Owner), new { accessToken = grant.AccessToken }),
            HttpStatusCode.NotFound, "device_sessions_unavailable");
        Assert.Equal(HttpStatusCode.OK, await off.Status("/v1/me", off.Microsoft(scenario.Owner)));
        // Nothing was revoked: turning it on again restores the same sessions.
        await using var back = new Api(sql, scenario: scenario);
        Assert.Equal(HttpStatusCode.OK, await back.Status("/v1/me", grant.AccessToken));
    }
}
