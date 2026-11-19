using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;

namespace LittleDays.FamilyApi;

/// <summary>Minimized, explicitly consented sleep/feed input. Contains no names, notes or record identifiers.</summary>
public sealed record SleepPredictionRequest
{
    public required int SchemaVersion { get; init; }
    public required string InputRevision { get; init; }
    public required string ConsentVersion { get; init; }
    public required Guid? FamilyId { get; init; }
    public required Guid? MembershipId { get; init; }
    public required Guid? HistoryId { get; init; }
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public Guid? ChildId { get; init; }
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public Guid? ChildEpoch { get; init; }
    public required int AgeDays { get; init; }
    public required string TimeZone { get; init; }
    public required DateTimeOffset Now { get; init; }
    public required SleepPredictionRecord[] Records { get; init; }
    private SleepPredictionPreviousEstimate? previousEstimate;
    public SleepPredictionPreviousEstimate? PreviousEstimate
    {
        get => previousEstimate;
        init { previousEstimate = value; PreviousEstimateSpecified = true; }
    }
    // Schemas 2 and 3 require explicit null on the first request, not an omitted field.
    [JsonIgnore]
    public bool PreviousEstimateSpecified { get; private init; }
}

/// <summary>A bounded prior AI plan used only as untrusted context, never as observed sleep.</summary>
public sealed record SleepPredictionPreviousEstimate
{
    public required DateTimeOffset GeneratedAt { get; init; }
    public required SleepPredictionPeriod[] Periods { get; init; }
}

/// <summary>A sleep interval or feeding event, with only information needed for prediction.</summary>
public sealed record SleepPredictionRecord
{
    public required string Kind { get; init; }
    public required DateTimeOffset Start { get; init; }
    public required DateTimeOffset? End { get; init; }
    public required bool Ongoing { get; init; }
    public required string? FeedKind { get; init; }
    public required decimal? AmountMl { get; init; }
}

/// <summary>An AI-generated whole sleep period and the range in which to begin settling.</summary>
public sealed record SleepPredictionPeriod
{
    public required DateTimeOffset SleepStart { get; init; }
    public required DateTimeOffset SleepEnd { get; init; }
    public required DateTimeOffset? SootheStart { get; init; }
    public required DateTimeOffset? SootheEnd { get; init; }
}

/// <summary>Validated AI output tied to the exact client input revision, never a local estimate.</summary>
public sealed record SleepPredictionResponse(int SchemaVersion, string InputRevision, string Status,
    DateTimeOffset GeneratedAt, DateTimeOffset ExpiresAt, SleepPredictionPeriod[] Periods);

/// <summary>Availability of the optional explicitly consented cloud AI service.</summary>
public sealed record SleepPredictionCapabilities(bool Enabled, string ConsentVersion, string Provider, bool RequiresSignIn,
    int WholeDaySchemaVersion = 2, string WholeDayConsentVersion = "sleep-ai-v2",
    int RemainingDaySchemaVersion = 3, string RemainingDayConsentVersion = "sleep-ai-v2");

/// <summary>Strict provider-only schema. Operational status unavailable is owned by the service, not the model.</summary>
public sealed record SleepPredictionModelOutput
{
    public required string Status { get; init; }
    public required SleepPredictionPeriod[] Periods { get; init; }
}

public static class SleepAiJson
{
    public static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        PropertyNameCaseInsensitive = false,
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
        AllowDuplicateProperties = false,
        NumberHandling = JsonNumberHandling.Strict,
        MaxDepth = 8,
        Converters = { new OffsetTimestampConverter() }
    };

    // Require an explicit offset; do not silently interpret unqualified wall times
    // in the API host's timezone, especially across daylight-saving transitions.
    private sealed class OffsetTimestampConverter : JsonConverter<DateTimeOffset>
    {
        public override DateTimeOffset Read(ref Utf8JsonReader reader, Type type, JsonSerializerOptions options)
        {
            var value = reader.TokenType == JsonTokenType.String ? reader.GetString() : null;
            if (value is null || value.Length > 40 ||
                !Regex.IsMatch(value, @"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,7})?(Z|[+-]\d{2}:\d{2})$", RegexOptions.CultureInvariant) ||
                !DateTimeOffset.TryParse(value, CultureInfo.InvariantCulture, DateTimeStyles.None, out var result))
                throw new JsonException("An explicit timestamp offset is required.");
            return result;
        }

        public override void Write(Utf8JsonWriter writer, DateTimeOffset value, JsonSerializerOptions options) => writer.WriteStringValue(value);
    }
}

