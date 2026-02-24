import { and, eq, inArray, sql } from "drizzle-orm";
import { chartOfAccounts, lancamentos } from "@/db/schema";
import { ACCOUNT_AUTO_INVOICE_NOTE_PREFIX } from "@/lib/accounts/constants";
import { toNumber } from "@/lib/dashboard/common";
import { dbRead } from "@/lib/db";
import { getAdminPagadorId } from "@/lib/pagadores/get-admin-id";

export type MaioresGastosItem = {
	code: string;
	name: string;
	total: number;
};

export type MaioresGastosParetoData = {
	items: MaioresGastosItem[];
};

export async function fetchMaioresGastosPareto(
	userIds: string[],
	period: string,
): Promise<MaioresGastosParetoData> {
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

	const rows = await dbRead
		.select({
			code: chartOfAccounts.code,
			name: chartOfAccounts.name,
			total: sql<number>`coalesce(sum(abs(${lancamentos.amount})), 0)`,
		})
		.from(lancamentos)
		.innerJoin(chartOfAccounts, eq(lancamentos.chartOfAccountId, chartOfAccounts.id))
		.where(
			and(
				userIdCond,
				...(adminPagadorId ? [eq(lancamentos.pagadorId, adminPagadorId)] : []),
				eq(lancamentos.period, period),
				eq(lancamentos.transactionType, "Despesa"),
				eq(lancamentos.isSettled, true),
				eq(chartOfAccounts.isReducerAccount, false),
				sql`(${lancamentos.note} IS NULL OR ${lancamentos.note} NOT LIKE ${`${ACCOUNT_AUTO_INVOICE_NOTE_PREFIX}%`})`,
			),
		)
		.groupBy(chartOfAccounts.code, chartOfAccounts.name)
		.orderBy(sql`3 DESC`);

	const items: MaioresGastosItem[] = rows
		.slice(0, 5)
		.map((r) => ({
			code: r.code ?? "",
			name: r.name ?? "",
			total: toNumber(r.total ?? 0),
		}));

	return { items };
}
