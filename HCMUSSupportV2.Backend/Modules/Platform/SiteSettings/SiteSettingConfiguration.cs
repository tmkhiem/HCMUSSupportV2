using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HCMUSSupportV2.Backend.Modules.Platform.SiteSettings;

public class SiteSettingConfiguration : IEntityTypeConfiguration<SiteSetting>
{
    public void Configure(EntityTypeBuilder<SiteSetting> b)
    {
        b.ToTable("site_settings");
        b.HasKey(x => x.Key);
        b.Property(x => x.Key).HasMaxLength(100);
        b.Property(x => x.Value).IsRequired().HasMaxLength(2000);
        b.Property(x => x.UpdatedAt).HasDefaultValueSql("now()");
        b.Property(x => x.UpdatedBy).HasMaxLength(50);
    }
}
