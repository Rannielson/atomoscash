import { and, eq, inArray, sql } from "drizzle-orm";
import { chartOfAccounts, lancamentos } from "@/db/schema";
import { toNumber } from "@/lib/dashboard/common";
import { dbRead } from "@/lib/db";
import { getAdminPagadorId } from "@/lib/pagadores/get-admin-id";

export type SinistralidadeData = {
	percentual: number;
	totalSinistros: number;
	receitaMensalidades: number;
};

export async function fetchSinistralidadeIndex(
	userIds: string[],
	period: string,
): Promise<SinistralidadeData> {
	if (userIds.length === 0) {
		return { percentual: 0, totalSinistros: 0, receitaMensalidades: 0 };
	}

	const adminPagadorId =
		userIds.length === 1 ? await getAdminPagadorId(userIds[0]) : null;
	if (userIds.length === 1 && !adminPagadorId) {
		return { percentual: 0, totalSinistros: 0, receitaMensalidades: 0 };
	}

	const userIdCond =
		userIds.length === 1
			? eq(lancamentos.userId, userIds[0])
			: inArray(lancamentos.userId, userIds);

	// Buscar IDs de contas de sinistros (código começa com 2), excluindo redutoras (ex: Franquias Recebidas)
	const contasSinistros = await dbRead
		.select({ id: chartOfAccounts.id })
		.from(chartOfAccounts)
		.where(
			and(
				sql`${chartOfAccounts.code} LIKE '2%'`,
				eq(chartOfAccounts.isReducerAccount, false),
			),
		);

	const contasMensalidades = await dbRead
		.select({ id: chartOfAccounts.id })
		.from(chartOfAccounts)
		.where(sql`${chartOfAccounts.code} LIKE '1.1%'`);

	const idsSinistros = contasSinistros.map((r) => r.id).filter(Boolean);
	const idsMensalidades = contasMensalidades.map((r) => r.id).filter(Boolean);

	let totalSinistros = 0;
	let receitaMensalidades = 0;

	if (idsSinistros.length > 0) {
		const [rowS] = await dbRead
			.select({
				total: sql<number>`coalesce(sum(abs(${lancamentos.amount})), 0)`,
			})
			.from(lancamentos)
			.where(
				and(
					userIdCond,
					...(adminPagadorId ? [eq(lancamentos.pagadorId, adminPagadorId)] : []),
					eq(lancamentos.period, period),
					eq(lancamentos.transactionType, "Despesa"),
					eq(lancamentos.isSettled, true),
					inArray(lancamentos.chartOfAccountId, idsSinistros),
				),
			);
		totalSinistros = toNumber(rowS?.total ?? 0);
	}

	if (idsMensalidades.length > 0) {
		const [rowM] = await dbRead
			.select({
				total: sql<number>`coalesce(sum(${lancamentos.amount}), 0)`,
			})
			.from(lancamentos)
			.where(
				and(
					userIdCond,
					...(adminPagadorId ? [eq(lancamentos.pagadorId, adminPagadorId)] : []),
					eq(lancamentos.period, period),
					eq(lancamentos.transactionType, "Receita"),
					eq(lancamentos.isSettled, true),
					inArray(lancamentos.chartOfAccountId, idsMensalidades),
				),
			);
		receitaMensalidades = toNumber(rowM?.total ?? 0);
	}

	const percentual =
		receitaMensalidades > 0
			? Math.min(100, (totalSinistros / receitaMensalidades) * 100)
			: totalSinistros > 0
				? 100
				: 0;

	return { percentual, totalSinistros, receitaMensalidades };
}
