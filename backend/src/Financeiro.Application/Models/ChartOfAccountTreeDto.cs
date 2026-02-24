using Financeiro.Domain.Entities;

namespace Financeiro.Application.Models;

/// <summary>
/// DTO para retorno do plano de contas em formato de árvore.
/// </summary>
public class ChartOfAccountTreeDto
{
    public Guid Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public AccountType Type { get; set; }
    public bool IsReducerAccount { get; set; }
    public Guid? ParentAccountId { get; set; }
    public bool IsActive { get; set; }
    public List<ChartOfAccountTreeDto> SubAccounts { get; set; } = new();
}
