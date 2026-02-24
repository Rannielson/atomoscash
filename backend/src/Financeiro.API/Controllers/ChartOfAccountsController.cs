using Financeiro.Application.Models;
using Financeiro.Application.Services;
using Financeiro.Domain.Entities;
using Microsoft.AspNetCore.Mvc;

namespace Financeiro.API.Controllers;

[ApiController]
[Route("api/tenants/{tenantId:guid}/chart-of-accounts")]
public class ChartOfAccountsController : ControllerBase
{
    private readonly ChartOfAccountService _service;
    private readonly ChartOfAccountSeederService _seeder;

    public ChartOfAccountsController(ChartOfAccountService service, ChartOfAccountSeederService seeder)
    {
        _service = service;
        _seeder = seeder;
    }

    /// <summary>
    /// Retorna o plano de contas em formato de árvore.
    /// </summary>
    [HttpGet("tree")]
    [ProducesResponseType(typeof(IReadOnlyList<ChartOfAccountTreeDto>), 200)]
    public async Task<IActionResult> GetTree(
        [FromRoute] Guid tenantId,
        [FromQuery] bool activeOnly = true,
        CancellationToken ct = default)
    {
        var tree = await _service.GetAsTreeAsync(tenantId, activeOnly, ct);
        return Ok(tree);
    }

    /// <summary>
    /// Gera o plano de contas padrão para o tenant (não persiste - apenas retorna a estrutura).
    /// Use este endpoint para preview ou em conjunto com um endpoint de inicialização que persista.
    /// </summary>
    [HttpGet("seed-preview")]
    [ProducesResponseType(typeof(IReadOnlyList<ChartOfAccountTreeDto>), 200)]
    public IActionResult GetSeedPreview([FromRoute] Guid tenantId)
    {
        var accounts = _seeder.GetDefaultChartOfAccounts(tenantId);
        var tree = ChartOfAccountService.BuildTreeStatic(accounts.ToList(), null);
        return Ok(tree);
    }

    /// <summary>
    /// Popula o plano de contas padrão para o tenant (novos clientes).
    /// </summary>
    [HttpPost("seed")]
    [ProducesResponseType(201)]
    [ProducesResponseType(400)]
    public async Task<IActionResult> Seed(
        [FromRoute] Guid tenantId,
        CancellationToken ct = default)
    {
        var (success, error) = await _service.SeedForTenantAsync(tenantId, ct);
        if (!success)
            return BadRequest(new { error });
        return CreatedAtAction(nameof(GetTree), new { tenantId }, null);
    }

    /// <summary>
    /// Cria uma nova conta no plano de contas.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(ChartOfAccountTreeDto), 201)]
    [ProducesResponseType(400)]
    public async Task<IActionResult> Create(
        [FromRoute] Guid tenantId,
        [FromBody] CreateChartOfAccountRequest dto,
        CancellationToken ct = default)
    {
        var accountType = (AccountType)dto.Type;
        var (result, error) = await _service.CreateAsync(
            dto.Code,
            dto.Name,
            accountType,
            dto.ParentAccountId,
            dto.IsReducerAccount,
            tenantId,
            ct);
        if (error != null)
            return BadRequest(new { error });
        return CreatedAtAction(nameof(GetTree), new { tenantId }, result);
    }

    /// <summary>
    /// Atualiza uma conta existente (nome, tipo, isReducer).
    /// </summary>
    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(ChartOfAccountTreeDto), 200)]
    [ProducesResponseType(400)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> Update(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid id,
        [FromBody] UpdateChartOfAccountRequest dto,
        CancellationToken ct = default)
    {
        var accountType = (AccountType)dto.Type;
        var (result, error) = await _service.UpdateAsync(id, dto.Name, accountType, dto.IsReducerAccount, tenantId, ct);
        if (error != null)
        {
            if (error.Contains("não encontrada"))
                return NotFound(new { error });
            return BadRequest(new { error });
        }
        return Ok(result);
    }

    /// <summary>
    /// Inativa uma conta (soft delete). Falha se houver contas filhas ativas.
    /// </summary>
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(204)]
    [ProducesResponseType(400)]
    public async Task<IActionResult> Inactivate(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid id,
        CancellationToken ct = default)
    {
        var (success, error) = await _service.InactivateAsync(id, tenantId, ct);
        if (!success)
            return BadRequest(new { error });
        return NoContent();
    }
}

public record CreateChartOfAccountRequest(string Code, string Name, int Type, Guid? ParentAccountId, bool IsReducerAccount = false);
public record UpdateChartOfAccountRequest(string Name, int Type, bool IsReducerAccount = false);
