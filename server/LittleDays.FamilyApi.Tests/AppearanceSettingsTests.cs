using Microsoft.Extensions.Configuration;

namespace LittleDays.FamilyApi.Tests;

public sealed class AppearanceSettingsTests
{
    private static AppearanceSettings Load(string? value)
    {
        var values = new Dictionary<string, string?>();
        if (value is not null) values["Appearance:SeasonalIcon"] = value;
        return AppearanceSettings.Load(new ConfigurationBuilder().AddInMemoryCollection(values).Build());
    }

    [Fact]
    public void NoSettingServesTheNormalIcon() => Assert.Null(Load(null).SeasonalIconOrNull);

    [Theory]
    [InlineData("christmas", "christmas")]
    [InlineData(" NewYear ", "newyear")]
    [InlineData("lunar", "lunar")]
    [InlineData("easter-2027", "easter-2027")]
    public void SeasonNamesAreServedLowerCase(string value, string expected) =>
        Assert.Equal(expected, Load(value).SeasonalIconOrNull);

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("christmas!")]
    [InlineData("a/b")]
    [InlineData("averyveryveryveryverylongseasonname")]
    public void MalformedValuesServeTheNormalIconInsteadOfFailingStartup(string value) =>
        Assert.Null(Load(value).SeasonalIconOrNull);
}
