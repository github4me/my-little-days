using System.IO.Compression;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace LittleDays.FamilyApi.Tests;

// The change set is only a faster transport for the complete V2 snapshot. These tests
// prove that "previous complete snapshot + change set" equals the next complete snapshot,
// that authorization is identical, and that an unusable cursor asks for a complete read.
public sealed class FamilyChangesSqlTests(SqlFixture sql) : IClassFixture<SqlFixture>
{
    private const string CursorHeader = "X-LittleDays-Changes-Cursor";

    [Fact]
    public void RecordDigestMatchesTheAppImplementationAndIgnoresOrder()
    {
        (string, string, string)[] records =
        [
            ("entry", "a", "AAAAAAAAB9E="), ("care", "宝宝-1", "AAAAAAAAB9I="), ("extra", "avatar", "AAAAAAAAB9M=")
        ];
        // The same vectors are asserted in src/family/familyChanges.test.ts.
        Assert.Equal("0000000000000000", FamilyService.RecordDigest([]));
        Assert.Equal(ExpectedDigest, FamilyService.RecordDigest(records));
        Assert.Equal(ExpectedDigest, FamilyService.RecordDigest(records.Reverse()));
        Assert.NotEqual(ExpectedDigest, FamilyService.RecordDigest(records.Take(2)));
        Assert.NotEqual(ExpectedDigest, FamilyService.RecordDigest(
            records.Select((item, index) => index == 0 ? (item.Item1, item.Item2, "AAAAAAAAB9Q=") : item)));
    }
    private const string ExpectedDigest = "f24c7e9f3ffd3b69";

