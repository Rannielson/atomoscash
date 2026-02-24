import { and, eq, inArray, sql } from "drizzle-orm";
import { chartOfAccounts, lancamentos } from "@/db/schema";
import { toNumber } from "@/lib/dashboard/common";
import { dbRead } from "@/lib/db";
import { getAdminPagadorId } from "@/lib/pagadores/get-admin-id";

export type RiscoOrigemDreItem = {
	chartOfAccountId: string;
	code: string;
	name: string;
	valor: number;
	/** % do custo total do centro de custo */
	percentualCusto: number;
	/** true se categoria final (folha - sem sub-contas com lançamentos) */
	isFinal: boolean;
};

export type RiscoOrigemDreData = {
	origem: string;
	custoTotal: number;
	items: RiscoOrigemDreItem[];
};

/**
 * Breakdown DRE de sinistros por centro de custo.
 * Retorna categorias do plano de contas (código 2) com valor e % do custo total.
 */
export async function fetchRiscoOrigemDRE(
	userIds: string[],
	period: string,
	costCenterId: string,
	origemNome: string,
): Promise<RiscoOrigemDreData | null> {
	if (userIds.length === 0) return null;

	const adminPagadorId =
		userIds.length === 1 ? await getAdminPagadorId(userIds[0]) : null;
	if (userIds.length === 1 && !adminPagadorId) return null;

	const userIdCond =
		userIds.length === 1
			? eq(lancamentos.userId, userIds[0])
			: inArray(lancamentos.userId, userIds);

	const contasSinistros = await dbRead
		.select({
			id: chartOfAccounts.id,
			code: chartOfAccounts.code,
			name: chartOfAccounts.name,
			isReducerAccount: chartOfAccounts.isReducerAccount,
		})
		.from(chartOfAccounts)
		.where(sql`${chartOfAccounts.code} LIKE '2%'`);

	const idsSinistros = contasSinistros.map((r) => r.id).filter(Boolean);
	if (idsSinistros.length === 0) return null;

	const rows = await dbRead
		.select({
			chartOfAccountId: lancamentos.chartOfAccountId,
			code: chartOfAccounts.code,
			name: chartOfAccounts.name,
			isReducerAccount: chartOfAccounts.isReducerAccount,
			total: sql<number>`coalesce(sum(
				case when coalesce(${chartOfAccounts.isReducerAccount}, false) then -abs(${lancamentos.amount})
				else abs(${lancamentos.amount}) end
			), 0)`,
		})
		.from(lancamentos)
		.innerJoin(
			chartOfAccounts,
			eq(lancamentos.chartOfAccountId, chartOfAccounts.id),
		)
		.where(
			and(
				userIdCond,
				...(adminPagadorId ? [eq(lancamentos.pagadorId, adminPagadorId)] : []),
				eq(lancamentos.period, period),
				eq(lancamentos.transactionType, "Despesa"),
				eq(lancamentos.isSettled, true),
				eq(lancamentos.costCenterId, costCenterId),
				inArray(lancamentos.chartOfAccountId, idsSinistros),
			),
		)
		.groupBy(
			lancamentos.chartOfAccountId,
			chartOfAccounts.code,
			chartOfAccounts.name,
			chartOfAccounts.isReducerAccount,
		)
		.orderBy(chartOfAccounts.code);

	const custoTotal = rows.reduce((s, r) => s + toNumber(r.total ?? 0), 0);
	// custoBruto = soma dos custos positivos (antes das deduções) para cálculo de %
	const custoBruto = rows
		.filter((r) => toNumber(r.total ?? 0) > 0)
		.reduce((s, r) => s + toNumber(r.total ?? 0), 0);
	const denomPercentual = custoBruto > 0 ? custoBruto : Math.abs(custoTotal) || 1;

	const codeToLevel = (code: string) => code.split(".").length;
	const items: RiscoOrigemDreItem[] = rows.map((r) => {
		const valor = toNumber(r.total ?? 0);
		const percentualCusto = (valor / denomPercentual) * 100;
		const code = r.code ?? "";
		// Categoria final = maior granularidade (ex: 2.2.2); heurística: códigos com 3+ segmentos
		const isFinal = codeToLevel(code) >= 3;
		return {
			chartOfAccountId: r.chartOfAccountId ?? "",
			code,
			name: r.name ?? "",
			valor,
			percentualCusto: Math.round(percentualCusto * 10) / 10,
			isFinal,
		};
	});

	return {
		origem: origemNome,
		custoTotal,
		items,
	};
}
