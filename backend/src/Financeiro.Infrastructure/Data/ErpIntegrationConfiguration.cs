using Financeiro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Financeiro.Infrastructure.Data;

public class ErpIntegrationConfiguration : IEntityTypeConfiguration<ErpIntegration>
{
    public void Configure(EntityTypeBuilder<ErpIntegration> builder)
    {
        builder.ToTable("erp_integrations");

        builder.HasKey(e => e.Id);

        builder.Property(e => e.Id)
            .HasColumnName("id");

        builder.Property(e => e.TenantId)
            .HasColumnName("tenant_id")
            .IsRequired();

        builder.Property(e => e.Provider)
            .HasColumnName("provider")
            .HasConversion<string>()
            .HasMaxLength(50)
            .IsRequired();

        builder.Property(e => e.BaseUrl)
            .HasColumnName("base_url")
            .HasMaxLength(500)
            .IsRequired();

        builder.Property(e => e.AuthType)
            .HasColumnName("auth_type")
            .HasConversion<string>()
            .HasMaxLength(20)
            .IsRequired();

        builder.Property(e => e.BearerToken)
            .HasColumnName("bearer_token")
            .HasMaxLength(2000)
            .IsRequired();

        builder.Property(e => e.IsActive)
            .HasColumnName("is_active")
            .HasDefaultValue(true)
            .IsRequired();

        builder.Property(e => e.LastSyncAt)
            .HasColumnName("last_sync_at");

        builder.Property(e => e.Settings)
            .HasColumnName("settings");

        builder.Property(e => e.CreatedAt)
            .HasColumnName("created_at")
            .IsRequired();

        builder.Property(e => e.UpdatedAt)
            .HasColumnName("updated_at")
            .IsRequired();

        builder.HasIndex(e => e.TenantId);
    }
}
