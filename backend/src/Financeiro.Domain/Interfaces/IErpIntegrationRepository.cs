using Financeiro.Domain.Entities;

namespace Financeiro.Domain.Interfaces;

public interface IErpIntegrationRepository
{
    Task<IEnumerable<ErpIntegration>> GetByTenantIdAsync(Guid tenantId, CancellationToken ct = default);
    Task<ErpIntegration?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default);
    Task<ErpIntegration> CreateAsync(ErpIntegration integration, CancellationToken ct = default);
    Task<ErpIntegration> UpdateAsync(ErpIntegration integration, CancellationToken ct = default);
    Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default);
}
