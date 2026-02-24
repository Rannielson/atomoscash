using Financeiro.Domain.Entities;

namespace Financeiro.Domain.Interfaces;

public interface IChartOfAccountRepository
{
    Task<ChartOfAccount?> GetByIdAsync(Guid id, Guid tenantId, bool includeChildren = false, CancellationToken ct = default);
    Task<IReadOnlyList<ChartOfAccount>> GetByTenantAsync(Guid tenantId, bool activeOnly = true, CancellationToken ct = default);
    Task<ChartOfAccount?> GetByCodeAsync(string code, Guid tenantId, CancellationToken ct = default);
    Task<bool> HasActiveChildrenAsync(Guid parentId, Guid tenantId, CancellationToken ct = default);
    Task<int> CountByParentAsync(Guid parentId, Guid tenantId, bool activeOnly = true, CancellationToken ct = default);
    Task<ChartOfAccount> AddAsync(ChartOfAccount entity, CancellationToken ct = default);
    Task AddRangeAsync(IEnumerable<ChartOfAccount> entities, CancellationToken ct = default);
    Task<ChartOfAccount> UpdateAsync(ChartOfAccount entity, CancellationToken ct = default);
}
