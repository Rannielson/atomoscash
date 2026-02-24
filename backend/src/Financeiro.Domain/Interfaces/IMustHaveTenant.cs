namespace Financeiro.Domain.Interfaces;

/// <summary>
/// Marca entidades que pertencem a um tenant específico (multi-tenancy).
/// </summary>
public interface IMustHaveTenant
{
    Guid TenantId { get; set; }
}
