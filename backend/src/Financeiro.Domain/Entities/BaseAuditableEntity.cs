namespace Financeiro.Domain.Entities;

/// <summary>
/// Entidade base com campos de auditoria (CreatedAt, UpdatedAt, IsActive).
/// </summary>
public abstract class BaseAuditableEntity
{
    public Guid Id { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public bool IsActive { get; set; } = true;
}