public sealed record SleepAiTimeBounds(DateTimeOffset HistoryStart, DateTimeOffset TodayStart,
    DateTimeOffset TodayEnd, DateTimeOffset SleepEndLimit);

/// <summary>Fixed validation category and optional output-period position, never input values or JSON exception details.</summary>
public sealed record SleepAiOutputFailure(string Reason, int? PeriodIndex = null)
{
    // Canonical output locations only: never retain arbitrary JSON member names,
    // input record positions/values, or exception messages in diagnostic metadata.
    public string? SchemaField { get; init; }
    public IReadOnlyList<string> Fields => SchemaField is { } schemaPath ? [schemaPath] : FieldsFor(Reason, PeriodIndex);

    public static IReadOnlyList<string> FieldsFor(string reason, int? periodIndex)
    {
        var period = periodIndex is >= 0 and < SleepAiValidation.MaxWholeDayPeriods
            ? $"$.periods[{periodIndex}]" : "$.periods";
        if (periodIndex is not (>= 0 and < SleepAiValidation.MaxWholeDayPeriods) && reason is
            ("period_missing" or "sleep_order" or "sleep_bounds" or "sleep_duration" or "period_overlap" or
            "recorded_sleep_ambiguous" or "settling_missing" or "settling_incomplete" or "settling_order" or
            "recorded_sleep_has_settling" or "predicted_sleep_missing_settling" or "settling_before_now" or
            "settling_overlap" or "settling_after_sleep" or "settling_too_early" or "recorded_sleep_overlap"))
            return ["$.periods"];
        return reason switch
        {
            "ai_timeout" or "ai_provider_busy" or "ai_provider_unavailable" or
                "incomplete_response" or "non_text_response" or "continuation_response" => ["$provider"],
            "invalid_status" => ["$.status"],
            "insufficient_data_with_periods" => ["$.status", "$.periods"],
            "periods_missing" or "too_many_periods" or "empty_periods" or
                "recorded_sleep_missing" or "ongoing_sleep_unsupported" => ["$.periods"],
            "period_missing" => [period],
            "sleep_order" or "sleep_bounds" or "sleep_duration" or "period_overlap" or
                "recorded_sleep_ambiguous" => [$"{period}.sleepStart", $"{period}.sleepEnd"],
            "settling_missing" or "settling_incomplete" or "settling_order" or
                "recorded_sleep_has_settling" or "predicted_sleep_missing_settling" =>
                [$"{period}.sootheStart", $"{period}.sootheEnd"],
            "settling_before_now" or "settling_overlap" => [$"{period}.sootheStart"],
            "settling_after_sleep" => [$"{period}.sootheEnd", $"{period}.sleepStart"],
            "settling_too_early" => [$"{period}.sootheStart", $"{period}.sleepStart"],
            "recorded_sleep_overlap" => [$"{period}.sootheStart", $"{period}.sleepStart", $"{period}.sleepEnd"],
            _ => ["$"]
        };
    }

    public static bool IsKnownReason(string reason) => reason is
        "invalid_output" or "response_missing" or "response_too_large" or "invalid_json" or "invalid_schema" or
        "output_missing" or "periods_missing" or "invalid_status" or "too_many_periods" or
        "insufficient_data_with_periods" or "empty_periods" or "ongoing_sleep_unsupported" or
        "period_missing" or "sleep_order" or "sleep_bounds" or "sleep_duration" or "period_overlap" or
        "settling_missing" or "settling_incomplete" or "settling_before_now" or "settling_order" or
        "settling_after_sleep" or "settling_too_early" or "settling_overlap" or
        "recorded_sleep_overlap" or "recorded_sleep_has_settling" or "predicted_sleep_missing_settling" or
        "recorded_sleep_missing" or "recorded_sleep_ambiguous";
}

