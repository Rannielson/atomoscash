using Financeiro.Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace Financeiro.API.Controllers;

[ApiController]
[Route("api/super-admin/tenants")]
public class SuperAdminTenantsController : ControllerBase
{
    private readonly TenantService _tenantService;

    public SuperAdminTenantsController(TenantService tenantService)
    {
        _tenantService = tenantService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var tenants = await _tenantService.GetAllAsync(ct);
        return Ok(tenants);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id, CancellationToken ct)
    {
        var tenant = await _tenantService.GetByIdAsync(id, ct);
        if (tenant is null)
            return NotFound();
        return Ok(tenant);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateTenantDto dto, CancellationToken ct)
    {
        var tenant = await _tenantService.CreateAsync(dto, ct);
        return CreatedAtAction(nameof(GetById), new { id = tenant.Id }, tenant);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateTenantDto dto, CancellationToken ct)
    {
        try
        {
            var tenant = await _tenantService.UpdateAsync(id, dto, ct);
            return Ok(tenant);
        }
        catch (InvalidOperationException)
        {
            return NotFound();
        }
    }
}
