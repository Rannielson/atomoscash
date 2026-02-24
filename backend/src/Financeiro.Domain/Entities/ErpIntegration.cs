namespace Financeiro.Domain.Entities;

public enum ErpProvider
{
    Hinova,
    SGA,
    South
}

public enum ErpAuthType
{
    Bearer
}

public class ErpIntegration
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public ErpProvider Provider { get; set; }
    public string BaseUrl { get; set; } = string.Empty;
    public ErpAuthType AuthType { get; set; }
    public string BearerToken { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public DateTime? LastSyncAt { get; set; }
    public string? Settings { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