public static class SleepAiValidation
{
    public const string ConsentVersion = "sleep-ai-v1";
    public const string WholeDayConsentVersion = "sleep-ai-v2";
    public const int MaxRecords = 512;
    public const int MaxPeriods = 12;
    public const int MaxWholeDayPeriods = 24;

    public static SleepAiTimeBounds ValidateRequest(SleepPredictionRequest request, DateTimeOffset serverNow)
    {
        if (request.SchemaVersion is not (1 or 2 or 3) ||
            request.ConsentVersion != (request.SchemaVersion >= 2 ? WholeDayConsentVersion : ConsentVersion) ||
            request.SchemaVersion == 1 && request.PreviousEstimate is not null ||
            request.SchemaVersion >= 2 && !request.PreviousEstimateSpecified ||
            request.InputRevision is null || !Regex.IsMatch(request.InputRevision, "^[a-fA-F0-9]{64}$", RegexOptions.CultureInvariant) ||
            request.AgeDays is < 0 or > 2191 || request.Records is null || request.Records.Length > MaxRecords ||
            request.TimeZone is null || request.TimeZone.Length > 100 ||
            Math.Abs((request.Now - serverNow).TotalMinutes) > 5) Invalid();
        var context = new[] { request.FamilyId, request.MembershipId, request.HistoryId };
        if (context.Any(x => x == Guid.Empty) || context.Any(x => x is null) && context.Any(x => x is not null)) Invalid();
        if ((request.ChildId is null) != (request.ChildEpoch is null) ||
            request.ChildId == Guid.Empty || request.ChildEpoch == Guid.Empty ||
            request.ChildId is not null && (request.FamilyId is null || request.SchemaVersion != 3)) Invalid();
        TimeZoneInfo zone;
        try
        {
            // IANA IDs (including UTC) only; no server-local or Windows alias inference.
            if (request.TimeZone != "UTC" && !request.TimeZone.Contains('/')) Invalid();
            zone = TimeZoneInfo.FindSystemTimeZoneById(request.TimeZone);
        }
        catch (TimeZoneNotFoundException) { throw new ApiException(422, "invalid_input"); }
        catch (InvalidTimeZoneException) { throw new ApiException(422, "invalid_input"); }
        var date = TimeZoneInfo.ConvertTime(request.Now, zone).Date;
        // Schema 1 never resolves today's midnight; preserve its behavior in
        // zones that skip/duplicate that boundary. Only whole-day plans use it.
        var bounds = new SleepAiTimeBounds(LocalInstant(date.AddDays(-7), zone),
            request.SchemaVersion >= 2 ? LocalInstant(date, zone) : default,
            LocalInstant(date.AddDays(1), zone), request.SchemaVersion == 3
                ? LocalInstant(date.AddDays(1), zone) : LocalInstant(date.AddDays(1).AddHours(12), zone));
        if (request.SchemaVersion == 2 && request.PreviousEstimate is { } prior &&
            (prior.GeneratedAt < bounds.TodayStart || prior.GeneratedAt > request.Now ||
             !ValidWholeDayPeriods(prior.Periods, bounds))) Invalid();
        if (request.SchemaVersion == 3 && request.PreviousEstimate is { } previous &&
            (previous.GeneratedAt < bounds.TodayStart || previous.GeneratedAt > request.Now ||
             !ValidRemainingDayPeriods(previous.Periods, bounds.TodayStart, bounds, previous.GeneratedAt, true, out _))) Invalid();
        foreach (var record in request.Records)
        {
            if (record is null || record.Kind is not ("sleep" or "feed") || record.Start > request.Now ||
                record.End > request.Now || record.End < record.Start || record.Ongoing && record.End is not null) Invalid();
            if (record.Kind == "sleep")
            {
                if (record.FeedKind is not null || record.AmountMl is not null || record.End == record.Start || record.Ongoing != (record.End is null) ||
                    record.Start < bounds.HistoryStart.AddHours(-24) || record.End <= bounds.HistoryStart ||
                    (record.End ?? request.Now) - record.Start > TimeSpan.FromHours(24)) Invalid();
            }
            else if (record.Start < bounds.HistoryStart || record.FeedKind is not ("formula" or "expressed" or "breast") ||
                     record.AmountMl is < 0 or > 2000 || record.FeedKind == "breast" && record.AmountMl is not null ||
                     record.FeedKind is "formula" or "expressed" && record.AmountMl is null ||
                     (record.End ?? (record.Ongoing ? request.Now : record.Start)) - record.Start > TimeSpan.FromHours(24)) Invalid();
        }
        // Legacy clients retain their strict contract. Whole-day requests pass
        // overlapping manual records unchanged so only the model interprets them.
        if (request.SchemaVersion == 1)
        {
            var sleep = request.Records.Where(x => x.Kind == "sleep").OrderBy(x => x.Start).ToArray();
            for (var i = 1; i < sleep.Length; i++)
                if (sleep[i].Start < (sleep[i - 1].End ?? request.Now)) Invalid();
        }
        return bounds;
    }

