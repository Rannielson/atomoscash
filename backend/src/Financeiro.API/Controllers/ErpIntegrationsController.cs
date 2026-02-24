using Financeiro.Application.Services;
using Financeiro.Domain.Entities;
using Microsoft.AspNetCore.Mvc;

namespace Financeiro.API.Controllers;

[ApiController]
[Route("api/tenants/{tenantId:guid}/erp-integrations")]
public class ErpIntegrationsController : ControllerBase
{
    private readonly ErpIntegrationService _erpService;

    public ErpIntegrationsController(ErpIntegrationService erpService)
    {
        _erpService = erpService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromRoute] Guid tenantId,
        CancellationToken ct)
    {
        var integrations = await _erpService.GetByTenantAsync(tenantId, ct);
        var response = integrations.Select(i => new ErpIntegrationResponse(i.Id, i.TenantId, i.Provider.ToString(), i.BaseUrl, i.IsActive, i.LastSyncAt, i.CreatedAt, i.Settings));
        return Ok(response);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid id,
        CancellationToken ct)
    {
        var integration = await _erpService.GetByIdAsync(id, tenantId, ct);
        if (integration is null)
            return NotFound();
        return Ok(new ErpIntegrationResponse(integration.Id, integration.TenantId, integration.Provider.ToString(), integration.BaseUrl, integration.IsActive, integration.LastSyncAt, integration.CreatedAt, integration.Settings));
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        [FromRoute] Guid tenantId,
        [FromBody] CreateErpIntegrationRequest dto,
        CancellationToken ct)
    {
        var provider = Enum.Parse<ErpProvider>(dto.Provider, true);
        var createDto = new Application.Services.CreateErpIntegrationDto(provider, dto.BaseUrl, dto.BearerToken, dto.IsActive, dto.Settings);
        var integration = await _erpService.CreateAsync(createDto, tenantId, ct);
        return CreatedAtAction(nameof(GetById), new { tenantId, id = integration.Id }, new ErpIntegrationResponse(integration.Id, integration.TenantId, integration.Provider.ToString(), integration.BaseUrl, integration.IsActive, integration.LastSyncAt, integration.CreatedAt, integration.Settings));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid id,
        [FromBody] UpdateErpIntegrationRequest dto,
        CancellationToken ct)
    {
        try
        {
            var updateDto = new Application.Services.UpdateErpIntegrationDto(dto.BaseUrl, dto.BearerToken, dto.IsActive, dto.Settings);
            var integration = await _erpService.UpdateAsync(id, updateDto, tenantId, ct);
            return Ok(new ErpIntegrationResponse(integration.Id, integration.TenantId, integration.Provider.ToString(), integration.BaseUrl, integration.IsActive, integration.LastSyncAt, integration.CreatedAt, integration.Settings));
        }
        catch (InvalidOperationException)
        {
            return NotFound();
        }
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid id,
        CancellationToken ct)
    {
        await _erpService.DeleteAsync(id, tenantId, ct);
        return NoContent();
    }
}

public record CreateErpIntegrationRequest(string Provider, string BaseUrl, string BearerToken, bool IsActive = true, string? Settings = null);
public record UpdateErpIntegrationRequest(string BaseUrl, string BearerToken, bool IsActive, string? Settings = null);
public record ErpIntegrationResponse(Guid Id, Guid TenantId, string Provider, string BaseUrl, bool IsActive, DateTime? LastSyncAt, DateTime CreatedAt, string? Settings = null);
