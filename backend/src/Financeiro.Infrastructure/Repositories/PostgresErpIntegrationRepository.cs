using Financeiro.Domain.Entities;
using Financeiro.Domain.Interfaces;
using Financeiro.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Financeiro.Infrastructure.Repositories;

public class PostgresErpIntegrationRepository : IErpIntegrationRepository
{
    private readonly FinanceiroDbContext _db;

    public PostgresErpIntegrationRepository(FinanceiroDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<ErpIntegration>> GetByTenantIdAsync(Guid tenantId, CancellationToken ct = default) =>
        await _db.ErpIntegrations
            .Where(i => i.TenantId == tenantId)
            .OrderBy(i => i.CreatedAt)
            .ToListAsync(ct);

    public async Task<ErpIntegration?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default) =>
        await _db.ErpIntegrations
            .FirstOrDefaultAsync(i => i.Id == id && i.TenantId == tenantId, ct);

    public async Task<ErpIntegration> CreateAsync(ErpIntegration integration, CancellationToken ct = default)
    {
        _db.ErpIntegrations.Add(integration);
        await _db.SaveChangesAsync(ct);
        return integration;
    }

    public async Task<ErpIntegration> UpdateAsync(ErpIntegration integration, CancellationToken ct = default)
    {
        _db.ErpIntegrations.Update(integration);
        await _db.SaveChangesAsync(ct);
        return integration;
    }

    public async Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        await _db.ErpIntegrations
            .Where(i => i.Id == id && i.TenantId == tenantId)
            .ExecuteDeleteAsync(ct);
    }
}
