using Financeiro.Domain.Entities;
using Financeiro.Domain.Interfaces;

namespace Financeiro.Application.Services;

public class ErpIntegrationService
{
    private readonly IErpIntegrationRepository _repository;

    public ErpIntegrationService(IErpIntegrationRepository repository)
    {
        _repository = repository;
    }

    public async Task<IEnumerable<ErpIntegration>> GetByTenantAsync(Guid tenantId, CancellationToken ct = default) =>
        await _repository.GetByTenantIdAsync(tenantId, ct);

    public async Task<ErpIntegration?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default) =>
        await _repository.GetByIdAsync(id, tenantId, ct);

    public async Task<ErpIntegration> CreateAsync(CreateErpIntegrationDto dto, Guid tenantId, CancellationToken ct = default)
    {
        var integration = new ErpIntegration
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            Provider = dto.Provider,
            BaseUrl = dto.BaseUrl,
            AuthType = ErpAuthType.Bearer,
            BearerToken = dto.BearerToken,
            IsActive = dto.IsActive,
            Settings = dto.Settings,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        return await _repository.CreateAsync(integration, ct);
    }

    public async Task<ErpIntegration> UpdateAsync(Guid id, UpdateErpIntegrationDto dto, Guid tenantId, CancellationToken ct = default)
    {
        var integration = await _repository.GetByIdAsync(id, tenantId, ct)
            ?? throw new InvalidOperationException($"ErpIntegration {id} not found");
        integration.BaseUrl = dto.BaseUrl;
        integration.BearerToken = dto.BearerToken;
        integration.IsActive = dto.IsActive;
        integration.Settings = dto.Settings;
        integration.UpdatedAt = DateTime.UtcNow;
        return await _repository.UpdateAsync(integration, ct);
    }

    public async Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default) =>
        await _repository.DeleteAsync(id, tenantId, ct);
}

public record CreateErpIntegrationDto(ErpProvider Provider, string BaseUrl, string BearerToken, bool IsActive = true, string? Settings = null);
public record UpdateErpIntegrationDto(string BaseUrl, string BearerToken, bool IsActive, string? Settings = null);