    public static bool TryReadOutput(string? json, SleepPredictionRequest request, SleepAiTimeBounds bounds, out SleepPredictionModelOutput? output)
        => TryReadOutput(json, request, bounds, out output, out _);

    public static bool TryReadOutput(string? json, SleepPredictionRequest request, SleepAiTimeBounds bounds,
        out SleepPredictionModelOutput? output, out SleepAiOutputFailure? failure)
    {
        output = null;
        failure = null;
        if (json is null) return Reject(out failure, "response_missing");
        if (json.Length > 16 * 1024) return Reject(out failure, "response_too_large");
        try { output = JsonSerializer.Deserialize<SleepPredictionModelOutput>(json, SleepAiJson.Options); }
        catch (JsonException error)
        {
            // Inspect syntax only after the original strict deserializer rejects it.
            // Never retain exception messages, paths or input-derived values.
            try
            {
                using var document = JsonDocument.Parse(json, new JsonDocumentOptions { MaxDepth = SleepAiJson.Options.MaxDepth });
                failure = new("invalid_schema") { SchemaField = SchemaFailureField(document.RootElement, error.Path) };
                return false;
            }
            catch (JsonException) { return Reject(out failure, "invalid_json"); }
        }
        if (output is null) return Reject(out failure, "output_missing");
        if (output.Periods is null) return Reject(out failure, "periods_missing");
        if (output.Status is not ("ready" or "insufficient_data")) return Reject(out failure, "invalid_status");
        if (output.Periods.Length > (request.SchemaVersion >= 2 ? MaxWholeDayPeriods : MaxPeriods))
            return Reject(out failure, "too_many_periods");
        if (output.Status == "insufficient_data")
            return output.Periods.Length == 0 || Reject(out failure, "insufficient_data_with_periods");
        if (request.SchemaVersion == 2) return ValidWholeDayOutput(output.Periods, request, bounds, out failure);
        if (request.SchemaVersion == 3)
            return ValidRemainingDayPeriods(output.Periods, request.Now, bounds,
                request.Records.Any(record => record.Kind == "sleep" && record.Ongoing) ? request.Now : null, false, out failure);
        if (output.Periods.Length == 0) return Reject(out failure, "empty_periods");
        if (request.Records.Any(x => x.Kind == "sleep" && x.Ongoing)) return Reject(out failure, "ongoing_sleep_unsupported");
        DateTimeOffset? previousEnd = null;
        for (var index = 0; index < output.Periods.Length; index++)
        {
            var period = output.Periods[index];
            if (period is null) return Reject(out failure, "period_missing", index);
            if (period.SootheStart is null || period.SootheEnd is null) return Reject(out failure, "settling_missing", index);
            if (period.SootheStart < request.Now) return Reject(out failure, "settling_before_now", index);
            if (period.SootheEnd <= period.SootheStart) return Reject(out failure, "settling_order", index);
            if (period.SootheEnd > period.SleepStart) return Reject(out failure, "settling_after_sleep", index);
            if (period.SleepStart >= period.SleepEnd) return Reject(out failure, "sleep_order", index);
            if (period.SleepStart >= bounds.TodayEnd || period.SleepEnd > bounds.SleepEndLimit)
                return Reject(out failure, "sleep_bounds", index);
            if (period.SootheStart < previousEnd) return Reject(out failure, "settling_overlap", index);
            if (request.Records.Where(x => x.Kind == "sleep").Any(x =>
                period.SootheStart < (x.End ?? request.Now) && period.SleepEnd > x.Start))
                return Reject(out failure, "recorded_sleep_overlap", index);
            previousEnd = period.SleepEnd;
        }
        return true;
    }

