using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace LittleDays.FamilyApi.Tests;

// The owner approved (30 November 2026) reusing a successful directory admission for
// a short, bounded time on polling reads only. These tests pin the boundary: which
// routes may reuse, how long, and that refusals, writes and SQL checks are never reused.
public sealed class AdmissionReadCacheTests(SqlFixture sql) : IClassFixture<SqlFixture>
{
    [Fact]
    public async Task MarkedReadReusesOneSuccessfulCheckUntilTheLifetimeEnds()
    {
        var (config, clock, directory, cache) = Fixture();
        var principal = Principal(config, Guid.NewGuid());
        var first = await cache.AdmitAsync(directory, principal, mayReuse: true, default);
        clock.Advance(TimeSpan.FromSeconds(59));
        var second = await cache.AdmitAsync(directory, principal, mayReuse: true, default);
        Assert.Equal(1, directory.Calls);
        Assert.Equal(first.ObjectId, second.ObjectId);
        Assert.Equal(first.Email, second.Email);
        Assert.Equal(first.DisplayName, second.DisplayName);
        // Each request receives its own copy; changing one cannot poison later requests.
        Assert.NotSame(first, second);
        second.Email = "changed@example.test";
        Assert.Equal(first.Email, (await cache.AdmitAsync(directory, principal, mayReuse: true, default)).Email);
        clock.Advance(TimeSpan.FromSeconds(1));
        await cache.AdmitAsync(directory, principal, mayReuse: true, default);
        Assert.Equal(2, directory.Calls);
    }

    [Fact]
    public async Task LifetimeIsCountedFromBeforeTheDirectoryWasAsked()
    {
        var (config, clock, directory, cache) = Fixture();
        var principal = Principal(config, Guid.NewGuid());
        directory.OnCall = () => clock.Advance(TimeSpan.FromSeconds(20));
        await cache.AdmitAsync(directory, principal, mayReuse: true, default);
        directory.OnCall = null;
        clock.Advance(TimeSpan.FromSeconds(39));
        await cache.AdmitAsync(directory, principal, mayReuse: true, default);
        Assert.Equal(1, directory.Calls);
        clock.Advance(TimeSpan.FromSeconds(1));
        await cache.AdmitAsync(directory, principal, mayReuse: true, default);
        Assert.Equal(2, directory.Calls);
    }

    [Fact]
    public async Task UnmarkedRequestsAlwaysAskTheDirectoryAndAccountsNeverShareResults()
    {
        var (config, _, directory, cache) = Fixture();
        var a = Principal(config, Guid.NewGuid());
        var b = Principal(config, Guid.NewGuid());
        await cache.AdmitAsync(directory, a, mayReuse: true, default);
        await cache.AdmitAsync(directory, a, mayReuse: false, default);
        await cache.AdmitAsync(directory, a, mayReuse: false, default);
        Assert.Equal(3, directory.Calls);
        var other = await cache.AdmitAsync(directory, b, mayReuse: true, default);
        Assert.Equal(4, directory.Calls);
        Assert.Equal(PublicIdentityAdmission.ObjectId(b, config.Entra.TenantId), other.ObjectId);
    }

    [Fact]
    public async Task RefusalOnAnyFreshCheckEndsReuseAndIsNeverServedFromMemory()
    {
        var (config, _, directory, cache) = Fixture();
        var principal = Principal(config, Guid.NewGuid());
        await cache.AdmitAsync(directory, principal, mayReuse: true, default);
        directory.Refuse = true;
        // Accepted trade-off: a marked read inside the lifetime does not ask the directory.
        await cache.AdmitAsync(directory, principal, mayReuse: true, default);
        Assert.Equal(1, directory.Calls);
        // A write (or any unmarked request) observes the refusal and ends reuse at once.
        Assert.Equal(403, (await Assert.ThrowsAsync<ApiException>(() =>
            cache.AdmitAsync(directory, principal, mayReuse: false, default))).Status);
        Assert.Equal(403, (await Assert.ThrowsAsync<ApiException>(() =>
            cache.AdmitAsync(directory, principal, mayReuse: true, default))).Status);
        Assert.Equal(403, (await Assert.ThrowsAsync<ApiException>(() =>
            cache.AdmitAsync(directory, principal, mayReuse: true, default))).Status);
        Assert.Equal(4, directory.Calls);
        // Re-enabling is seen by the next request because refusals are not remembered.
        directory.Refuse = false;
        await cache.AdmitAsync(directory, principal, mayReuse: true, default);
        await cache.AdmitAsync(directory, principal, mayReuse: true, default);
        Assert.Equal(5, directory.Calls);
    }

