using Financeiro.Domain.Interfaces;

namespace Financeiro.Domain.Entities;

/// <summary>
/// Plano de Contas - estrutura hierárquica de contas contábeis.
/// Código no formato árvore: 1, 1.1, 1.1.1, etc.
/// </summary>
public class ChartOfAccount : BaseAuditableEntity, IMustHaveTenant
{
    /// <summary>Código hierárquico (ex: "1", "1.1", "1.1.1").</summary>
    public string Code { get; set; } = string.Empty;

    /// <summary>Nome da conta.</summary>
    public string Name { get; set; } = string.Empty;

    /// <summary>Tipo: Receita ou Despesa.</summary>
    public AccountType Type { get; set; }

    /// <summary>True para contas que reduzem o saldo do grupo (ex: Franquias Recebidas).</summary>
    public bool IsReducerAccount { get; set; }

    /// <summary>ID da conta pai (null para contas raiz).</summary>
    public Guid? ParentAccountId { get; set; }

    /// <summary>ID do tenant (multi-tenancy).</summary>
    public Guid TenantId { get; set; }

    // Navegação
    public ChartOfAccount? ParentAccount { get; set; }
    public ICollection<ChartOfAccount> SubAccounts { get; set; } = new List<ChartOfAccount>();
}
