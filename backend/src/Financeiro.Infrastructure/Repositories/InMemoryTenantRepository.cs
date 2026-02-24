using Financeiro.Domain.Entities;
using Financeiro.Domain.Interfaces;

namespace Financeiro.Infrastructure.Repositories;

public class InMemoryTenantRepository : ITenantRepository
{
    private static readonly List<Tenant> _tenants = new();

    public Task<IEnumerable<Tenant>> GetAllAsync(CancellationToken ct = default) =>
        Task.FromResult(_tenants.AsEnumerable());

    public Task<Tenant?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        Task.FromResult(_tenants.FirstOrDefault(t => t.Id == id));

    public Task<Tenant?> GetBySlugAsync(string slug, CancellationToken ct = default) =>
        Task.FromResult(_tenants.FirstOrDefault(t => t.Slug == slug));

    public Task<Tenant> CreateAsync(Tenant tenant, CancellationToken ct = default)
    {
        _tenants.Add(tenant);
        return Task.FromResult(tenant);
    }

    public Task<Tenant> UpdateAsync(Tenant tenant, CancellationToken ct = default) =>
        Task.FromResult(tenant);
}
