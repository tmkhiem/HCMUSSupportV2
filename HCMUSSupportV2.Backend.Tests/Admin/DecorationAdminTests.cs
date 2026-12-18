using System.Net;
using HCMUSSupportV2.Backend.Modules.Admin.Decorations;
using HCMUSSupportV2.Backend.Modules.Identity.Authorization;
using HCMUSSupportV2.Backend.Modules.Platform.SiteSettings;
using HCMUSSupportV2.Backend.Tests.Identity;
using HCMUSSupportV2.Backend.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;
using static HCMUSSupportV2.Backend.Tests.Admin.AdminTestSupport;

namespace HCMUSSupportV2.Backend.Tests.Admin;

[Collection(PostgresCollection.Name)]
public class DecorationAdminTests(PostgresFixture database) : IAsyncLifetime
{
    private readonly TestApiFactory _factory = new(database, configureServices: s => TestControllers.Add(s));

    public async Task InitializeAsync()
    {
        _ = _factory.Server;
        // The setting is site-wide: start every test from "never set".
        await _factory.WithDbAsync(db => db.Set<SiteSetting>().Where(s => s.Key == DecorationController.SettingKey).ExecuteDeleteAsync());
    }

    public async Task DisposeAsync() => await _factory.DisposeAsync();

    [Fact]
    public async Task Anyone_reads_the_mode_and_it_defaults_to_auto()
    {
        var anonymous = _factory.CreateSessionClient();
        var res = await anonymous.GetAsync("/api/site/decoration");
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        var body = await res.ReadAsync();
        Assert.Equal("auto", body.GetProperty("mode").GetString());
    }

    [Fact]
    public async Task Only_admins_change_it()
    {
        var editor = await _factory.SignInNewAsync(Roles.Editor);
        var employee = await _factory.SignInNewAsync();
        foreach (var s in new[] { editor, employee })
            Assert.Equal(HttpStatusCode.Forbidden, (await s.SendAsync(HttpMethod.Put, "/api/admin/decoration", new { mode = "tet" })).StatusCode);

        var anonymous = _factory.CreateSessionClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.PutAsync("/api/admin/decoration", null)).StatusCode);
    }

    [Fact]
    public async Task Admin_sets_a_theme_everyone_sees_it_and_the_change_is_audited_once()
    {
        var admin = await _factory.SignInNewAsync(Roles.Admin);

        var put = await admin.SendAsync(HttpMethod.Put, "/api/admin/decoration", new { mode = "  Trung-Thu " });
        Assert.Equal(HttpStatusCode.OK, put.StatusCode);
        Assert.Equal("trung-thu", (await put.ReadAsync()).GetProperty("mode").GetString());

        var read = await (await _factory.CreateSessionClient().GetAsync("/api/site/decoration")).ReadAsync();
        Assert.Equal("trung-thu", read.GetProperty("mode").GetString());

        var row = await _factory.WithDbAsync(db => db.Set<SiteSetting>().AsNoTracking().SingleAsync(s => s.Key == DecorationController.SettingKey));
        Assert.Equal(admin.Code, row.UpdatedBy);

        // Saving the same value again is not a change.
        Assert.Equal(HttpStatusCode.OK, (await admin.SendAsync(HttpMethod.Put, "/api/admin/decoration", new { mode = "trung-thu" })).StatusCode);
        var audit = (await _factory.AuditAsync(DecorationController.ChangedAction)).Where(a => a.ActorCode == admin.Code).ToList();
        Assert.Single(audit);

        Assert.Equal(HttpStatusCode.OK, (await admin.SendAsync(HttpMethod.Put, "/api/admin/decoration", new { mode = "off" })).StatusCode);
        Assert.Equal("off", (await (await _factory.CreateSessionClient().GetAsync("/api/site/decoration")).ReadAsync()).GetProperty("mode").GetString());
    }

    [Theory]
    [InlineData("")]
    [InlineData("../etc")]
    [InlineData("tết")]
    [InlineData("a b")]
    public async Task Malformed_modes_are_rejected(string mode)
    {
        var admin = await _factory.SignInNewAsync(Roles.Admin);
        Assert.Equal(HttpStatusCode.BadRequest, (await admin.SendAsync(HttpMethod.Put, "/api/admin/decoration", new { mode })).StatusCode);
    }
}
