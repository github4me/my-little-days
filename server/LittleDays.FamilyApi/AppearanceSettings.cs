using System.Text.RegularExpressions;

namespace LittleDays.FamilyApi;

// Chooses the seasonal app icon with the App Service setting Appearance__SeasonalIcon,
// for example "christmas", "newyear" or "lunar"; empty means the normal icon. The icons
// ship inside the app, which ignores names it does not have, so a new season needs an
// app release but no API change. A malformed value serves the normal icon instead of
// stopping the API from starting.
public sealed partial class AppearanceSettings
{
    public string SeasonalIcon { get; set; } = "";

    public string? SeasonalIconOrNull
    {
        get
        {
            var name = SeasonalIcon.Trim().ToLowerInvariant();
            return IconName().IsMatch(name) ? name : null;
        }
    }

    public static AppearanceSettings Load(IConfiguration configuration) =>
        configuration.GetSection("Appearance").Get<AppearanceSettings>() ?? new();

    [GeneratedRegex("^[a-z0-9-]{1,32}$")]
    private static partial Regex IconName();
}
