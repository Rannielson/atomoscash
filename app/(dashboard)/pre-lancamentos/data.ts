import { and, desc, eq, gte } from "drizzle-orm";
import type {
	InboxItem,
	SelectOption,
} from "@/components/pre-lancamentos/types";
import {
	cartoes,
	categorias,
	contas,
	lancamentos,
	preLancamentos,
} from "@/db/schema";
import { db } from "@/lib/db";
import {
	chartOfAccountsTreeToSluggedFilters,
	getChartOfAccountsTree,
} from "@/lib/api/chart-of-accounts";
import { getCurrentCompany } from "@/lib/auth/company";
import {
	buildOptionSets,
	buildSluggedFilters,
	fetchLancamentoFilterSources,
} from "@/lib/lancamentos/page-helpers";

export async function fetchInboxItems(
	userId: string,
	status: "pending" | "processed" | "discarded" = "pending",
): Promise<InboxItem[]> {
	const items = await db
		.select()
		.from(preLancamentos)
		.where(
			and(eq(preLancamentos.userId, userId), eq(preLancamentos.status, status)),
		)
		.orderBy(desc(preLancamentos.createdAt));

	return items;
}

export async function fetchInboxItemById(
	userId: string,
	itemId: string,
): Promise<InboxItem | null> {
	const [item] = await db
		.select()
		.from(preLancamentos)
		.where(
			and(eq(preLancamentos.id, itemId), eq(preLancamentos.userId, userId)),
		)
		.limit(1);

	return item ?? null;
}

export async function fetchCategoriasForSelect(
	userId: string,
	type?: string,
): Promise<SelectOption[]> {
	const query = db
		.select({ id: categorias.id, name: categorias.name })
		.from(categorias)
		.where(
			type
				? and(eq(categorias.userId, userId), eq(categorias.type, type))
				: eq(categorias.userId, userId),
		)
		.orderBy(categorias.name);

	return query;
}

export async function fetchContasForSelect(
	userId: string,
): Promise<SelectOption[]> {
	const items = await db
		.select({ id: contas.id, name: contas.name })
		.from(contas)
		.where(and(eq(contas.userId, userId), eq(contas.status, "ativo")))
		.orderBy(contas.name);

	return items;
}

export async function fetchCartoesForSelect(
	userId: string,
): Promise<(SelectOption & { lastDigits?: string })[]> {
	const items = await db
		.select({ id: cartoes.id, name: cartoes.name })
		.from(cartoes)
		.where(and(eq(cartoes.userId, userId), eq(cartoes.status, "ativo")))
		.orderBy(cartoes.name);

	return items;
}

export async function fetchAppLogoMap(
	userId: string,
): Promise<Record<string, string>> {
	const [userCartoes, userContas] = await Promise.all([
		db
			.select({ name: cartoes.name, logo: cartoes.logo })
			.from(cartoes)
			.where(eq(cartoes.userId, userId)),
		db
			.select({ name: contas.name, logo: contas.logo })
			.from(contas)
			.where(eq(contas.userId, userId)),
	]);

	const logoMap: Record<string, string> = {};

	for (const item of [...userCartoes, ...userContas]) {
		if (item.logo) {
			logoMap[item.name.toLowerCase()] = item.logo;
		}
	}

	return logoMap;
}

export async function fetchPendingInboxCount(userId: string): Promise<number> {
	const items = await db
		.select({ id: preLancamentos.id })
		.from(preLancamentos)
		.where(
			and(
				eq(preLancamentos.userId, userId),
				eq(preLancamentos.status, "pending"),
			),
		);

	return items.length;
}

/**
 * Fetch all data needed for the LancamentoDialog in inbox context
 */
export async function fetchInboxDialogData(userId: string): Promise<{
	pagadorOptions: SelectOption[];
	splitPagadorOptions: SelectOption[];
	defaultPagadorId: string | null;
	contaOptions: SelectOption[];
	cartaoOptions: SelectOption[];
	chartOfAccountOptions: SelectOption[];
	chartOfAccountsTree: Awaited<ReturnType<typeof getChartOfAccountsTree>>;
	estabelecimentos: string[];
}> {
	const [filterSources, companyContext] = await Promise.all([
		fetchLancamentoFilterSources(userId),
		getCurrentCompany(userId),
	]);
	const companyId = companyContext?.company.id ?? null;

	let chartOfAccountsTree: Awaited<ReturnType<typeof getChartOfAccountsTree>> = [];
	let chartOfAccountFiltersRaw: { id: string; label: string; slug: string; type: string | null }[] = [];
	if (companyId) {
		try {
			chartOfAccountsTree = await getChartOfAccountsTree(companyId);
			chartOfAccountFiltersRaw = chartOfAccountsTreeToSluggedFilters(chartOfAccountsTree);
		} catch {
			// API indisponível
		}
	}

	const sluggedFilters = buildSluggedFilters({
		...filterSources,
		chartOfAccountFiltersRaw,
	});

	const {
		pagadorOptions,
		splitPagadorOptions,
		defaultPagadorId,
		contaOptions,
		cartaoOptions,
		chartOfAccountOptions,
	} = buildOptionSets({
		...sluggedFilters,
		pagadorRows: filterSources.pagadorRows,
	});

	// Fetch recent establishments (same approach as getRecentEstablishmentsAction)
	const threeMonthsAgo = new Date();
	threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

	const recentEstablishments = await db
		.select({ name: lancamentos.name })
		.from(lancamentos)
		.where(
			and(
				eq(lancamentos.userId, userId),
				gte(lancamentos.purchaseDate, threeMonthsAgo),
			),
		)
		.orderBy(desc(lancamentos.purchaseDate));

	// Remove duplicates and filter empty names
	const filteredNames: string[] = recentEstablishments
		.map((r: { name: string }) => r.name)
		.filter(
			(name: string | null): name is string =>
				name != null &&
				name.trim().length > 0 &&
				!name.toLowerCase().startsWith("pagamento fatura"),
		);
	const estabelecimentos = Array.from<string>(new Set(filteredNames)).slice(
		0,
		100,
	);

	return {
		pagadorOptions,
		splitPagadorOptions,
		defaultPagadorId,
		contaOptions,
		cartaoOptions,
		chartOfAccountOptions,
		chartOfAccountsTree,
		estabelecimentos,
	};
}