    [Fact]
    public async Task JsonResponsesAreCompressedOnlyWhenTheClientAsksAndOnlyWithGzip()
    {
        var scenario = new Scenario(sql);
        await using var host = new TestHost(scenario.Config);
        using var client = host.CreateClient();
        using var plain = await client.GetAsync("/health/live");
        Assert.Empty(plain.Content.Headers.ContentEncoding);
        // What iOS sends, what Android sends, and a client that only offers Brotli.
        foreach (var (offered, expected) in new[] { ("gzip, deflate, br", "gzip"), ("gzip", "gzip"), ("br", null) })
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, "/health/live");
            request.Headers.TryAddWithoutValidation("Accept-Encoding", offered);
            using var response = await client.SendAsync(request);
            if (expected is null) { Assert.Empty(response.Content.Headers.ContentEncoding); continue; }
            Assert.Equal(expected, Assert.Single(response.Content.Headers.ContentEncoding));
            Assert.Contains("Accept-Encoding", response.Headers.Vary);
            await using var decoded = new GZipStream(await response.Content.ReadAsStreamAsync(), CompressionMode.Decompress);
            using var json = await JsonDocument.ParseAsync(decoded);
            Assert.Equal("ok", json.RootElement.GetProperty("status").GetString());
        }
    }

    // Released apps (0.2.14 to 0.2.17) keep calling these reads. Each must return
    // the same bytes whether or not the phone's HTTP stack asks for compression,
    // and a 304 must stay an empty 304. When FAMILY_COMPAT_CAPTURE names a folder,
    // the real responses are saved there so released app code can be run against
    // them (work/sync-backend-compat-20261130).
    [SqlFact]
    public async Task ReadsUsedByReleasedAppsReturnIdenticalBytesWithAndWithoutCompression()
    {
        var s = new Scenario(sql);
        var created = await s.Call(x => x.CreateFullFamily(s.Owner,
            new(Guid.NewGuid(), "family-sharing-v1", FullDomainTests.Seed([s.Caregiver.Email])), default));
        await s.Call(x => x.AcceptInvitation(s.Caregiver, Assert.Single(created.Snapshot.Invitations).Id, new(Guid.NewGuid()), default));
        await using var host = new TestHost(s.Config, sql.ConnectionString);
        var capture = Environment.GetEnvironmentVariable("FAMILY_COMPAT_CAPTURE");
        if (!string.IsNullOrWhiteSpace(capture)) Directory.CreateDirectory(capture);
        var reads = new (string Name, string Path, string? CareSchema)[]
        {
            ("me", "/v1/me", "2"),
            ("capabilities", "/v2/capabilities", "2"),
            ("snapshot-care2", $"/v2/families/{created.FamilyId}/snapshot", "2"),
            ("snapshot-care1", $"/v2/families/{created.FamilyId}/snapshot", null),
            ("sleep-feed", $"/v2/families/{created.FamilyId}/sleep-feed-snapshot", "2"),
        };
        foreach (var read in reads)
        {
            using var client = host.CreateClient();
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", host.Token(s.Caregiver));
            if (read.CareSchema is not null) client.DefaultRequestHeaders.Add("X-LittleDays-Care-Schema", read.CareSchema);
            using var plain = await client.GetAsync(read.Path);
            plain.EnsureSuccessStatusCode();
            Assert.Empty(plain.Content.Headers.ContentEncoding);
            var plainBytes = await plain.Content.ReadAsByteArrayAsync();
            using var request = new HttpRequestMessage(HttpMethod.Get, read.Path);
            request.Headers.TryAddWithoutValidation("Accept-Encoding", "gzip, deflate, br");
            using var packed = await client.SendAsync(request);
            packed.EnsureSuccessStatusCode();
            Assert.Equal("gzip", Assert.Single(packed.Content.Headers.ContentEncoding));
            Assert.Equal("application/json; charset=utf-8", packed.Content.Headers.ContentType!.ToString());
            Assert.Equal("no-store", packed.Headers.CacheControl!.ToString());
            Assert.Equal(plain.Headers.ETag?.ToString(), packed.Headers.ETag?.ToString());
            var packedBytes = await packed.Content.ReadAsByteArrayAsync();
            using var unpacked = new MemoryStream();
            await using (var gzip = new GZipStream(new MemoryStream(packedBytes), CompressionMode.Decompress)) await gzip.CopyToAsync(unpacked);
            Assert.Equal(plainBytes, unpacked.ToArray());
            if (plain.Headers.ETag is { } etag)
            {
                using var conditional = new HttpRequestMessage(HttpMethod.Get, read.Path);
                conditional.Headers.TryAddWithoutValidation("Accept-Encoding", "gzip, deflate, br");
                conditional.Headers.TryAddWithoutValidation("If-None-Match", etag.ToString());
                using var unchanged = await client.SendAsync(conditional);
                Assert.Equal(HttpStatusCode.NotModified, unchanged.StatusCode);
                Assert.Empty(unchanged.Content.Headers.ContentEncoding);
                Assert.Empty(await unchanged.Content.ReadAsByteArrayAsync());
            }
            if (string.IsNullOrWhiteSpace(capture)) continue;
            await File.WriteAllBytesAsync(Path.Combine(capture, read.Name + ".json"), plainBytes);
            await File.WriteAllBytesAsync(Path.Combine(capture, read.Name + ".json.gz"), packedBytes);
            await File.WriteAllTextAsync(Path.Combine(capture, read.Name + ".headers.json"), JsonSerializer.Serialize(
                packed.Headers.Concat(packed.Content.Headers).ToDictionary(x => x.Key, x => string.Join(", ", x.Value))));
        }
    }

    [SqlFact]
    public async Task PreviousSnapshotPlusChangeSetEqualsTheNextCompleteSnapshot()
    {
        var s = new Scenario(sql);
        var created = await s.Call(x => x.CreateFullFamily(s.Owner,
            new(Guid.NewGuid(), "family-sharing-v1", FullDomainTests.Seed([s.Caregiver.Email])), default));
        await using var host = new TestHost(s.Config, sql.ConnectionString);
        using var owner = host.CreateClient();
        owner.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", host.Token(s.Owner));
        // The change set always speaks care schema 2, as every app that uses it does.
        owner.DefaultRequestHeaders.Add("X-LittleDays-Care-Schema", "2");
        var path = $"/v2/families/{created.FamilyId}";

        var (before, beforeTag, cursor) = await Complete(owner, path);
        Assert.Matches(@"\A\d{1,19}\z", cursor);
        // Nothing changed: the same validator answers both reads without a body.
        Assert.Equal(HttpStatusCode.NotModified, (await Get(owner, $"{path}/changes?after={cursor}", beforeTag)).StatusCode);
        var idle = await Changes(owner, $"{path}/changes?after={cursor}");
        Assert.False(idle.Reset);
        Assert.Empty(idle.Snapshot!.Entries);
        Assert.Empty(idle.Snapshot.CareRecords);
        Assert.Empty(idle.DeletedEntryIds);
        Assert.Equal(Keys(before).Length, idle.RecordCount);
        Assert.Equal(FamilyService.RecordDigest(Keys(before)), idle.RecordDigest);

        // One record added by another member, one deleted, one profile change.
        var grant = await s.Call(x => x.AcceptInvitation(s.Caregiver, Assert.Single(created.Snapshot.Invitations).Id, new(Guid.NewGuid()), default));
        var added = FullDomainTests.Json("""{"id":"partner-sleep","type":"sleep","start":"2026-09-01T10:00:00Z","note":""}""");
        await s.Call(x => x.ApplyFullRecord(s.Caregiver, created.FamilyId, new FullRecordOperation(Guid.NewGuid(), "partner-sleep",
            grant.MembershipId, created.HistoryId, "create", "entry", null, added, null), default));
        var removed = before.Entries[0];
        var removedId = removed.Entry.GetProperty("id").GetString()!;
        await s.Call(x => x.ApplyFullRecord(s.Owner, created.FamilyId, new FullRecordOperation(Guid.NewGuid(), removedId,
            created.MembershipId, created.HistoryId, "delete", "entry", removed.Version, null, null), default));

        using var response = await Get(owner, $"{path}/changes?after={cursor}", beforeTag);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var changes = (await response.Content.ReadFromJsonAsync<FamilyChangeSet>())!;
        var (after, afterTag, nextCursor) = await Complete(owner, path);
        Assert.Equal(afterTag, response.Headers.ETag!.ToString());
        Assert.False(changes.Reset);
        Assert.Equal("partner-sleep", Assert.Single(changes.Snapshot!.Entries).Entry.GetProperty("id").GetString());
        Assert.Equal([removedId], changes.DeletedEntryIds);
        Assert.Empty(changes.DeletedCareRecordIds);
        // Envelope: identical to the complete snapshot apart from the record lists.
        Assert.Equal(JsonSerializer.Serialize(after with { Entries = [], CareRecords = [], ExtraRecords = [] }, FamilyAvailability.SnapshotJson),
            JsonSerializer.Serialize(changes.Snapshot with { Entries = [], CareRecords = [], ExtraRecords = [] }, FamilyAvailability.SnapshotJson));
        // Merge exactly as the app does and compare with the server's complete answer.
        var merged = before.Entries.Where(x => !changes.DeletedEntryIds.Contains(x.Entry.GetProperty("id").GetString()))
            .Concat(changes.Snapshot.Entries).OrderBy(x => x.Entry.GetProperty("id").GetString(), StringComparer.Ordinal).ToArray();
        Assert.Equal(JsonSerializer.Serialize(after.Entries, FamilyAvailability.SnapshotJson),
            JsonSerializer.Serialize(merged, FamilyAvailability.SnapshotJson));
        Assert.Equal(Keys(after).Length, changes.RecordCount);
        Assert.Equal(FamilyService.RecordDigest(Keys(after)), changes.RecordDigest);
        Assert.True(long.Parse(changes.Cursor) >= long.Parse(cursor));
        Assert.True(long.Parse(nextCursor) >= long.Parse(changes.Cursor));
        // Continuing from the returned cursor repeats nothing that was already delivered.
        var next = await Changes(owner, $"{path}/changes?after={changes.Cursor}");
        Assert.Empty(next.Snapshot!.Entries);
        Assert.Empty(next.DeletedEntryIds);

        // From zero, the change set carries every live record: the same content as a complete read.
        var all = await Changes(owner, $"{path}/changes?after=0");
        Assert.Equal(JsonSerializer.Serialize(after, FamilyAvailability.SnapshotJson),
            JsonSerializer.Serialize(all.Snapshot, FamilyAvailability.SnapshotJson));
    }

    [SqlFact]
    public async Task ChangeSetKeepsSnapshotAuthorizationAndRejectsUnusableCursors()
    {
        var s = new Scenario(sql);
        var created = await s.Call(x => x.CreateFullFamily(s.Owner,
            new(Guid.NewGuid(), "family-sharing-v1", FullDomainTests.Seed([s.Caregiver.Email])), default));
        var grant = await s.Call(x => x.AcceptInvitation(s.Caregiver, Assert.Single(created.Snapshot.Invitations).Id, new(Guid.NewGuid()), default));
        await using var host = new TestHost(s.Config, sql.ConnectionString);
        using var owner = host.CreateClient();
        owner.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", host.Token(s.Owner));
        using var member = host.CreateClient();
        member.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", host.Token(s.Caregiver));
        member.DefaultRequestHeaders.Add("X-LittleDays-Care-Schema", "2");
        using var stranger = host.CreateClient();
        stranger.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", host.Token(s.Other));
        using var anonymous = host.CreateClient();
        var path = $"/v2/families/{created.FamilyId}";
        var (_, _, cursor) = await Complete(member, path);

        foreach (var bad in new[] { "", "?after=", "?after=abc", "?after=-1", "?after=1.5", "?after=12345678901234567890", "?after=%2B5" })
            Assert.Equal(HttpStatusCode.UnprocessableEntity, (await member.GetAsync($"{path}/changes{bad}")).StatusCode);
        // A cursor ahead of this database (restore, another environment) cannot be continued.
        var ahead = await Changes(member, $"{path}/changes?after={long.Parse(cursor) + 1_000_000_000}");
        Assert.True(ahead.Reset);
        Assert.Null(ahead.Snapshot);
        Assert.Equal(0, ahead.RecordCount);

        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync($"{path}/changes?after={cursor}")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await stranger.GetAsync($"{path}/changes?after={cursor}")).StatusCode);
        // Members never receive invitation administration through the change set either.
        var memberView = await Changes(member, $"{path}/changes?after={cursor}");
        Assert.Empty(memberView.Snapshot!.Invitations);
        Assert.Equal(grant.MembershipId, memberView.Snapshot.Family.MembershipId);
        // Removal is refused at once, exactly like the complete snapshot.
        await s.Call(x => x.RemoveMember(s.Owner, created.FamilyId, s.Caregiver.ObjectId,
            new OperationRequest(Guid.NewGuid(), created.MembershipId, created.HistoryId, grant.MembershipId), default));
        Assert.Equal(HttpStatusCode.Forbidden, (await member.GetAsync($"{path}/changes?after={cursor}")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await member.GetAsync($"{path}/snapshot")).StatusCode);
    }

    private static (string Collection, string Id, string Version)[] Keys(FullFamilySnapshot snapshot) =>
    [
        .. snapshot.Entries.Select(x => ("entry", x.Entry.GetProperty("id").GetString()!, x.Version)),
        .. snapshot.CareRecords.Select(x => ("care", x.Record.GetProperty("id").GetString()!, x.Version)),
        .. (snapshot.ExtraRecords ?? []).Select(x => ("extra", x.Record.GetProperty("id").GetString()!, x.Version))
    ];

    private static async Task<HttpResponseMessage> Get(HttpClient client, string path, string? etag = null)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, path);
        if (etag is not null) request.Headers.TryAddWithoutValidation("If-None-Match", etag);
        return await client.SendAsync(request);
    }

    private static async Task<(FullFamilySnapshot Snapshot, string ETag, string Cursor)> Complete(HttpClient client, string path)
    {
        using var response = await client.GetAsync($"{path}/snapshot");
        response.EnsureSuccessStatusCode();
        return ((await response.Content.ReadFromJsonAsync<FullFamilySnapshot>())!, response.Headers.ETag!.ToString(),
            Assert.Single(response.Headers.GetValues(CursorHeader)));
    }

    private static async Task<FamilyChangeSet> Changes(HttpClient client, string path)
    {
        using var response = await client.GetAsync(path);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<FamilyChangeSet>())!;
    }
}
