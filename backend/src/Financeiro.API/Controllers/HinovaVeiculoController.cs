using System.Text.Json;
using Financeiro.Application.Services;
using Financeiro.Domain.Entities;
using Financeiro.Infrastructure.Erp;
using Microsoft.AspNetCore.Mvc;

namespace Financeiro.API.Controllers;

[ApiController]
[Route("api/tenants/{tenantId:guid}/hinova/veiculo")]
public class HinovaVeiculoController : ControllerBase
{
    private readonly ErpIntegrationService _erpService;

    public HinovaVeiculoController(ErpIntegrationService erpService)
    {
        _erpService = erpService;
    }

    /// <summary>
    /// Busca veículo na API Hinova por placa ou chassi.
    /// Usa a integração Hinova ativa do tenant.
    /// </summary>
    [HttpGet("buscar")]
    [ProducesResponseType(typeof(object[]), 200)]
    [ProducesResponseType(400)]
    [ProducesResponseType(404)]
    [ProducesResponseType(502)]
    public async Task<IActionResult> Buscar(
        [FromRoute] Guid tenantId,
        [FromQuery] string placaOuChassi,
        [FromQuery] string? buscarPor = null,
        CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(placaOuChassi))
            return BadRequest(new { error = "placaOuChassi é obrigatório" });

        var integrations = await _erpService.GetByTenantAsync(tenantId, ct);
        var hinova = integrations.FirstOrDefault(i =>
            i.IsActive && i.Provider == ErpProvider.Hinova && !string.IsNullOrEmpty(i.BearerToken));

        if (hinova is null)
            return NotFound(new { error = "Nenhuma integração Hinova ativa encontrada para o tenant. Configure em Ajustes > Integrações ERP." });

        var client = new HinovaErpClient(hinova.BaseUrl, hinova.BearerToken);

        var endpoint = $"veiculo/buscar/{Uri.EscapeDataString(placaOuChassi.Trim())}";
        if (!string.IsNullOrWhiteSpace(buscarPor) && new[] { "codigo", "placa", "chassi" }.Contains(buscarPor.ToLowerInvariant()))
            endpoint += $"?buscar_por={buscarPor}";

        try
        {
            var result = await client.GetAsync<JsonElement[]>(endpoint, ct);
            if (result is null || result.Length == 0)
                return Ok(Array.Empty<JsonElement>());
            return Ok(result);
        }
        catch (HttpRequestException ex)
        {
            return StatusCode(502, new { error = $"Falha ao consultar API Hinova: {ex.Message}" });
        }
        catch (TaskCanceledException)
        {
            return StatusCode(504, new { error = "Timeout ao consultar API Hinova" });
        }
    }
}
