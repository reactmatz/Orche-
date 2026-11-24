using Microsoft.EntityFrameworkCore;

namespace Orche.Api.Data;

public sealed class OrcheDbContext(DbContextOptions<OrcheDbContext> options) : DbContext(options)
{
    public DbSet<Scan> Scans => Set<Scan>();
    public DbSet<Asset> Assets => Set<Asset>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Scan>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Status).HasConversion<string>();
            e.HasMany(x => x.Assets).WithOne().HasForeignKey(a => a.ScanId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<Asset>(e =>
        {
            e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.ScanId, x.Value }).IsUnique();
        });
    }
}
