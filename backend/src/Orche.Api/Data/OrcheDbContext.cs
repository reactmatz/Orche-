using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Orche.Api.Data;

/// <summary>SQLite can't ORDER BY or compare DateTimeOffset, so store every one as UTC ticks (sortable).</summary>
sealed class DateTimeOffsetToTicksConverter() : ValueConverter<DateTimeOffset, long>(
    v => v.UtcTicks, v => new DateTimeOffset(v, TimeSpan.Zero));

public sealed class OrcheDbContext(DbContextOptions<OrcheDbContext> options) : DbContext(options)
{
    public DbSet<Target> Targets => Set<Target>();
    public DbSet<Scan> Scans => Set<Scan>();
    public DbSet<Asset> Assets => Set<Asset>();
    public DbSet<Finding> Findings => Set<Finding>();

    protected override void ConfigureConventions(ModelConfigurationBuilder b) =>
        b.Properties<DateTimeOffset>().HaveConversion<DateTimeOffsetToTicksConverter>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Target>(e =>
        {
            e.HasKey(x => x.Id);
            e.HasMany(x => x.Scans).WithOne().HasForeignKey(s => s.TargetId).OnDelete(DeleteBehavior.Cascade);
            // Assets/Findings are removed when their scan is (below); avoid a second cascade path.
            e.HasMany(x => x.Assets).WithOne().HasForeignKey(a => a.TargetId).OnDelete(DeleteBehavior.NoAction);
            e.HasMany(x => x.Findings).WithOne().HasForeignKey(f => f.TargetId).OnDelete(DeleteBehavior.NoAction);
        });
        b.Entity<Scan>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Status).HasConversion<string>();
            e.HasMany(x => x.Assets).WithOne().HasForeignKey(a => a.ScanId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<Asset>(e =>
        {
            e.HasKey(x => x.Id);
            // Same host can recur across scans in a target, but is unique within one scan.
            e.HasIndex(x => new { x.ScanId, x.Value }).IsUnique();
        });
        b.Entity<Finding>(e =>
        {
            e.HasKey(x => x.Id);
            e.HasOne<Scan>().WithMany().HasForeignKey(x => x.ScanId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(x => new { x.ScanId, x.Host, x.TemplateId });
        });
    }
}
