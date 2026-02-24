import { and, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { contas, lancamentos } from "@/db/schema";
import { INITIAL_BALANCE_NOTE } from "@/lib/accounts/constants";
import { toNumber } from "@/lib/dashboard/common";
import { dbRead } from "@/lib/db";
import { getAdminPagadorId } from "@/lib/pagadores/get-admin-id";

export type PontoEquilibrioData = {
	faltam: number;
	despesasTotal: number;
	receitasConfirmadas: number;
	coberto: boolean;
};

export async function fetchPontoEquilibrio(
	userIds: string[],
	period: string,
): Promise<PontoEquilibrioData> {
	if (userIds.length === 0) {
		return {
			faltam: 0,
			despesasTotal: 0,
			receitasConfirmadas: 0,
			coberto: true,
		};
	}

	const adminPagadorId =
		userIds.length === 1 ? await getAdminPagadorId(userIds[0]) : null;
	if (userIds.length === 1 && !adminPagadorId) {
		return {
			faltam: 0,
			despesasTotal: 0,
			receitasConfirmadas: 0,
			coberto: true,
		};
	}

	const userIdCond =
		userIds.length === 1
			? eq(lancamentos.userId, userIds[0])
			: inArray(lancamentos.userId, userIds);

	const baseWhere = [
		userIdCond,
		...(adminPagadorId ? [eq(lancamentos.pagadorId, adminPagadorId)] : []),
		eq(lancamentos.period, period),
		or(
			isNull(lancamentos.note),
			ne(lancamentos.note, INITIAL_BALANCE_NOTE),
			isNull(contas.excludeInitialBalanceFromIncome),
			eq(contas.excludeInitialBalanceFromIncome, false),
		),
	];

	const [rowDespesas, rowReceitas] = await Promise.all([
		dbRead
			.select({
				total: sql<number>`coalesce(sum(${lancamentos.amount}), 0)`,
			})
			.from(lancamentos)
			.leftJoin(contas, eq(lancamentos.contaId, contas.id))
			.where(
				and(
					...baseWhere,
					eq(lancamentos.transactionType, "Despesa"),
					eq(lancamentos.isSettled, true),
				),
			),
		dbRead
			.select({
				total: sql<number>`coalesce(sum(${lancamentos.amount}), 0)`,
			})
			.from(lancamentos)
			.leftJoin(contas, eq(lancamentos.contaId, contas.id))
			.where(
				and(
					...baseWhere,
					eq(lancamentos.transactionType, "Receita"),
					eq(lancamentos.isSettled, true),
				),
			),
	]);

	const despesasLiquido = toNumber(rowDespesas[0]?.total ?? 0);
	const despesasTotal = Math.max(0, -despesasLiquido);
	const receitasConfirmadas = toNumber(rowReceitas[0]?.total ?? 0);
	const faltam = Math.max(0, despesasTotal - receitasConfirmadas);
	const coberto = faltam <= 0;

	return {
		faltam,
		despesasTotal,
		receitasConfirmadas,
		coberto,
	};
}
