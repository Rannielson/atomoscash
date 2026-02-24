import { and, eq, inArray, sql } from "drizzle-orm";
import { chartOfAccounts, costCenters, lancamentos, veiculos } from "@/db/schema";
import { toNumber } from "@/lib/dashboard/common";
import { dbRead } from "@/lib/db";
import { getAdminPagadorId } from "@/lib/pagadores/get-admin-id";

export type RiscoOrigemItem = {
	origem: string;
	custoLiquido: number;
	/** % do custo sobre a receita total (receitaMensalidades) */
	percentualReceita: number;
	/** ID do centro de custo para drill-down DRE; null quando origem = voluntário/Sem origem */
	costCenterId: string | null;
};

export type RiscoOrigemData = {
	items: RiscoOrigemItem[];
};

/**
 * Ranking de custo de sinistros por vendedor/regional.
 * Origen = centro de custo (cooperativa mapeada) ou nome do voluntário do veículo.
 * Inclui % sobre receita total e costCenterId para drill-down DRE.
 */
export async function fetchRiscoOrigem(
	userIds: string[],
	period: string,
	receitaTotal: number,
): Promise<RiscoOrigemData> {
	if (userIds.length === 0) {
		return { items: [] };
	}

	const adminPagadorId =
		userIds.length === 1 ? await getAdminPagadorId(userIds[0]) : null;
	if (userIds.length === 1 && !adminPagadorId) {
		return { items: [] };
	}

	const userIdCond =
		userIds.length === 1
			? eq(lancamentos.userId, userIds[0])
			: inArray(lancamentos.userId, userIds);

	// Contas de sinistros = código começa com 2, excluindo redutoras (ex: Franquias Recebidas)
	const contasSinistros = await dbRead
		.select({ id: chartOfAccounts.id })
		.from(chartOfAccounts)
		.where(
			and(
				sql`${chartOfAccounts.code} LIKE '2%'`,
				eq(chartOfAccounts.isReducerAccount, false),
			),
		);

	const idsSinistros = contasSinistros.map((r) => r.id).filter(Boolean);
	if (idsSinistros.length === 0) {
		return { items: [] };
	}

	// Agregar por origem: cost_centers.name (cooperativa mapeada) ou veiculos.nome_voluntario
	// Usar subquery para evitar ambiguidade no GROUP BY do PostgreSQL
	const origemExpr = sql`coalesce(${costCenters.name}, ${veiculos.nomeVoluntario}, 'Sem origem')`;
	const rows = await dbRead
		.select({
			origem: origemExpr.as("origem"),
			total: sql<number>`coalesce(sum(abs(${lancamentos.amount})), 0)`.as(
				"total",
			),
			costCenterId: sql<string | null>`max((${lancamentos.costCenterId})::text)`.as(
				"cost_center_id",
			),
		})
		.from(lancamentos)
		.leftJoin(costCenters, eq(lancamentos.costCenterId, costCenters.id))
		.leftJoin(veiculos, eq(lancamentos.veiculoId, veiculos.id))
		.where(
			and(
				userIdCond,
				...(adminPagadorId ? [eq(lancamentos.pagadorId, adminPagadorId)] : []),
				eq(lancamentos.period, period),
				eq(lancamentos.transactionType, "Despesa"),
				eq(lancamentos.isSettled, true),
				inArray(lancamentos.chartOfAccountId, idsSinistros),
			),
		)
		.groupBy(origemExpr)
		.orderBy(sql`coalesce(sum(abs(${lancamentos.amount})), 0) DESC`);

	const items: RiscoOrigemItem[] = rows.map((r) => {
		const custo = toNumber(r.total ?? 0);
		const custoLiquido = -custo;
		const percentualReceita =
			receitaTotal > 0 ? Math.round((custo / receitaTotal) * 1000) / 10 : 0;
		return {
			origem: (r.origem ?? "Sem origem").trim(),
			custoLiquido,
			percentualReceita,
			costCenterId:
				r.costCenterId && String(r.costCenterId).trim()
					? String(r.costCenterId).trim()
					: null,
		};
	});

	return { items };
}