    [Fact]
    public async Task DirectoryOutageIsNotCachedAndDoesNotCreateAccess()
    {
        var (config, clock, directory, cache) = Fixture();
        var principal = Principal(config, Guid.NewGuid());
        directory.Unavailable = true;
        for (var i = 0; i < 2; i++)
            Assert.Equal(503, (await Assert.ThrowsAsync<ApiException>(() =>
                cache.AdmitAsync(directory, principal, mayReuse: true, default))).Status);
        Assert.Equal(2, directory.Calls);
        directory.Unavailable = false;
        await cache.AdmitAsync(directory, principal, mayReuse: true, default);
        directory.Unavailable = true;
        // An earlier success stays usable only until its own lifetime ends.
        await cache.AdmitAsync(directory, principal, mayReuse: true, default);
        clock.Advance(TimeSpan.FromSeconds(60));
        Assert.Equal(503, (await Assert.ThrowsAsync<ApiException>(() =>
            cache.AdmitAsync(directory, principal, mayReuse: true, default))).Status);
    }

    [Fact]
    public async Task SlowerOlderSuccessCannotReplaceALaterRefusal()
    {
        var (config, clock, directory, cache) = Fixture();
        var principal = Principal(config, Guid.NewGuid());
        var release = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        directory.Barrier = release.Task;
        var slowSuccess = cache.AdmitAsync(directory, principal, mayReuse: true, default);
        directory.Barrier = null;
        clock.Advance(TimeSpan.FromSeconds(1));
        directory.Refuse = true;
        await Assert.ThrowsAsync<ApiException>(() => cache.AdmitAsync(directory, principal, mayReuse: false, default));
        release.SetResult();
        await slowSuccess;
        Assert.Equal(2, directory.Calls);
        // The stale success was returned to its own caller but must not be reused.
        await Assert.ThrowsAsync<ApiException>(() => cache.AdmitAsync(directory, principal, mayReuse: true, default));
        Assert.Equal(3, directory.Calls);
    }

    [Fact]
    public async Task ZeroSecondsTurnsReuseOffAndInvalidPrincipalsAreRejectedBeforeAnyLookup()
    {
        var (config, _, directory, _) = Fixture();
        config.Admission.ReadCacheSeconds = 0;
        var off = new AdmissionReadCache(config, TimeProvider.System);
        var principal = Principal(config, Guid.NewGuid());
        await off.AdmitAsync(directory, principal, mayReuse: true, default);
        await off.AdmitAsync(directory, principal, mayReuse: true, default);
        Assert.Equal(2, directory.Calls);

        var (other, _, lookups, cache) = Fixture();
        var wrongTenant = new ClaimsPrincipal(new ClaimsIdentity([
            new Claim("tid", Guid.NewGuid().ToString()), new Claim("oid", Guid.NewGuid().ToString())], "fixture"));
        Assert.Equal(401, (await Assert.ThrowsAsync<ApiException>(() =>
            cache.AdmitAsync(lookups, wrongTenant, mayReuse: true, default))).Status);
        Assert.Equal(401, (await Assert.ThrowsAsync<ApiException>(() =>
            cache.AdmitAsync(lookups, new ClaimsPrincipal(new ClaimsIdentity()), mayReuse: true, default))).Status);
        Assert.Equal(0, lookups.Calls);
        Assert.NotEqual(Guid.Empty, other.Entra.TenantId);
    }