    // Predictions are a separate layer over authoritative stored observations.
    // This path deliberately never requires the model to reproduce a recorded
    // interval, reconcile it into a new fact, or invent past settling advice.
    private static bool ValidRemainingDayPeriods(SleepPredictionPeriod[]? periods, DateTimeOffset earliest,
        SleepAiTimeBounds bounds, DateTimeOffset? ongoingAt, bool previousEstimate, out SleepAiOutputFailure? failure)
    {
        failure = null;
        if (periods is null) return Reject(out failure, "periods_missing");
        if (periods.Length > MaxWholeDayPeriods) return Reject(out failure, "too_many_periods");
        DateTimeOffset? previousEnd = null;
        for (var index = 0; index < periods.Length; index++)
        {
            var period = periods[index];
            if (period is null) return Reject(out failure, "period_missing", index);
            if (Minute(period.SleepStart) < Minute(earliest) || period.SleepStart >= bounds.TodayEnd ||
                period.SleepEnd > bounds.SleepEndLimit || period.SleepEnd <= earliest)
                return Reject(out failure, "sleep_bounds", index);
            if (period.SleepStart >= period.SleepEnd) return Reject(out failure, "sleep_order", index);
            if (period.SleepEnd - period.SleepStart > TimeSpan.FromHours(24)) return Reject(out failure, "sleep_duration", index);
            if (period.SleepStart < previousEnd) return Reject(out failure, "period_overlap", index);
            if ((period.SootheStart is null) != (period.SootheEnd is null))
                return Reject(out failure, "settling_incomplete", index);
            if (period.SootheStart is { } soothe)
            {
                if (Minute(soothe) < Minute(earliest)) return Reject(out failure, "settling_before_now", index);
                if (soothe >= period.SootheEnd) return Reject(out failure, "settling_order", index);
                if (period.SootheEnd > period.SleepStart) return Reject(out failure, "settling_after_sleep", index);
                if (soothe < period.SleepStart.AddHours(-4)) return Reject(out failure, "settling_too_early", index);
                if (soothe < previousEnd) return Reject(out failure, "settling_overlap", index);
            }
            else if (index != 0 || ongoingAt is null ||
                // Prior estimates have a completion timestamp, not their request
                // time. They are bounded untrusted context; only a current output
                // must anchor its ongoing remainder to the exact current minute.
                (previousEstimate
                    ? period.SleepStart > ongoingAt
                    : !SameMinute(period.SleepStart, ongoingAt.Value)))
                return Reject(out failure, "predicted_sleep_missing_settling", index);
            previousEnd = period.SleepEnd;
        }
        return true;
    }

    private static bool ValidWholeDayPeriods(SleepPredictionPeriod[]? periods, SleepAiTimeBounds bounds)
        => ValidWholeDayPeriods(periods, bounds, out _);

