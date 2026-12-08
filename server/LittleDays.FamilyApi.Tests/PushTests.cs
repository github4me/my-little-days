using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.Extensions.Configuration;

namespace LittleDays.FamilyApi.Tests;

public sealed class PushTests
{
    internal static PushSettings Settings() => new()
    {
        RegistrationEnabled = true, EventCreationEnabled = true, DeliveryEnabled = true,
        AllowAllUsers = true,
        ProjectId = Guid.NewGuid(), TokenEncryptionKey = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)),
        AccessToken = "test-only-provider-token"
    };
    internal static string Secret() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
    internal static RegisterPushRequest Registration(PushSettings settings, FamilySummary family, Guid history, string secret,
        int generation = 0, string? token = null) => new(Guid.NewGuid(), secret, generation,
            token ?? "ExpoPushToken[" + Guid.NewGuid().ToString("N") + "]", settings.ProjectId, "ios", "en", true,
            ["feed", "diaper", "sleep"], family.Id, family.MembershipId, history);

    [Fact]
    public void ConfigurationIsOffByDefaultAndRejectsMissingStableSecrets()
    {
        var empty = new ConfigurationBuilder().Build();
        var settings = PushSettings.Load(empty);
        Assert.False(settings.RegistrationEnabled || settings.EventCreationEnabled || settings.DeliveryEnabled);
        Assert.False(settings.AllowAllUsers);
        Assert.False(settings.Allows(Guid.NewGuid()));
        Assert.Throws<InvalidOperationException>(() => PushSettings.Load(new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Push:RegistrationEnabled"] = "true" }).Build()));
    }

    [Theory]
    [InlineData("RegistrationEnabled")]
    [InlineData("EventCreationEnabled")]
    [InlineData("DeliveryEnabled")]
    [InlineData("BackgroundRefreshEnabled")]
    public void EnabledGateRequiresExplicitCohortOrSeparateBroadRolloutConsent(string gate)
    {
        var user = Guid.NewGuid();
        var values = new Dictionary<string, string?>
        {
            [$"Push:{gate}"] = "true", ["Push:ProjectId"] = Guid.NewGuid().ToString(),
            ["Push:TokenEncryptionKey"] = Settings().TokenEncryptionKey,
            ["Push:AccessToken"] = "test-only-provider-token"
        };
        PushSettings Load() => PushSettings.Load(new ConfigurationBuilder().AddInMemoryCollection(values).Build());
        Assert.Throws<InvalidOperationException>(Load);
        values["Push:AllowedUserIds:0"] = user.ToString();
        var cohort = Load();
        Assert.True(cohort.Allows(user));
        Assert.False(cohort.Allows(Guid.NewGuid()));
        values.Remove("Push:AllowedUserIds:0");
        values["Push:AllowAllUsers"] = "true";
        var broad = Load();
        Assert.True(broad.Allows(Guid.NewGuid()));
        Assert.False(broad.Allows(Guid.Empty));
    }

    [Fact]
    public void EncryptionSurvivesInstanceRestartButRejectsDifferentProjectOrModifiedCiphertext()
    {
        var settings = Settings();
        var cipher = new PushTokenProtector(settings).Protect("ExpoPushToken[synthetic-only]");
        Assert.DoesNotContain("synthetic", cipher);
        Assert.Equal("ExpoPushToken[synthetic-only]", new PushTokenProtector(settings).Unprotect(cipher));
        var changed = Convert.FromBase64String(cipher); changed[^1] ^= 1;
        Assert.ThrowsAny<CryptographicException>(() => new PushTokenProtector(settings).Unprotect(Convert.ToBase64String(changed)));
        settings.ProjectId = Guid.NewGuid();
        Assert.ThrowsAny<CryptographicException>(() => new PushTokenProtector(settings).Unprotect(cipher));
    }

    [Fact]
    public void DeviceSecretAndCategoryValidationRejectMalformedUnboundedAndDuplicateValues()
    {
        var settings = Settings(); var id = Guid.NewGuid();
        var family = new FamilySummary(Guid.NewGuid(), "Test", "caregiver", Guid.NewGuid(), null, "");
        var request = Registration(settings, family, Guid.NewGuid(), Secret());
        PushPolicy.Validate(request, id, settings);
        foreach (var locale in PushPolicy.SupportedLocales)
            PushPolicy.Validate(request with { Locale = locale }, id, settings);
        PushPolicy.Validate(request with { Locale = "zh" }, id, settings); // Legacy client compatibility.
        Assert.Throws<ApiException>(() => PushPolicy.Validate(request with { InstallationSecret = "short" }, id, settings));
        Assert.Throws<ApiException>(() => PushPolicy.Validate(request with { Categories = ["feed", "feed"] }, id, settings));
        Assert.Throws<ApiException>(() => PushPolicy.Validate(request with { Categories = ["growth"] }, id, settings));
        Assert.Throws<ApiException>(() => PushPolicy.Validate(request with { ProjectId = Guid.NewGuid() }, id, settings));
        Assert.Throws<ApiException>(() => PushPolicy.Validate(request with { ExpoPushToken = "https://example.test" }, id, settings));
        Assert.Throws<ApiException>(() => PushPolicy.Validate(request with { Locale = "pt-BR" }, id, settings));
        Assert.True(PushPolicy.SecretMatches(request.InstallationSecret, PushPolicy.Hash(request.InstallationSecret)));
        Assert.False(PushPolicy.SecretMatches(Secret(), PushPolicy.Hash(request.InstallationSecret)));
        Assert.Equal(7, PushPolicy.CategoryMask(["feed", "diaper", "sleep"]));
    }

    [Fact]
    public void PushContentUsesCanonicalLocalesWithLegacyChineseAndEnglishFallbacks()
    {
        var english = ExpoPushGateway.Content("en");
        Assert.Equal(12, PushPolicy.SupportedLocales.Length);
        Assert.All(PushPolicy.SupportedLocales, locale =>
        {
            var content = ExpoPushGateway.Content(locale);
            Assert.False(string.IsNullOrWhiteSpace(content.Title));
            Assert.False(string.IsNullOrWhiteSpace(content.Body));
        });
        Assert.Equal(ExpoPushGateway.Content("zh-Hans"), ExpoPushGateway.Content("zh"));
        Assert.Equal(english, ExpoPushGateway.Content("pt-BR"));
        Assert.NotEqual(english.Body, ExpoPushGateway.Content("ja").Body);
        Assert.All(PushPolicy.SupportedLocales.Where(locale => !locale.StartsWith("zh", StringComparison.Ordinal)),
            locale => Assert.NotEqual(ExpoPushGateway.Content("zh-Hans").Body, ExpoPushGateway.Content(locale).Body));
    }

    [Fact]
    public void LiveSleepDelayUsesBothCapturedStartAndServerCommit()
    {
        var now = DateTimeOffset.Parse("2026-09-18T10:00:00Z");
        var past = JsonSerializer.SerializeToElement(new { type = "sleep", start = now.AddHours(-1) });
        Assert.Equal(now.AddMinutes(1), PushPolicy.NotBefore(past, now));
        var future = JsonSerializer.SerializeToElement(new { type = "sleep", start = now.AddSeconds(20) });
        Assert.Equal(now.AddSeconds(80), PushPolicy.NotBefore(future, now));
        var stopped = JsonSerializer.SerializeToElement(new { type = "sleep", start = now.AddMinutes(-1), end = now });
        Assert.Equal(now, PushPolicy.NotBefore(stopped, now));
        Assert.Null(PushPolicy.ActiveTimer(stopped));
    }

    [Theory]
    [InlineData("{\"data\":{\"status\":\"ok\",\"id\":\"ticket\"}}", null, "accepted")]
    [InlineData("{\"data\":{\"ticket\":{\"status\":\"ok\"}}}", "ticket", "sent")]
    [InlineData("{\"data\":{}}", "ticket", "retry")]
    [InlineData("{\"data\":{\"status\":\"error\",\"details\":{\"error\":\"DeviceNotRegistered\"}}}", null, "unregistered")]
    [InlineData("{\"data\":{\"status\":\"error\",\"details\":{\"error\":\"MessageRateExceeded\"}}}", null, "retry")]
    [InlineData("{\"data\":{\"status\":\"error\",\"details\":{\"error\":\"InvalidCredentials\"}}}", null, "failed")]
    [InlineData("{\"data\":{\"status\":\"ok\"}}", null, "retry")]
    [InlineData("{\"data\":[]}", null, "retry")]
    public void ProviderTicketsAndReceiptsAreDistinctAndErrorsAreSanitized(string json, string? receipt, string outcome)
    {
        var result = ExpoPushGateway.Parse(FullDomainTests.Json(json), receipt);
        Assert.Equal(outcome, result.Outcome);
    }

    [Fact]
    public void BackgroundRefreshNeedsTheSenderTokenAndABoundedGap()
    {
        var values = new Dictionary<string, string?>
        {
            ["Push:BackgroundRefreshEnabled"] = "true", ["Push:ProjectId"] = Guid.NewGuid().ToString(),
            ["Push:TokenEncryptionKey"] = Settings().TokenEncryptionKey, ["Push:AllowAllUsers"] = "true"
        };
        PushSettings Load() => PushSettings.Load(new ConfigurationBuilder().AddInMemoryCollection(values).Build());
        Assert.Throws<InvalidOperationException>(Load);
        values["Push:AccessToken"] = "test-only-provider-token";
        var loaded = Load();
        Assert.True(loaded.BackgroundRefreshEnabled);
        Assert.False(loaded.RegistrationEnabled || loaded.EventCreationEnabled || loaded.DeliveryEnabled);
        Assert.Equal(300, loaded.BackgroundRefreshSeconds);
        values["Push:BackgroundRefreshSeconds"] = "5";
        Assert.Throws<InvalidOperationException>(Load);
        Assert.False(PushSettings.Load(new ConfigurationBuilder().Build()).BackgroundRefreshEnabled);
    }

    [Fact]
    public void ARefreshOnlyRegistrationHasNoCategoriesAndIsNeverAVisibleCategory()
    {
        var settings = Settings(); var id = Guid.NewGuid();
        var family = new FamilySummary(Guid.NewGuid(), "Test", "caregiver", Guid.NewGuid(), null, "");
        var request = Registration(settings, family, Guid.NewGuid(), Secret()) with { Categories = [], BackgroundRefresh = true };
        PushPolicy.Validate(request, id, settings);
        Assert.Throws<ApiException>(() => PushPolicy.Validate(request with { Categories = ["feed"] }, id, settings));
        Assert.Throws<ApiException>(() => PushPolicy.Validate(request with { BackgroundRefresh = false }, id, settings));
        Assert.Throws<ApiException>(() => PushPolicy.Validate(request with { Enabled = false }, id, settings));
        Assert.Throws<ApiException>(() => PushPolicy.Validate(request with { Categories = ["refresh"] }, id, settings));
        Assert.True(PushPolicy.RefreshOnly(true, 0));
        Assert.False(PushPolicy.RefreshOnly(false, 0));
        Assert.False(PushPolicy.RefreshOnly(true, 4));
    }

    [Fact]
    public void TheSilentPushShowsNothingAndCarriesOnlyIdentifiers()
    {
        var now = DateTimeOffset.Parse("2026-12-08T10:00:00Z");
        var envelope = new PushEnvelope("ExpoPushToken[synthetic-only]", "zh-Hans", Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(),
            Guid.NewGuid(), Guid.NewGuid(), 3, now.AddHours(1), PushEnvelope.RefreshKind);
        var json = JsonSerializer.SerializeToElement(ExpoPushGateway.RefreshPayload(envelope, now));
        Assert.True(json.GetProperty("contentAvailable").GetBoolean());
        Assert.Equal("normal", json.GetProperty("priority").GetString());
        Assert.Equal(3600, json.GetProperty("ttl").GetInt32());
        foreach (var shown in new[] { "title", "body", "sound", "badge", "subtitle", "channelId" })
            Assert.False(json.TryGetProperty(shown, out _), shown);
        var data = json.GetProperty("data");
        Assert.Equal("family-refresh", data.GetProperty("kind").GetString());
        Assert.Equal(envelope.FamilyId, data.GetProperty("familyId").GetGuid());
        Assert.Equal(3, data.GetProperty("generation").GetInt32());
        Assert.Equal(["familyId", "generation", "historyId", "installationId", "kind", "membershipId"],
            data.EnumerateObject().Select(x => x.Name).Order(StringComparer.Ordinal));
    }

    private sealed class ManualClock(DateTimeOffset now) : TimeProvider
    {
        public DateTimeOffset Now = now;
        public override DateTimeOffset GetUtcNow() => Now;
    }

    [Fact]
    public void TheRefreshQueueSendsAtOnceThenCoalescesInsideTheGap()
    {
        var clock = new ManualClock(DateTimeOffset.Parse("2026-12-08T10:00:00Z"));
        var settings = Settings(); settings.BackgroundRefreshEnabled = true; settings.BackgroundRefreshSeconds = 300;
        var queue = new BackgroundRefreshQueue(settings, clock);
        Guid family = Guid.NewGuid(), other = Guid.NewGuid(), a = Guid.NewGuid(), b = Guid.NewGuid();
        queue.Changed(family, a);
        queue.Changed(family, a);
        Assert.Equal([new BackgroundRefreshQueue.Due(family, a)], queue.TakeDue());
        Assert.Empty(queue.TakeDue());

        // Inside the gap: one trailing push, and a second author means nobody is skipped.
        clock.Now += TimeSpan.FromSeconds(60);
        queue.Changed(family, a);
        queue.Changed(family, b);
        queue.Changed(other, null);
        Assert.Equal([new BackgroundRefreshQueue.Due(other, null)], queue.TakeDue());
        Assert.Equal(TimeSpan.FromMinutes(1), queue.Delay());
        clock.Now += TimeSpan.FromSeconds(239);
        Assert.Empty(queue.TakeDue());
        Assert.Equal(TimeSpan.FromSeconds(1), queue.Delay());
        clock.Now += TimeSpan.FromSeconds(1);
        Assert.Equal([new BackgroundRefreshQueue.Due(family, null)], queue.TakeDue());

        // After a quiet gap the next change goes out immediately again.
        clock.Now += TimeSpan.FromSeconds(301);
        queue.Changed(family, b);
        Assert.Equal([new BackgroundRefreshQueue.Due(family, b)], queue.TakeDue());

        settings.BackgroundRefreshEnabled = false;
        clock.Now += TimeSpan.FromHours(1);
        queue.Changed(family, a);
        Assert.Empty(queue.TakeDue());
    }

    [Fact]
    public void EarlierClientsSeeExactlyTheEarlierRequestAndReplyShapes()
    {
        var settings = Settings();
        var family = new FamilySummary(Guid.NewGuid(), "Test", "caregiver", Guid.NewGuid(), null, "");
        var request = Registration(settings, family, Guid.NewGuid(), Secret());
        var web = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        var plain = JsonSerializer.SerializeToElement(request, web);
        Assert.False(plain.TryGetProperty("backgroundRefresh", out _));
        Assert.Equal(12, plain.EnumerateObject().Count());
        var refresh = JsonSerializer.SerializeToElement(request with { Categories = [], BackgroundRefresh = true }, web);
        Assert.True(refresh.GetProperty("backgroundRefresh").GetBoolean());
        var reply = new PushRegistrationResult(Guid.NewGuid(), Guid.NewGuid(), 1, true, ["feed"], DateTimeOffset.UnixEpoch);
        Assert.False(JsonSerializer.SerializeToElement(reply, web).TryGetProperty("backgroundRefresh", out _));
        Assert.True(JsonSerializer.Deserialize<RegisterPushRequest>(refresh.GetRawText(), web)!.BackgroundRefresh);
    }
}
