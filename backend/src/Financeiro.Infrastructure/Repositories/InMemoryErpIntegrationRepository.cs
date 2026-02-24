using Financeiro.Domain.Entities;
using Financeiro.Domain.Interfaces;

namespace Financeiro.Infrastructure.Repositories;

public class InMemoryErpIntegrationRepository : IErpIntegrationRepository
{
    private static readonly List<ErpIntegration> _integrations = new();

    public Task<IEnumerable<ErpIntegration>> GetByTenantIdAsync(Guid tenantId, CancellationToken ct = default) =>
        Task.FromResult(_integrations.Where(i => i.TenantId == tenantId).AsEnumerable());

    public Task<ErpIntegration?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default) =>
        Task.FromResult(_integrations.FirstOrDefault(i => i.Id == id && i.TenantId == tenantId));

    public Task<ErpIntegration> CreateAsync(ErpIntegration integration, CancellationToken ct = default)
    {
        _integrations.Add(integration);
        return Task.FromResult(integration);
    }

    public Task<ErpIntegration> UpdateAsync(ErpIntegration integration, CancellationToken ct = default)
    {
        var idx = _integrations.FindIndex(i => i.Id == integration.Id && i.TenantId == integration.TenantId);
        if (idx >= 0)
            _integrations[idx] = integration;
        return Task.FromResult(integration);
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        _integrations.RemoveAll(i => i.Id == id && i.TenantId == tenantId);
        return Task.CompletedTask;
    }
}
