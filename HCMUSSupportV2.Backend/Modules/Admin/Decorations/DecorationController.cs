using System.Text.RegularExpressions;
using HCMUSSupportV2.Backend.Data;
using HCMUSSupportV2.Backend.Modules.Identity.Authentication;
using HCMUSSupportV2.Backend.Modules.Identity.Authorization;
using HCMUSSupportV2.Backend.Modules.Platform.Audit;
using HCMUSSupportV2.Backend.Modules.Platform.SiteSettings;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HCMUSSupportV2.Backend.Modules.Admin.Decorations;

/// <summary>
/// The site's seasonal decoration mode: <c>auto</c> (theme by calendar, the default), <c>off</c>, or a theme id
/// (a folder under <c>wwwroot/decorations/</c>) to show that theme regardless of the date.
/// </summary>
public record DecorationSettingDto(string Mode, DateTimeOffset? UpdatedAt);

public record UpdateDecorationRequest(string? Mode);

/// <summary>
/// Seasonal decorations (Tết, Trung thu, 20/11, tốt nghiệp…). The art and the theme list live in the SPA's
/// <c>decorations/</c> folder; the backend stores only the admin's choice.
/// </summary>
[ApiController]
public partial class DecorationController(AppDbContext db, IAuditLogger audit) : ControllerBase
{
    public const string SettingKey = "decoration.mode";
    public const string Auto = "auto";
    public const string Off = "off";
    public const string ChangedAction = "site.decoration_changed";

    /// <summary><c>auto</c>, <c>off</c> or a theme folder name: lowercase letters, digits and dashes.</summary>
    [GeneratedRegex("^[a-z0-9-]{1,50}$")]
    private static partial Regex ModePattern();

    /// <summary>The current mode. Anonymous: the sign-in page is decorated too, and the value is not sensitive.</summary>
    [HttpGet("api/site/decoration")]
    [AllowAnonymous]
    [ProducesResponseType<DecorationSettingDto>(StatusCodes.Status200OK)]
    public async Task<DecorationSettingDto> Get(CancellationToken ct)
    {
        var setting = await db.Set<SiteSetting>().AsNoTracking().FirstOrDefaultAsync(s => s.Key == SettingKey, ct);
        return new DecorationSettingDto(setting?.Value ?? Auto, setting?.UpdatedAt);
    }

    /// <summary>
    /// Sets the mode (admin). 400 when it is not <c>auto</c>, <c>off</c> or a well-formed theme id. A theme id the SPA
    /// does not know falls back to the calendar on the client. Audited when the value changes.
    /// </summary>
    [HttpPut("api/admin/decoration")]
    [Authorize(Policy = Policies.Admin)]
    [ProducesResponseType<DecorationSettingDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Update([FromBody] UpdateDecorationRequest request, CancellationToken ct)
    {
        var mode = request.Mode?.Trim().ToLowerInvariant() ?? "";
        if (!ModePattern().IsMatch(mode))
            return Problem(title: "Invalid mode", detail: "Chế độ trang trí không hợp lệ.", statusCode: StatusCodes.Status400BadRequest);

        var setting = await db.Set<SiteSetting>().FirstOrDefaultAsync(s => s.Key == SettingKey, ct);
        var before = setting?.Value ?? Auto;
        if (setting is null)
        {
            setting = new SiteSetting { Key = SettingKey };
            db.Add(setting);
        }
        setting.Value = mode;
        setting.UpdatedAt = DateTimeOffset.UtcNow;
        setting.UpdatedBy = IdentityClaims.CodeOf(User);
        await db.SaveChangesAsync(ct);

        if (before != mode)
            await audit.LogAsync(ChangedAction, "site_setting", SettingKey, new { from = before, to = mode }, ct);
        return Ok(new DecorationSettingDto(setting.Value, setting.UpdatedAt));
    }
}