    private static bool ValidWholeDayPeriods(SleepPredictionPeriod[]? periods, SleepAiTimeBounds bounds,
        out SleepAiOutputFailure? failure)
    {
        failure = null;
        if (periods is null) return Reject(out failure, "periods_missing");
        if (periods.Length == 0) return Reject(out failure, "empty_periods");
        if (periods.Length > MaxWholeDayPeriods) return Reject(out failure, "too_many_periods");
        DateTimeOffset? previousEnd = null;
        for (var index = 0; index < periods.Length; index++)
        {
            var period = periods[index];
            if (period is null) return Reject(out failure, "period_missing", index);
            if (period.SleepStart < bounds.TodayStart.AddHours(-24) || period.SleepStart >= bounds.TodayEnd ||
                period.SleepEnd <= bounds.TodayStart) return Reject(out failure, "sleep_bounds", index);
            if (period.SleepStart >= period.SleepEnd) return Reject(out failure, "sleep_order", index);
            if (period.SleepEnd > bounds.SleepEndLimit) return Reject(out failure, "sleep_bounds", index);
            if (period.SleepEnd - period.SleepStart > TimeSpan.FromHours(24)) return Reject(out failure, "sleep_duration", index);
            if (period.SleepStart < previousEnd) return Reject(out failure, "period_overlap", index);
            if ((period.SootheStart is null) != (period.SootheEnd is null)) return Reject(out failure, "settling_incomplete", index);
            if (period.SootheStart is { } soothe)
            {
                if (soothe >= period.SootheEnd) return Reject(out failure, "settling_order", index);
                if (period.SootheEnd > period.SleepStart) return Reject(out failure, "settling_after_sleep", index);
                if (soothe < period.SleepStart.AddHours(-4)) return Reject(out failure, "settling_too_early", index);
                if (soothe < previousEnd) return Reject(out failure, "settling_overlap", index);
            }
            previousEnd = period.SleepEnd;
        }
        return true;
    }

    private static bool ValidWholeDayOutput(SleepPredictionPeriod[] periods, SleepPredictionRequest request, SleepAiTimeBounds bounds,
        out SleepAiOutputFailure? failure)
    {
        if (!ValidWholeDayPeriods(periods, bounds, out failure)) return false;
        var sleep = request.Records.Where(record => record.Kind == "sleep").ToArray();
        // Classify evidence only: never merge, trim, deduplicate or choose a
        // recorded boundary locally. Index identity keeps duplicate occurrences.
        var uncertain = sleep.Select((record, index) => sleep.Where((_, other) => other != index).Any(other =>
            record.Start < (other.End ?? request.Now) && other.Start < (record.End ?? request.Now))).ToArray();
        var isolated = sleep.Where((_, index) => !uncertain[index]).ToArray();
        var conflicting = sleep.Where((_, index) => uncertain[index]).ToArray();
        var matched = new HashSet<SleepPredictionRecord>();
        for (var index = 0; index < periods.Length; index++)
        {
            var period = periods[index];
            var matches = isolated.Where(record => SameMinute(record.Start, period.SleepStart) &&
                (record.Ongoing ? period.SleepEnd > request.Now : record.End is { } end && SameMinute(end, period.SleepEnd))).ToArray();
            // Two distinct observations in one minute bucket must not be silently
            // collapsed into one record. Identical occurrences remain compatible.
            if (matches.Select(record => (record.Start, record.End, record.Ongoing)).Distinct().Skip(1).Any())
                return Reject(out failure, "recorded_sleep_ambiguous", index);
            var anchor = matches.FirstOrDefault();
            if (anchor is not null && !matched.Add(anchor))
                return Reject(out failure, "recorded_sleep_ambiguous", index);
            // A model's reconciliation is an estimate, not a new recorded fact.
            // It may omit unusable conflict evidence; only already-started,
            // intersecting evidence permits no retrospective settling advice.
            var conflictAnchor = anchor is null && period.SleepStart <= request.Now && conflicting.Any(record =>
                period.SleepStart < (record.End ?? request.Now) && period.SleepEnd > record.Start);
            if (anchor is not null || conflictAnchor)
            {
                if (period.SootheStart is not null) return Reject(out failure, "recorded_sleep_has_settling", index);
            }
            else if (period.SootheStart is null) return Reject(out failure, "predicted_sleep_missing_settling", index);
            var start = period.SootheStart ?? period.SleepStart;
            if (isolated.Any(record => !ReferenceEquals(record, anchor) &&
                Minute(start) < Minute(record.End ?? request.Now) && Minute(period.SleepEnd) > Minute(record.Start)))
                return Reject(out failure, "recorded_sleep_overlap", index);
        }
        // Unambiguous observed sleep matches to the minute; neither the original
        // timestamps nor the AI output are rewritten. Conflicting inputs are left
        // for the model to judge, never required as contradictory exact anchors.
        return isolated.Where(record => record.End is null || record.End > bounds.TodayStart)
            .All(record => periods.Any(period => SameMinute(period.SleepStart, record.Start) &&
                (record.Ongoing ? period.SleepEnd > request.Now : record.End is { } end && SameMinute(period.SleepEnd, end)))) ||
            Reject(out failure, "recorded_sleep_missing");
    }

