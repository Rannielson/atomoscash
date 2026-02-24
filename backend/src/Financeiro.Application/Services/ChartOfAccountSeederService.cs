using Financeiro.Domain.Entities;

namespace Financeiro.Application.Services;

/// <summary>
/// Serviço que gera o plano de contas padrão para novos clientes (tenants).
/// Retorna as entidades instanciadas e prontas para persistência.
/// </summary>
public class ChartOfAccountSeederService
{
    /// <summary>
    /// Gera a lista de ChartOfAccount padrão para o tenant.
    /// A hierarquia é construída em memória com IDs pré-gerados para o auto-relacionamento.
    /// </summary>
    public IReadOnlyList<ChartOfAccount> GetDefaultChartOfAccounts(Guid tenantId)
    {
        var now = DateTime.UtcNow;
        var accounts = new List<ChartOfAccount>();

        // IDs pré-gerados para construir a árvore
        var ids = new Dictionary<string, Guid>();

        Guid GuidFor(string key)
        {
            if (!ids.TryGetValue(key, out var id))
            {
                id = Guid.NewGuid();
                ids[key] = id;
            }
            return id;
        }

        ChartOfAccount Create(string code, string name, AccountType type, string? parentKey, bool isReducer = false)
        {
            var id = Guid.NewGuid();
            ids[code] = id;
            return new ChartOfAccount
            {
                Id = id,
                Code = code,
                Name = name,
                Type = type,
                IsReducerAccount = isReducer,
                ParentAccountId = parentKey != null ? GuidFor(parentKey) : null,
                TenantId = tenantId,
                CreatedAt = now,
                IsActive = true
            };
        }

        // ========== GRUPO 1 - RECEITAS ==========
        var g1 = Create("1", "RECEITAS (ENTRADAS)", AccountType.Revenue, null);
        accounts.Add(g1);

        var g11 = Create("1.1", "Receitas de Mutualismo (Mensalidades)", AccountType.Revenue, "1");
        accounts.Add(g11);
        accounts.Add(Create("1.1.1", "Cotas de Rateio (Caminhão, Carro, Moto)", AccountType.Revenue, "1.1"));
        accounts.Add(Create("1.1.2", "Taxas de Administração", AccountType.Revenue, "1.1"));
        accounts.Add(Create("1.1.3", "Fundo de Reserva", AccountType.Revenue, "1.1"));

        var g12 = Create("1.2", "Receitas de Adesão", AccountType.Revenue, "1");
        accounts.Add(g12);
        accounts.Add(Create("1.2.1", "Taxas de Ativação / Cadastro", AccountType.Revenue, "1.2"));

        var g13 = Create("1.3", "Serviços Adicionais (Upsell)", AccountType.Revenue, "1");
        accounts.Add(g13);
        accounts.Add(Create("1.3.1", "Assistência 24h (Ex: Nacional)", AccountType.Revenue, "1.3"));
        accounts.Add(Create("1.3.2", "Proteção de Vidros / Faróis", AccountType.Revenue, "1.3"));
        accounts.Add(Create("1.3.3", "Mensalidade de Rastreamento (Fee de Monitoramento)", AccountType.Revenue, "1.3"));
        accounts.Add(Create("1.3.4", "Taxas de Instalação de Rastreador", AccountType.Revenue, "1.3"));

        var g14 = Create("1.4", "Receitas Financeiras", AccountType.Revenue, "1");
        accounts.Add(g14);
        accounts.Add(Create("1.4.1", "Juros e Multas de Boletos", AccountType.Revenue, "1.4"));

        // ========== GRUPO 2 - CUSTOS OPERACIONAIS ==========
        var g2 = Create("2", "CUSTOS OPERACIONAIS E SINISTROS)", AccountType.Expense, null);
        accounts.Add(g2);

        var g21 = Create("2.1", "Indenizações e Eventos", AccountType.Expense, "2");
        accounts.Add(g21);
        accounts.Add(Create("2.1.1", "Perda Total (Indenização Integral)", AccountType.Expense, "2.1"));
        accounts.Add(Create("2.1.2", "Furto e Roubo (Indenização Integral)", AccountType.Expense, "2.1"));
        accounts.Add(Create("2.1.3", "Terceiros (Danos Materiais/Pessoais)", AccountType.Expense, "2.1"));

        var g22 = Create("2.2", "Reparos e Oficinas", AccountType.Expense, "2");
        accounts.Add(g22);
        accounts.Add(Create("2.2.1", "Compra de Peças", AccountType.Expense, "2.2"));
        accounts.Add(Create("2.2.2", "Mão de Obra de Oficinas", AccountType.Expense, "2.2"));
        accounts.Add(Create("2.2.3", "(-) Franquias Recebidas", AccountType.Expense, "2.2", isReducer: true));

        var g23 = Create("2.3", "Logística de Assistência", AccountType.Expense, "2");
        accounts.Add(g23);
        accounts.Add(Create("2.3.1", "Serviços de Guincho / Reboque", AccountType.Expense, "2.3"));
        accounts.Add(Create("2.3.2", "Táxis e Carros Reserva", AccountType.Expense, "2.3"));
        accounts.Add(Create("2.3.3", "Hospedagem de Associados", AccountType.Expense, "2.3"));

        var g24 = Create("2.4", "Rastreamento e Monitoramento (Mitigação de Risco)", AccountType.Expense, "2");
        accounts.Add(g24);
        accounts.Add(Create("2.4.1", "Mensalidade de Plataforma de Rastreamento (SaaS)", AccountType.Expense, "2.4"));
        accounts.Add(Create("2.4.2", "Chips de Dados (M2M / Conectividade)", AccountType.Expense, "2.4"));
        accounts.Add(Create("2.4.3", "Compra de Equipamentos (Hardware/Rastreadores)", AccountType.Expense, "2.4"));
        accounts.Add(Create("2.4.4", "Serviços de Instalação / Desinstalação (Prestadores)", AccountType.Expense, "2.4"));
        accounts.Add(Create("2.4.5", "Custos de Recuperação de Veículos (Equipes de Pronta Resposta)", AccountType.Expense, "2.4"));
        accounts.Add(Create("2.4.6", "Fretes e Logística (Envio de Equipamentos)", AccountType.Expense, "2.4"));

        // ========== GRUPO 3 - DESPESAS ADMINISTRATIVAS ==========
        var g3 = Create("3", "DESPESAS ADMINISTRATIVAS (BACKOFFICE)", AccountType.Expense, null);
        accounts.Add(g3);

        var g31 = Create("3.1", "Departamento Pessoal", AccountType.Expense, "3");
        accounts.Add(g31);
        accounts.Add(Create("3.1.1", "Salários e Pró-labore", AccountType.Expense, "3.1"));
        accounts.Add(Create("3.1.2", "Encargos Sociais (FGTS, INSS)", AccountType.Expense, "3.1"));
        accounts.Add(Create("3.1.3", "Benefícios (Vale Refeição, VT, Plano de Saúde)", AccountType.Expense, "3.1"));

        var g32 = Create("3.2", "Infraestrutura e Operação", AccountType.Expense, "3");
        accounts.Add(g32);
        accounts.Add(Create("3.2.1", "Aluguel e Condomínio", AccountType.Expense, "3.2"));
        accounts.Add(Create("3.2.2", "Energia, Água e Internet", AccountType.Expense, "3.2"));
        accounts.Add(Create("3.2.3", "Limpeza, Conservação e Suprimentos", AccountType.Expense, "3.2"));

        var g33 = Create("3.3", "Tecnologia e Softwares", AccountType.Expense, "3");
        accounts.Add(g33);
        accounts.Add(Create("3.3.1", "Mensalidade ERP (SGA / South)", AccountType.Expense, "3.3"));
        accounts.Add(Create("3.3.2", "Plataforma Átomos", AccountType.Expense, "3.3"));
        accounts.Add(Create("3.3.3", "Licenças de Software", AccountType.Expense, "3.3"));

        // ========== GRUPO 4 - DESPESAS COMERCIAIS ==========
        var g4 = Create("4", "DESPESAS COMERCIAIS E MARKETING", AccountType.Expense, null);
        accounts.Add(g4);

        var g41 = Create("4.1", "Força de Vendas", AccountType.Expense, "4");
        accounts.Add(g41);
        accounts.Add(Create("4.1.1", "Comissões de Consultores / Vendedores", AccountType.Expense, "4.1"));
        accounts.Add(Create("4.1.2", "Premiações e Bônus por Metas", AccountType.Expense, "4.1"));

        var g42 = Create("4.2", "Marketing e Publicidade", AccountType.Expense, "4");
        accounts.Add(g42);
        accounts.Add(Create("4.2.1", "Tráfego Pago (Meta Ads / Google Ads)", AccountType.Expense, "4.2"));
        accounts.Add(Create("4.2.2", "Eventos, Patrocínios e Brindes", AccountType.Expense, "4.2"));
        accounts.Add(Create("4.2.3", "Material Gráfico (Flyers, Cartões)", AccountType.Expense, "4.2"));

        // ========== GRUPO 5 - DESPESAS TRIBUTÁRIAS ==========
        var g5 = Create("5", "DESPESAS TRIBUTÁRIAS E FINANCEIRAS", AccountType.Expense, null);
        accounts.Add(g5);

        var g51 = Create("5.1", "Impostos", AccountType.Expense, "5");
        accounts.Add(g51);
        accounts.Add(Create("5.1.1", "ISS / Simples Nacional / Lucro Presumido", AccountType.Expense, "5.1"));

        var g52 = Create("5.2", "Taxas Bancárias", AccountType.Expense, "5");
        accounts.Add(g52);
        accounts.Add(Create("5.2.1", "Tarifas de Emissão de Boletos e Registro", AccountType.Expense, "5.2"));
        accounts.Add(Create("5.2.2", "Taxas de Cartão de Crédito / Antecipação / PIX", AccountType.Expense, "5.2"));

        return accounts.OrderBy(c => c.Code).ToList();
    }
}