    [Theory]
    [InlineData("-1", false)]
    [InlineData("0", true)]
    [InlineData("60", true)]
    [InlineData("120", true)]
    [InlineData("121", false)]
    public void LifetimeSettingIsBounded(string seconds, bool valid)
    {
        var settings = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Admission:Mode"] = "Static",
            ["Admission:ReadCacheSeconds"] = seconds
        }).Build();
        if (valid) Assert.Equal(int.Parse(seconds), PublicIdentitySettings.Load(settings).ReadCacheSeconds);
        else Assert.Throws<InvalidOperationException>(() => PublicIdentitySettings.Load(settings));
        Assert.Equal(60, new PublicIdentitySettings().ReadCacheSeconds);
    }

    [Fact]
    public void OnlyDirectoryModeRegistersTheCache()
    {
        var (config, _, _, _) = Fixture();
        using var directory = new ServiceCollection().AddPublicIdentityAdmission(config).BuildServiceProvider();
        Assert.Same(directory.GetRequiredService<AdmissionReadCache>(), directory.GetRequiredService<AdmissionReadCache>());
        config.Admission.Mode = "Static";
        using var fixed_ = new ServiceCollection().AddSingleton(config).AddPublicIdentityAdmission(config).BuildServiceProvider();
        Assert.Null(fixed_.GetService<AdmissionReadCache>());
    }

    [Fact]
    public async Task ExactlyTheSevenPollingReadsMayReuseAdmission()
    {
        var scenario = new Scenario(sql);
        await using var host = new TestHost(scenario.Config);
        using var client = host.CreateClient();
        var marked = host.Services.GetRequiredService<EndpointDataSource>().Endpoints.OfType<RouteEndpoint>()
            .Where(endpoint => endpoint.Metadata.GetMetadata<AdmissionReadCacheMetadata>() is not null)
            .Select(endpoint => string.Join(',', endpoint.Metadata.GetMetadata<HttpMethodMetadata>()!.HttpMethods) + " " +
                endpoint.RoutePattern.RawText!.TrimEnd('/'))
            .Order(StringComparer.Ordinal).ToArray();
        Assert.Equal(new[]
        {
            "GET /v1/families/{familyId:guid}/snapshot",
            "GET /v2/families/{familyId:guid}/changes",
            "GET /v2/families/{familyId:guid}/sleep-feed-snapshot",
            "GET /v2/families/{familyId:guid}/snapshot",
            "GET /v3/families/{familyId:guid}/children",
            "GET /v3/families/{familyId:guid}/children/{childId:guid}/sleep-feed-snapshot",
            "GET /v3/families/{familyId:guid}/children/{childId:guid}/snapshot"
        }, marked);
    }

    [SqlFact]
    public async Task HttpPollingReadsReuseAdmissionWhileWritesAndSqlChecksStayImmediate()
    {
        var s = new Scenario(sql);
        var family = await s.Create();
        var joined = await s.Accept(await s.Invite(family.Id));
        var directory = new CountingAdmission(s.Config);
        await using var host = new TestHost(s.Config, sql.ConnectionString);
        await using var cached = host.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IPublicIdentityAdmission>();
            services.AddSingleton<IPublicIdentityAdmission>(directory);
            services.AddSingleton(new AdmissionReadCache(s.Config, TimeProvider.System));
        }));
        using var client = cached.CreateClient();
        client.DefaultRequestHeaders.Authorization = new("Bearer", host.Token(s.Caregiver));
        var snapshot = $"/v1/families/{family.Id}/snapshot";

        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(snapshot)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(snapshot)).StatusCode);
        Assert.Equal(1, directory.Calls);
        // Unmarked reads and every write still ask the directory each time.
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/v1/me")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/v2/capabilities")).StatusCode);
        using (var write = await client.PostAsJsonAsync($"/v1/families/{family.Id}/feed-operations", s.CreateFeed(joined)))
            write.EnsureSuccessStatusCode();
        Assert.Equal(4, directory.Calls);

        // Family removal is a SQL decision and is refused at once, with no directory call.
        await s.Remove(family, s.Caregiver.ObjectId);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync(snapshot)).StatusCode);
        Assert.Equal(4, directory.Calls);

        // A directory refusal seen by any unmarked request ends reuse for that account.
        using var owner = cached.CreateClient();
        owner.DefaultRequestHeaders.Authorization = new("Bearer", host.Token(s.Owner));
        Assert.Equal(HttpStatusCode.OK, (await owner.GetAsync(snapshot)).StatusCode);
        directory.Refuse = true;
        Assert.Equal(HttpStatusCode.OK, (await owner.GetAsync(snapshot)).StatusCode);
        Assert.Equal(5, directory.Calls);
        Assert.Equal(HttpStatusCode.Forbidden, (await owner.GetAsync("/v1/me")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await owner.GetAsync(snapshot)).StatusCode);
        Assert.Equal(7, directory.Calls);
    }

    private static (PilotConfiguration, ManualClock, CountingAdmission, AdmissionReadCache) Fixture()
    {
        var config = new PilotConfiguration(new() { TenantId = Guid.NewGuid() }, new(), new())
        {
            Admission = new() { Mode = "Directory", LocalAccountIssuer = "fixture.onmicrosoft.com", EmailOtpOnly = true,
                GraphClientId = Guid.NewGuid(), GraphClientSecret = "synthetic-test-secret" }
        };
        var clock = new ManualClock();
        return (config, clock, new CountingAdmission(config), new AdmissionReadCache(config, clock));
    }

    private static ClaimsPrincipal Principal(PilotConfiguration config, Guid id) => new(new ClaimsIdentity([
        new Claim("tid", config.Entra.TenantId.ToString()), new Claim("oid", id.ToString())], "fixture"));

    private sealed class ManualClock : TimeProvider
    {
        private long ticks = 1_000_000;
        public override long TimestampFrequency => TimeSpan.TicksPerSecond;
        public override long GetTimestamp() => Interlocked.Read(ref ticks);
        public void Advance(TimeSpan by) => Interlocked.Add(ref ticks, by.Ticks);
    }

    // Stands in for the directory. In Static-mode hosts it defers to the configured
    // identities, so the HTTP test keeps the production JWT and SQL checks.
    private sealed class CountingAdmission(PilotConfiguration config) : IPublicIdentityAdmission
    {
        private int calls;
        public int Calls => calls;
        public bool Refuse { get; set; }
        public bool Unavailable { get; set; }
        public Task? Barrier { get; set; }
        public Action? OnCall { get; set; }

        public async Task<PilotIdentity> AdmitAsync(ClaimsPrincipal principal, CancellationToken ct)
        {
            var objectId = PublicIdentityAdmission.ObjectId(principal, config.Entra.TenantId);
            Interlocked.Increment(ref calls);
            var barrier = Barrier;
            OnCall?.Invoke();
            if (barrier is not null) await barrier.WaitAsync(ct);
            else if (Unavailable) throw new ApiException(503, "identity_unavailable");
            else if (Refuse) throw new ApiException(403, "identity_not_supported");
            return config.Admission.Mode == "Static" ? config.Admit(principal)
                : new() { ObjectId = objectId, Email = $"user.{objectId:N}@example.test", DisplayName = "Fixture" };
        }
    }
}
