using Financeiro.Application.Models;
using Financeiro.Domain.Entities;
using Financeiro.Domain.Interfaces;

namespace Financeiro.Application.Services;

public class ChartOfAccountService
{
    private readonly IChartOfAccountRepository _repository;
    private readonly ChartOfAccountSeederService _seeder;

    public ChartOfAccountService(IChartOfAccountRepository repository, ChartOfAccountSeederService seeder)
    {
        _repository = repository;
        _seeder = seeder;
    }

    /// <summary>
    /// Popula o plano de contas padrão para o tenant. Não adiciona se já existir contas.
    /// </summary>
    public async Task<(bool Success, string? Error)> SeedForTenantAsync(Guid tenantId, CancellationToken ct = default)
    {
        var existing = await _repository.GetByTenantAsync(tenantId, activeOnly: false, ct);
        if (existing.Count > 0)
            return (false, "O tenant já possui plano de contas. Use um tenant novo.");

        var accounts = _seeder.GetDefaultChartOfAccounts(tenantId);
        await _repository.AddRangeAsync(accounts, ct);
        return (true, null);
    }

    /// <summary>
    /// Retorna o plano de contas do tenant em formato de árvore.
    /// </summary>
    public async Task<IReadOnlyList<ChartOfAccountTreeDto>> GetAsTreeAsync(Guid tenantId, bool activeOnly = true, CancellationToken ct = default)
    {
        var flat = await _repository.GetByTenantAsync(tenantId, activeOnly, ct);
        return BuildTree(flat, parentId: null);
    }

    /// <summary>
    /// Constrói a árvore a partir de uma lista flat (para uso em seed preview, etc.).
    /// </summary>
    public static List<ChartOfAccountTreeDto> BuildTreeStatic(IReadOnlyList<ChartOfAccount> flat, Guid? parentId)
    {
        return flat
            .Where(c => c.ParentAccountId == parentId)
            .OrderBy(c => c.Code)
            .Select(c => new ChartOfAccountTreeDto
            {
                Id = c.Id,
                Code = c.Code,
                Name = c.Name,
                Type = c.Type,
                IsReducerAccount = c.IsReducerAccount,
                ParentAccountId = c.ParentAccountId,
                IsActive = c.IsActive,
                SubAccounts = BuildTreeStatic(flat, c.Id)
            })
            .ToList();
    }

    private static List<ChartOfAccountTreeDto> BuildTree(IReadOnlyList<ChartOfAccount> flat, Guid? parentId) =>
        BuildTreeStatic(flat, parentId);

    /// <summary>
    /// Soft Delete: define IsActive = false.
    /// Valida que não há contas filhas ativas.
    /// </summary>
    public async Task<(bool Success, string? Error)> InactivateAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        var account = await _repository.GetByIdAsync(id, tenantId, includeChildren: false, ct);
        if (account == null)
            return (false, "Conta não encontrada.");

        var hasActiveChildren = await _repository.HasActiveChildrenAsync(id, tenantId, ct);
        if (hasActiveChildren)
            return (false, "Não é possível inativar uma conta que possui contas filhas ativas. Inative as subcontas primeiro.");

