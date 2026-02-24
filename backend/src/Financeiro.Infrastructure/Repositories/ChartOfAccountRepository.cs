using Financeiro.Domain.Entities;
using Financeiro.Domain.Interfaces;
using Financeiro.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Financeiro.Infrastructure.Repositories;

public class ChartOfAccountRepository : IChartOfAccountRepository
{
    private readonly FinanceiroDbContext _db;

    public ChartOfAccountRepository(FinanceiroDbContext db)
    {
        _db = db;
    }

    public async Task<ChartOfAccount?> GetByIdAsync(Guid id, Guid tenantId, bool includeChildren = false, CancellationToken ct = default)
    {
        var query = _db.ChartOfAccounts.Where(c => c.Id == id && c.TenantId == tenantId);
        return await (includeChildren ? query.Include(c => c.SubAccounts) : query).FirstOrDefaultAsync(ct);
    }

    public async Task<IReadOnlyList<ChartOfAccount>> GetByTenantAsync(Guid tenantId, bool activeOnly = true, CancellationToken ct = default)
    {
        var query = _db.ChartOfAccounts.Where(c => c.TenantId == tenantId);
        if (activeOnly)
            query = query.Where(c => c.IsActive);
        return await query.OrderBy(c => c.Code).ToListAsync(ct);
    }

    public async Task<ChartOfAccount?> GetByCodeAsync(string code, Guid tenantId, CancellationToken ct = default) =>
        await _db.ChartOfAccounts
            .FirstOrDefaultAsync(c => c.TenantId == tenantId && c.Code == code && c.IsActive, ct);

    public async Task<bool> HasActiveChildrenAsync(Guid parentId, Guid tenantId, CancellationToken ct = default) =>
        await _db.ChartOfAccounts
            .AnyAsync(c => c.ParentAccountId == parentId && c.TenantId == tenantId && c.IsActive, ct);

    public async Task<int> CountByParentAsync(Guid parentId, Guid tenantId, bool activeOnly = true, CancellationToken ct = default)
    {
        var query = _db.ChartOfAccounts.Where(c => c.ParentAccountId == parentId && c.TenantId == tenantId);
        if (activeOnly)
            query = query.Where(c => c.IsActive);
        return await query.CountAsync(ct);
    }

    public async Task<ChartOfAccount> AddAsync(ChartOfAccount entity, CancellationToken ct = default)
    {
        _db.ChartOfAccounts.Add(entity);
        await _db.SaveChangesAsync(ct);
        return entity;
    }

    public async Task AddRangeAsync(IEnumerable<ChartOfAccount> entities, CancellationToken ct = default)
    {
        _db.ChartOfAccounts.AddRange(entities);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<ChartOfAccount> UpdateAsync(ChartOfAccount entity, CancellationToken ct = default)
    {
        entity.UpdatedAt = DateTime.UtcNow;
        _db.ChartOfAccounts.Update(entity);
        await _db.SaveChangesAsync(ct);
        return entity;
    }
}