    private static long Minute(DateTimeOffset time) => time.UtcTicks / TimeSpan.TicksPerMinute;
    private static bool SameMinute(DateTimeOffset left, DateTimeOffset right) => Minute(left) == Minute(right);

    private static string SchemaFailureField(JsonElement root, string? exceptionPath)
    {
        // Inspect only the bounded known schema. Do not copy an unrecognized key
        // from JsonException.Path (the model could put private text in a key).
        if (root.ValueKind != JsonValueKind.Object) return "$";
        foreach (var key in new[] { "status", "periods" })
            if (!root.TryGetProperty(key, out _)) return $"$.{key}";
        var seen = new HashSet<string>(StringComparer.Ordinal);
        foreach (var property in root.EnumerateObject())
        {
            if (property.Name is not ("status" or "periods")) return "$";
            if (!seen.Add(property.Name)) return $"$.{property.Name}";
        }
        if (root.GetProperty("status").ValueKind is not (JsonValueKind.String or JsonValueKind.Null)) return "$.status";
        var periods = root.GetProperty("periods");
        if (periods.ValueKind is not (JsonValueKind.Array or JsonValueKind.Null)) return "$.periods";
        if (periods.ValueKind == JsonValueKind.Array)
        {
            var index = 0;
            foreach (var period in periods.EnumerateArray())
            {
                if (index >= MaxWholeDayPeriods) return "$.periods";
                var prefix = $"$.periods[{index++}]";
                if (period.ValueKind == JsonValueKind.Null) continue;
                if (period.ValueKind != JsonValueKind.Object) return prefix;
                foreach (var key in new[] { "sleepStart", "sleepEnd", "sootheStart", "sootheEnd" })
                    if (!period.TryGetProperty(key, out _)) return $"{prefix}.{key}";
                seen.Clear();
                foreach (var property in period.EnumerateObject())
                {
                    if (property.Name is not ("sleepStart" or "sleepEnd" or "sootheStart" or "sootheEnd")) return prefix;
                    if (!seen.Add(property.Name)) return $"{prefix}.{property.Name}";
                }
            }
        }
        return exceptionPath is not null && Regex.IsMatch(exceptionPath,
            @"^\$\.(status|periods(\[(0|[1-9]|1[0-9]|2[0-3])\](\.(sleepStart|sleepEnd|sootheStart|sootheEnd))?)?)$",
            RegexOptions.CultureInvariant) ? exceptionPath : "$";
    }

    private static bool Reject(out SleepAiOutputFailure? failure, string reason, int? periodIndex = null)
    {
        failure = new(reason, periodIndex);
        return false;
    }

    private static DateTimeOffset LocalInstant(DateTime value, TimeZoneInfo zone)
    {
        // Rare skipped/ambiguous local midnights cannot be safely guessed.
        if (zone.IsInvalidTime(value) || zone.IsAmbiguousTime(value)) Invalid();
        return new DateTimeOffset(value, zone.GetUtcOffset(value));
    }
    [System.Diagnostics.CodeAnalysis.DoesNotReturn]
    private static void Invalid() => throw new ApiException(422, "invalid_input");
}