        account.IsActive = false;
        account.UpdatedAt = DateTime.UtcNow;
        await _repository.UpdateAsync(account, ct);
        return (true, null);
    }

    /// <summary>
    /// Cria uma nova conta no plano de contas.
    /// </summary>
    public async Task<(ChartOfAccountTreeDto? Result, string? Error)> CreateAsync(
        string code,
        string name,
        AccountType type,
        Guid? parentAccountId,
        bool isReducerAccount,
        Guid tenantId,
        CancellationToken ct = default)
    {
        code = code?.Trim() ?? string.Empty;
        name = name?.Trim() ?? string.Empty;
        if (string.IsNullOrEmpty(code))
            return (null, "Código é obrigatório.");
        if (string.IsNullOrEmpty(name))
            return (null, "Nome é obrigatório.");

        var (valid, validationError) = await ValidateCodeHierarchyAsync(code, parentAccountId, tenantId, ct);
        if (!valid)
            return (null, validationError);

        var existing = await _repository.GetByCodeAsync(code, tenantId, ct);
        if (existing != null)
            return (null, $"Já existe uma conta ativa com o código {code}.");

        var entity = new ChartOfAccount
        {
            Id = Guid.NewGuid(),
            Code = code,
            Name = name,
            Type = type,
            IsReducerAccount = isReducerAccount,
            ParentAccountId = parentAccountId,
            TenantId = tenantId,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };
        var created = await _repository.AddAsync(entity, ct);
        var flat = await _repository.GetByTenantAsync(tenantId, activeOnly: false, ct);
        var tree = BuildTreeStatic(flat.ToList(), null);
        var dto = FindInTree(tree, created.Id);
        return (dto, null);
    }

    /// <summary>
    /// Atualiza uma conta existente (nome, tipo, isReducer).
    /// Código e hierarquia não podem ser alterados.
    /// </summary>
    public async Task<(ChartOfAccountTreeDto? Result, string? Error)> UpdateAsync(
        Guid id,
        string name,
        AccountType type,
        bool isReducerAccount,
        Guid tenantId,
        CancellationToken ct = default)
    {
        name = name?.Trim() ?? string.Empty;
        if (string.IsNullOrEmpty(name))
            return (null, "Nome é obrigatório.");

        var entity = await _repository.GetByIdAsync(id, tenantId, includeChildren: false, ct);
        if (entity == null)
            return (null, "Conta não encontrada.");

        entity.Name = name;
        entity.Type = type;
        entity.IsReducerAccount = isReducerAccount;
        entity.UpdatedAt = DateTime.UtcNow;
        await _repository.UpdateAsync(entity, ct);

        var flat = await _repository.GetByTenantAsync(tenantId, activeOnly: false, ct);
        var tree = BuildTreeStatic(flat.ToList(), null);
        var dto = FindInTree(tree, id);
        return (dto, null);
    }

    private static ChartOfAccountTreeDto? FindInTree(List<ChartOfAccountTreeDto> tree, Guid id)
    {
        foreach (var node in tree)
        {
            if (node.Id == id) return node;
            var found = FindInTree(node.SubAccounts, id);
            if (found != null) return found;
        }
        return null;
    }

    /// <summary>
    /// Valida se o código segue o padrão hierárquico (1, 1.1, 1.1.1) e se o pai existe.
    /// Para cadastrar 1.1.1, as contas 1 e 1.1 devem existir.
    /// </summary>
    public async Task<(bool Valid, string? Error)> ValidateCodeHierarchyAsync(string code, Guid? parentAccountId, Guid tenantId, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(code))
            return (false, "Código é obrigatório.");

        var parts = code.Split('.');
        foreach (var p in parts)
        {
            if (!int.TryParse(p, out _) || parts.Length > 3)
                return (false, "Código deve seguir o formato: 1, 1.1 ou 1.1.1 (até 3 níveis).");
        }

        if (parts.Length == 1)
        {
            if (parentAccountId.HasValue)
                return (false, "Conta raiz (nível 1) não pode ter conta pai.");
            return (true, null);
        }

        if (!parentAccountId.HasValue)
            return (false, "Contas de nível 2 e 3 devem ter uma conta pai.");

        var parent = await _repository.GetByIdAsync(parentAccountId.Value, tenantId, includeChildren: false, ct);
        if (parent == null)
            return (false, "Conta pai não encontrada.");

        var expectedParentCode = string.Join(".", parts.Take(parts.Length - 1));
        if (parent.Code != expectedParentCode)
            return (false, $"A conta pai deve ter o código {expectedParentCode}. Cadastre as etapas anteriores primeiro.");

        return (true, null);
    }
}
