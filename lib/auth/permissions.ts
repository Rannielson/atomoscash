import type { CompanyUserRole } from "./constants";

/**
 * Verifica se o role pode cadastrar dados
 */
export function canRegister(role: CompanyUserRole): boolean {
	return (
		role === "registration_only" ||
		role === "view_and_registration" ||
		role === "administrator"
	);
}

/**
 * Verifica se o role pode visualizar (incluindo saldo a receber)
 */
export function canView(role: CompanyUserRole): boolean {
	return (
		role === "view_only" ||
		role === "view_and_registration" ||
		role === "administrator"
	);
}

/**
 * Verifica se o role pode visualizar saldo a receber
 * Apenas cadastro NÃO pode ver saldo a receber
 */
export function canViewSaldoReceber(role: CompanyUserRole): boolean {
	return (
		role === "view_only" ||
		role === "view_and_registration" ||
		role === "administrator"
	);
}

/**
 * Verifica se o role pode criar/gerenciar usuários da empresa
 */
export function canManageUsers(role: CompanyUserRole): boolean {
	return role === "administrator";
}

/** Retorna true se role é null (sem empresa = acesso total) ou admin */
function isFullAccess(role: CompanyUserRole | null): boolean {
	return role === null || role === "administrator";
}

/**
 * Permissões para visibilidade da sidebar.
 * Apenas cadastro: Lançamentos, Calendário, Anotações (sem Organização, Análise, Integrações ERP)
 * Apenas visualização: Dashboard, Lançamentos, Calendário, Cartões, Contas, Orçamentos, Fornecedores, Anotações (sem Organização, Análise, Integrações ERP)
 * Visualização e cadastro: tudo exceto Organização (inclui Análise, Integrações ERP, Anotações)
 * Admin: tudo
 */
export function canViewSidebarItem(
	itemKey:
		| "dashboard"
		| "lancamentos"
		| "calendario"
		| "cartoes"
		| "contas"
		| "orcamentos"
		| "fornecedores"
		| "organizacao"
		| "pagadores"
		| "categorias"
		| "anotacoes"
		| "plano_contas"
		| "centro_custo"
		| "analise"
		| "insights"
		| "dre"
		| "tendencias"
		| "uso_cartoes"
		| "integracao_erp",
	role: CompanyUserRole | null,
): boolean {
	if (isFullAccess(role)) return true;

	switch (itemKey) {
		case "dashboard":
			return ["view_only", "view_and_registration"].includes(role);
		case "lancamentos":
			return true; // todos os roles
		case "calendario":
			return true;
		case "cartoes":
		case "contas":
		case "orcamentos":
		case "fornecedores":
			return ["view_only", "view_and_registration"].includes(role);
		case "organizacao":
		case "pagadores":
		case "categorias":
		case "plano_contas":
		case "centro_custo":
			return false; // só admin vê (isFullAccess já retornou true)
		case "anotacoes":
			return true; // todos
		case "analise":
		case "insights":
		case "dre":
		case "tendencias":
		case "uso_cartoes":
			return role === "view_and_registration";
		case "integracao_erp":
			return role === "view_and_registration";
		default:
			return false;
	}
}

/**
 * Verifica se o usuário pode acessar a rota com base no role e path.
 * role=null (sem empresa) = acesso total.
 * Use em Client Components - permissions não importa db.
 */
export function canUserAccessRoute(
	role: CompanyUserRole | null,
	path: string,
): boolean {
	if (role === null) return true; // Sem empresa = acesso total
	if (role === "administrator") return true; // Admin = acesso total

	if (path.startsWith("/super-admin")) return false;
	if (path.startsWith("/settings/users") || path.includes("/ajustes/usuarios")) {
		return canManageUsers(role);
	}
	// Rotas que exigem Organização (Pagadores, Categorias, Plano de Contas, Centro de Custo)
	if (
		path.startsWith("/pagadores") ||
		path.startsWith("/categorias") ||
		path.startsWith("/plano-contas") ||
		path.startsWith("/centro-custo")
	)
		return false;
	// Rotas que exigem Análise
	if (
		path.startsWith("/insights") ||
		path.startsWith("/relatorios/dre") ||
		path.startsWith("/relatorios/tendencias") ||
		path.startsWith("/relatorios/uso-cartoes") ||
		path.startsWith("/relatorios/custo-por-veiculo")
	)
		return role === "view_and_registration";
	// Integrações ERP
	if (path.startsWith("/ajustes/erp")) return role === "view_and_registration";
	// Dashboard - registration_only não vê
	if (path.startsWith("/dashboard")) return role !== "registration_only";
	// Cartões, Contas, Orçamentos, Fornecedores - registration_only não vê
	if (
		path.startsWith("/cartoes") ||
		path.startsWith("/contas") ||
		path.startsWith("/orcamentos") ||
		path.startsWith("/fornecedores")
	)
		return role !== "registration_only";

	return true;
}
