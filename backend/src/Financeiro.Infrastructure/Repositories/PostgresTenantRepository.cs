using Financeiro.Domain.Entities;
using Financeiro.Domain.Interfaces;
using Financeiro.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Financeiro.Infrastructure.Repositories;

public class PostgresTenantRepository : ITenantRepository
{
    private readonly FinanceiroDbContext _db;

    public PostgresTenantRepository(FinanceiroDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<Tenant>> GetAllAsync(CancellationToken ct = default) =>
        await _db.Tenants
            .OrderBy(t => t.Name)
            .ToListAsync(ct);

    public async Task<Tenant?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        await _db.Tenants.FirstOrDefaultAsync(t => t.Id == id, ct);

    public async Task<Tenant?> GetBySlugAsync(string slug, CancellationToken ct = default) =>
        await _db.Tenants.FirstOrDefaultAsync(t => t.Slug == slug, ct);

    public async Task<Tenant> CreateAsync(Tenant tenant, CancellationToken ct = default)
    {
        _db.Tenants.Add(tenant);
        await _db.SaveChangesAsync(ct);
        return tenant;
    }

    public async Task<Tenant> UpdateAsync(Tenant tenant, CancellationToken ct = default)
    {
        _db.Tenants.Update(tenant);
        await _db.SaveChangesAsync(ct);
        return tenant;
    }
}
