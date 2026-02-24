using Financeiro.Domain.Entities;
using Financeiro.Domain.Interfaces;

namespace Financeiro.Application.Services;

public class TenantService
{
    private readonly ITenantRepository _tenantRepository;

    public TenantService(ITenantRepository tenantRepository)
    {
        _tenantRepository = tenantRepository;
    }

    public async Task<IEnumerable<Tenant>> GetAllAsync(CancellationToken ct = default) =>
        await _tenantRepository.GetAllAsync(ct);

    public async Task<Tenant?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        await _tenantRepository.GetByIdAsync(id, ct);

    public async Task<Tenant> CreateAsync(CreateTenantDto dto, CancellationToken ct = default)
    {
        var tenant = new Tenant
        {
            Id = Guid.NewGuid(),
            Name = dto.Name,
            Slug = dto.Slug,
            IsActive = dto.IsActive,
            CreatedAt = DateTime.UtcNow,
            Settings = dto.Settings
        };
        return await _tenantRepository.CreateAsync(tenant, ct);
    }

    public async Task<Tenant> UpdateAsync(Guid id, UpdateTenantDto dto, CancellationToken ct = default)
    {
        var tenant = await _tenantRepository.GetByIdAsync(id, ct)
            ?? throw new InvalidOperationException($"Tenant {id} not found");
        tenant.Name = dto.Name;
        tenant.Slug = dto.Slug;
        tenant.IsActive = dto.IsActive;
        tenant.UpdatedAt = DateTime.UtcNow;
        tenant.Settings = dto.Settings;
        return await _tenantRepository.UpdateAsync(tenant, ct);
    }
}

public record CreateTenantDto(string Name, string Slug, bool IsActive = true, string? Settings = null);
public record UpdateTenantDto(string Name, string Slug, bool IsActive, string? Settings = null);
