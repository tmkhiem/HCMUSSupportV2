namespace HCMUSSupportV2.Backend.Modules.Platform.SiteSettings;

/// <summary>
/// One site-wide setting an admin changes at runtime (key → text value). Keys are owned by the feature that reads them,
/// e.g. <c>decoration.mode</c> (Admin/Decorations).
/// </summary>
public class SiteSetting
{
    public string Key { get; set; } = "";
    public string Value { get; set; } = "";
    public DateTimeOffset UpdatedAt { get; set; }

    /// <summary>Employee code of the admin who last changed it.</summary>
    public string? UpdatedBy { get; set; }
}
