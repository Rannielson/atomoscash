import { and, desc, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import {
	cartoes,
	chartOfAccounts,
	contas,
	costCenters,
	lancamentos,
	pagadores,
} from "@/db/schema";
import {
	ACCOUNT_AUTO_INVOICE_NOTE_PREFIX,
	INITIAL_BALANCE_NOTE,
} from "@/lib/accounts/constants";
import { toNumber } from "@/lib/dashboard/common";
import type { LancamentoItem } from "@/components/lancamentos/types";
import { mapLancamentosData } from "@/lib/lancamentos/page-helpers";
import { dbRead } from "@/lib/db";
import { getAdminPagadorId } from "@/lib/pagadores/get-admin-id";

export type DreLineItem = {
	code: string;
	name: string;
	chartOfAccountId: string | null;
	type: number; // 1=Receita, 2=Despesa
	isReducerAccount: boolean;
	value: number;
	percentOfRevenue: number;
	children?: DreLineItem[];
	/** Indica se esta conta ou alguma subconta tem lançamentos (para mostrar [▼ ver]) */
	hasLancamentos: boolean;
};

export type DreSection = {
	title: string;
	lines: DreLineItem[];
	total: number;
	totalPercent: number;
};

export type DreMonthlyData = {
	period: string;
	receitaTotal: number;
	receitas: DreSection;
	deducoesReceita: DreSection;
	receitaLiquida: number;
	receitaLiquidaPercent: number;
	despesas: DreSection;
	deducoesDespesa: DreSection;
	totalDespesas: number;
	totalDespesasPercent: number;
	resultado: number;
	resultadoPercent: number;
};

/** Condições base (inclui join com chartOfAccounts para tenant) */
function buildWhereConditions(
	userIds: string[],
	tenantId: string,
	period: string,
	adminPagadorId: string | null,
) {
	const userIdCond =
		userIds.length === 1
			? eq(lancamentos.userId, userIds[0])
			: inArray(lancamentos.userId, userIds);

	return and(
		userIdCond,
		...(adminPagadorId ? [eq(lancamentos.pagadorId, adminPagadorId)] : []),
		eq(lancamentos.period, period),
		inArray(lancamentos.transactionType, ["Receita", "Despesa"]),
		eq(lancamentos.isSettled, true),
		or(
			isNull(lancamentos.note),
			sql`${lancamentos.note} NOT LIKE ${`${ACCOUNT_AUTO_INVOICE_NOTE_PREFIX}%`}`,
		),
		or(
			isNull(lancamentos.note),
			ne(lancamentos.note, INITIAL_BALANCE_NOTE),
			isNull(contas.excludeInitialBalanceFromIncome),
			eq(contas.excludeInitialBalanceFromIncome, false),
		),
		eq(chartOfAccounts.tenantId, tenantId),
	);
}

/** Condições para lançamentos sem plano de contas (chartOfAccountId = null) — sem referência a chartOfAccounts */
function buildWhereForUnclassified(
	userIds: string[],
	period: string,
	adminPagadorId: string | null,
) {
	const userIdCond =
		userIds.length === 1
			? eq(lancamentos.userId, userIds[0])
			: inArray(lancamentos.userId, userIds);

	return and(
		userIdCond,
		...(adminPagadorId ? [eq(lancamentos.pagadorId, adminPagadorId)] : []),
		eq(lancamentos.period, period),
		inArray(lancamentos.transactionType, ["Receita", "Despesa"]),
		eq(lancamentos.isSettled, true),
		isNull(lancamentos.chartOfAccountId),
		or(
			isNull(lancamentos.note),
			sql`${lancamentos.note} NOT LIKE ${`${ACCOUNT_AUTO_INVOICE_NOTE_PREFIX}%`}`,
		),
		or(
			isNull(lancamentos.note),
			ne(lancamentos.note, INITIAL_BALANCE_NOTE),
			isNull(contas.excludeInitialBalanceFromIncome),
			eq(contas.excludeInitialBalanceFromIncome, false),
		),
	);
}

type AccountRow = {
	id: string;
	code: string;
	name: string;
	type: number;
	isReducer: boolean;
};

function getDirectChildren(
	accounts: AccountRow[],
	parentCode: string,
): AccountRow[] {
	const parentDepth = parentCode.split(".").length;
	return accounts.filter((a) => {
		if (!a.code.startsWith(`${parentCode}.`)) return false;
		return a.code.split(".").length === parentDepth + 1;
	});
}

function buildDreTree(
	accounts: AccountRow[],
	aggregates: Map<string, { receita: number; despesa: number }>,
	receitaTotal: number,
	accountType: 1 | 2,
): { main: DreLineItem[]; deductions: DreLineItem[] } {
	function getValue(id: string, type: number): number {
		const agg = aggregates.get(id);
		if (!agg) return 0;
		return type === 1 ? agg.receita : agg.despesa;
	}

	function buildMainNode(account: AccountRow): DreLineItem {
		const children = getDirectChildren(accounts, account.code).filter(
			(c) => !c.isReducer,
		);
		const childItems = children.map((c) => buildMainNode(c));
		const ownValue = getValue(account.id, account.type);
		const childSum = childItems.reduce((s, c) => s + c.value, 0);
		const value = ownValue !== 0 ? ownValue : childSum;
		const percent =
			receitaTotal > 0 ? (value / receitaTotal) * 100 : 0;
		const hasLancamentos =
			ownValue !== 0 || childItems.some((c) => c.hasLancamentos);

		return {
			code: account.code,
			name: account.name,
			chartOfAccountId: account.id,
			type: account.type,
			isReducerAccount: false,
			value,
			percentOfRevenue: percent,
			hasLancamentos: hasLancamentos || value !== 0,
			children:
				childItems.length > 0 ? childItems : undefined,
		};
	}

	function collectReducerNodes(account: AccountRow): DreLineItem[] {
		const children = getDirectChildren(accounts, account.code);
		const result: DreLineItem[] = [];
		for (const c of children) {
			if (c.isReducer) {
				const val = getValue(c.id, c.type);
				result.push({
					code: c.code,
					name: c.name,
					chartOfAccountId: c.id,
					type: c.type,
					isReducerAccount: true,
					value: val,
					percentOfRevenue:
						receitaTotal > 0 ? (val / receitaTotal) * 100 : 0,
					hasLancamentos: val !== 0,
				});
			} else {
				result.push(...collectReducerNodes(c));
			}
		}
		return result;
	}

	const roots = accounts.filter((a) => !a.code.includes("."));
	const mainRoots = roots.filter(
		(r) => r.type === accountType && !r.isReducer,
	);

	const main: DreLineItem[] = [];
	for (const root of mainRoots) {
		main.push(buildMainNode(root));
	}

	const deductions: DreLineItem[] = [];
	for (const root of mainRoots) {
		deductions.push(...collectReducerNodes(root));
	}

	return { main, deductions };
}

export async function fetchDreMonthlyData(
	userIds: string[],
	tenantId: string | null,
	period: string,
): Promise<DreMonthlyData> {
	const empty: DreMonthlyData = {
		period,
		receitaTotal: 0,
		receitas: { title: "RECEITAS", lines: [], total: 0, totalPercent: 0 },
		deducoesReceita: {
			title: "(-) Deduções / Devoluções",
			lines: [],
			total: 0,
			totalPercent: 0,
		},
		receitaLiquida: 0,
		receitaLiquidaPercent: 0,
		despesas: { title: "CUSTOS E DESPESAS", lines: [], total: 0, totalPercent: 0 },
		deducoesDespesa: {
			title: "(-) Deduções (ex: Franquias Recebidas)",
			lines: [],
			total: 0,
			totalPercent: 0,
		},
		totalDespesas: 0,
		totalDespesasPercent: 0,
		resultado: 0,
		resultadoPercent: 0,
	};

	if (userIds.length === 0 || !tenantId) {
		return empty;
	}

	// DRE inclui todos os lançamentos do escopo (não filtra por adminPagador)
	const adminPagadorId: string | null = null;

	const baseWhere = buildWhereConditions(
		userIds,
		tenantId,
		period,
		adminPagadorId,
	);
	const whereUnclassified = buildWhereForUnclassified(
		userIds,
		period,
		adminPagadorId,
	);

	const [accountsRows, aggRows, unclassifiedRows] = await Promise.all([
		dbRead
			.select({
				id: chartOfAccounts.id,
				code: chartOfAccounts.code,
				name: chartOfAccounts.name,
				type: chartOfAccounts.type,
				isReducer: chartOfAccounts.isReducerAccount,
			})
			.from(chartOfAccounts)
			.where(eq(chartOfAccounts.tenantId, tenantId))
			.orderBy(chartOfAccounts.code),
		dbRead
			.select({
				chartOfAccountId: lancamentos.chartOfAccountId,
				receitaTotal: sql<number>`coalesce(sum(case when ${lancamentos.transactionType} = 'Receita' then ${lancamentos.amount} else 0 end), 0)`,
				despesaTotal: sql<number>`coalesce(sum(case when ${lancamentos.transactionType} = 'Despesa' then abs(${lancamentos.amount}) else 0 end), 0)`,
			})
			.from(lancamentos)
			.innerJoin(chartOfAccounts, eq(lancamentos.chartOfAccountId, chartOfAccounts.id))
			.leftJoin(contas, eq(lancamentos.contaId, contas.id))
			.where(baseWhere)
			.groupBy(lancamentos.chartOfAccountId),
		// Lançamentos sem plano de contas (ex: saldo inicial criado com categorias)
		dbRead
			.select({
				receitaSaldoInicial: sql<number>`coalesce(sum(case when ${lancamentos.note} = ${INITIAL_BALANCE_NOTE} and ${lancamentos.transactionType} = 'Receita' then ${lancamentos.amount} else 0 end), 0)`,
				receitaOutras: sql<number>`coalesce(sum(case when (${lancamentos.note} is null or ${lancamentos.note} != ${INITIAL_BALANCE_NOTE}) and ${lancamentos.transactionType} = 'Receita' then ${lancamentos.amount} else 0 end), 0)`,
				despesaOutras: sql<number>`coalesce(sum(case when ${lancamentos.transactionType} = 'Despesa' then abs(${lancamentos.amount}) else 0 end), 0)`,
			})
			.from(lancamentos)
			.leftJoin(contas, eq(lancamentos.contaId, contas.id))
			.where(whereUnclassified),
	]);

	const aggregates = new Map<
		string,
		{ receita: number; despesa: number }
	>();
	for (const row of aggRows) {
		if (!row.chartOfAccountId) continue;
		aggregates.set(row.chartOfAccountId, {
			receita: toNumber(row.receitaTotal ?? 0),
			despesa: toNumber(row.despesaTotal ?? 0),
		});
	}

	const unclassified = Array.isArray(unclassifiedRows) ? unclassifiedRows[0] : null;
	const receitaSaldoInicial = unclassified
		? toNumber((unclassified as { receitaSaldoInicial?: unknown }).receitaSaldoInicial ?? 0)
		: 0;
	const receitaOutras = unclassified
		? toNumber((unclassified as { receitaOutras?: unknown }).receitaOutras ?? 0)
		: 0;
	const despesaOutras = unclassified
		? toNumber((unclassified as { despesaOutras?: unknown }).despesaOutras ?? 0)
		: 0;

	const accounts = accountsRows.map((r) => ({
		id: r.id,
		code: r.code,
		name: r.name,
		type: r.type,
		isReducer: r.isReducer,
	}));

	// Receita total = soma de todas as contas tipo 1 não-redutoras (própria + filhos)
	function sumReceitaForAccount(account: AccountRow): number {
		const own = aggregates.get(account.id)?.receita ?? 0;
		const children = getDirectChildren(accounts, account.code).filter(
			(c) => !c.isReducer,
		);
		const childSum = children.reduce((s, c) => s + sumReceitaForAccount(c), 0);
		return own + childSum;
	}
	const receitaFromChart = accounts
		.filter((a) => a.type === 1 && !a.isReducer && !a.code.includes("."))
		.reduce((sum, r) => sum + sumReceitaForAccount(r), 0);
	const receitaTotal =
		receitaFromChart + receitaSaldoInicial + receitaOutras;

	// Incluir valores de contas redutoras (deduções) para calcular receita líquida
	const receitaReducerAccounts = accounts.filter(
		(a) => a.type === 1 && a.isReducer,
	);
	const totalDeducoesReceita = receitaReducerAccounts.reduce(
		(sum, r) => sum + (aggregates.get(r.id)?.receita ?? 0),
		0,
	);
	const despesaReducerAccounts = accounts.filter(
		(a) => a.type === 2 && a.isReducer,
	);
	const totalDeducoesDespesa = despesaReducerAccounts.reduce(
		(sum, r) => sum + (aggregates.get(r.id)?.despesa ?? 0),
		0,
	);

	const { main: receitaSectionLinesRaw, deductions: deducoesReceitaLines } =
		buildDreTree(accounts, aggregates, receitaTotal, 1);
	const { main: despesaSectionLinesRaw, deductions: deducoesDespesaLines } =
		buildDreTree(accounts, aggregates, receitaTotal, 2);

	// Linhas sintéticas para lançamentos sem plano de contas
	const receitaUnclassifiedLines: DreLineItem[] = [];
	if (receitaSaldoInicial > 0) {
		receitaUnclassifiedLines.push({
			code: "",
			name: "Saldo inicial",
			chartOfAccountId: null,
			type: 1,
			isReducerAccount: false,
			value: receitaSaldoInicial,
			percentOfRevenue:
				receitaTotal > 0 ? (receitaSaldoInicial / receitaTotal) * 100 : 0,
			hasLancamentos: true,
		});
	}
	if (receitaOutras > 0) {
		receitaUnclassifiedLines.push({
			code: "",
			name: "Outras receitas não classificadas",
			chartOfAccountId: null,
			type: 1,
			isReducerAccount: false,
			value: receitaOutras,
			percentOfRevenue:
				receitaTotal > 0 ? (receitaOutras / receitaTotal) * 100 : 0,
			hasLancamentos: true,
		});
	}
	const despesaUnclassifiedLines: DreLineItem[] = [];
	if (despesaOutras > 0) {
		despesaUnclassifiedLines.push({
			code: "",
			name: "Outras despesas não classificadas",
			chartOfAccountId: null,
			type: 2,
			isReducerAccount: false,
			value: despesaOutras,
			percentOfRevenue:
				receitaTotal > 0 ? (despesaOutras / receitaTotal) * 100 : 0,
			hasLancamentos: true,
		});
	}

	const receitaSectionLines = [
		...receitaUnclassifiedLines,
		...receitaSectionLinesRaw,
	];
	const despesaSectionLines = [
		...despesaUnclassifiedLines,
		...despesaSectionLinesRaw,
	];

	// receitaBruta = soma do tree de receitas (já exclui redutoras do tree)
	// Contas redutoras: receita pode ser negativa (devoluções), despesa idem (franquias recebidas)
	const receitaBruta = receitaSectionLines.reduce((s, l) => s + l.value, 0);
	const receitasTotal = receitaBruta + totalDeducoesReceita;
	const despesaBruta = despesaSectionLines.reduce((s, l) => s + l.value, 0);
	// Deduções de despesa (ex: Franquias Recebidas) reduzem o total, não somam
	const totalDespesas = despesaBruta - totalDeducoesDespesa;
	const resultado = receitasTotal - totalDespesas;

	return {
		period,
		receitaTotal,
		receitas: {
			title: "RECEITAS",
			lines: receitaSectionLines,
			total: receitaSectionLines.reduce((s, l) => s + l.value, 0),
			totalPercent:
				receitaTotal > 0
					? (receitaSectionLines.reduce((s, l) => s + l.value, 0) /
							receitaTotal) *
					100
					: 0,
		},
		deducoesReceita: {
			title: "(-) Deduções / Devoluções",
			lines: deducoesReceitaLines,
			total: deducoesReceitaLines.reduce((s, l) => s + l.value, 0),
			totalPercent:
				receitaTotal > 0
					? (deducoesReceitaLines.reduce((s, l) => s + l.value, 0) /
							receitaTotal) *
					100
					: 0,
		},
		receitaLiquida: receitasTotal,
		receitaLiquidaPercent:
			receitaTotal > 0 ? (receitasTotal / receitaTotal) * 100 : 0,
		despesas: {
			title: "CUSTOS E DESPESAS",
			lines: despesaSectionLines,
			total: despesaSectionLines.reduce((s, l) => s + l.value, 0),
			totalPercent:
				receitaTotal > 0
					? (despesaSectionLines.reduce((s, l) => s + l.value, 0) /
							receitaTotal) *
					100
					: 0,
		},
		deducoesDespesa: {
			title: "(-) Deduções (ex: Franquias Recebidas)",
			lines: deducoesDespesaLines,
			total: deducoesDespesaLines.reduce((s, l) => s + l.value, 0),
			totalPercent:
				receitaTotal > 0
					? (deducoesDespesaLines.reduce((s, l) => s + l.value, 0) /
							receitaTotal) *
					100
					: 0,
		},
		totalDespesas,
		totalDespesasPercent:
			receitaTotal > 0 ? (totalDespesas / receitaTotal) * 100 : 0,
		resultado,
		resultadoPercent:
			receitaTotal > 0 ? (resultado / receitaTotal) * 100 : 0,
	};
}

/** Busca lançamentos por escopo de conta (code ou code LIKE 'prefix.%') */
export async function fetchLancamentosByAccountScope(
	userIds: string[],
	tenantId: string | null,
	period: string,
	codePrefix: string,
): Promise<LancamentoItem[]> {
	if (userIds.length === 0 || !tenantId) {
		return [];
	}

	const adminPagadorId =
		userIds.length === 1 ? await getAdminPagadorId(userIds[0]) : null;
	if (userIds.length === 1 && !adminPagadorId) {
		return [];
	}

	const accountIds = await dbRead
		.select({ id: chartOfAccounts.id })
		.from(chartOfAccounts)
		.where(
			and(
				eq(chartOfAccounts.tenantId, tenantId),
				or(
					eq(chartOfAccounts.code, codePrefix),
					sql`${chartOfAccounts.code} LIKE ${`${codePrefix}.%`}`,
				),
			),
		);

	const ids = accountIds.map((r) => r.id).filter(Boolean);
	if (ids.length === 0) {
		return [];
	}

	const baseWhere = buildWhereConditions(
		userIds,
		tenantId,
		period,
		adminPagadorId,
	);

	const rows = await dbRead
		.select({
			lancamento: lancamentos,
			pagador: pagadores,
			conta: contas,
			cartao: cartoes,
			chartOfAccount: chartOfAccounts,
			costCenter: costCenters,
		})
		.from(lancamentos)
		.leftJoin(pagadores, eq(lancamentos.pagadorId, pagadores.id))
		.leftJoin(contas, eq(lancamentos.contaId, contas.id))
		.leftJoin(cartoes, eq(lancamentos.cartaoId, cartoes.id))
		.leftJoin(
			chartOfAccounts,
			eq(lancamentos.chartOfAccountId, chartOfAccounts.id),
		)
		.leftJoin(costCenters, eq(lancamentos.costCenterId, costCenters.id))
		.where(and(baseWhere, inArray(lancamentos.chartOfAccountId, ids)))
		.orderBy(desc(lancamentos.purchaseDate), desc(lancamentos.createdAt));

	const adapted = rows.map((r) => ({
		...r.lancamento,
		pagador: r.pagador,
		conta: r.conta,
		cartao: r.cartao,
		chartOfAccount: r.chartOfAccount,
		costCenter: r.costCenter,
	}));

	return mapLancamentosData(adapted);
}
