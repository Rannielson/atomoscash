import { and, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { cartoes, contas, lancamentos } from "@/db/schema";
import {
	ACCOUNT_AUTO_INVOICE_NOTE_PREFIX,
	INITIAL_BALANCE_NOTE,
} from "@/lib/accounts/constants";
import { toNumber } from "@/lib/dashboard/common";
import { dbRead } from "@/lib/db";
import { getAdminPagadorId } from "@/lib/pagadores/get-admin-id";

export type RecentTransaction = {
	id: string;
	name: string;
	amount: number;
	purchaseDate: Date;
	cardLogo: string | null;
	accountLogo: string | null;
};

export type RecentTransactionsData = {
	transactions: RecentTransaction[];
};

export async function fetchRecentTransactions(
	userIds: string[],
	period: string,
): Promise<RecentTransactionsData> {
	if (userIds.length === 0) {
		return { transactions: [] };
	}

	const adminPagadorId =
		userIds.length === 1 ? await getAdminPagadorId(userIds[0]) : null;

	if (userIds.length === 1 && !adminPagadorId) {
		return { transactions: [] };
	}

	const userIdCondition =
		userIds.length === 1
			? eq(lancamentos.userId, userIds[0])
			: inArray(lancamentos.userId, userIds);

	const whereConditions = [
		userIdCondition,
		eq(lancamentos.period, period),
		eq(lancamentos.transactionType, "Despesa"),
		...(adminPagadorId ? [eq(lancamentos.pagadorId, adminPagadorId)] : []),
		or(
			isNull(lancamentos.note),
			and(
				sql`${lancamentos.note} != ${INITIAL_BALANCE_NOTE}`,
				sql`${lancamentos.note} NOT LIKE ${`${ACCOUNT_AUTO_INVOICE_NOTE_PREFIX}%`}`,
			),
		),
	];

	const results = await dbRead
		.select({
			id: lancamentos.id,
			name: lancamentos.name,
			amount: lancamentos.amount,
			purchaseDate: lancamentos.purchaseDate,
			cardLogo: cartoes.logo,
			accountLogo: contas.logo,
			note: lancamentos.note,
		})
		.from(lancamentos)
		.leftJoin(cartoes, eq(lancamentos.cartaoId, cartoes.id))
		.leftJoin(contas, eq(lancamentos.contaId, contas.id))
		.where(and(...whereConditions))
		.orderBy(desc(lancamentos.purchaseDate), desc(lancamentos.createdAt))
		.limit(5);

	const transactions = results.map((row): RecentTransaction => {
		return {
			id: row.id,
			name: row.name,
			amount: Math.abs(toNumber(row.amount)),
			purchaseDate: row.purchaseDate,
			cardLogo: row.cardLogo,
			accountLogo: row.accountLogo,
		};
	});

	return {
		transactions,
	};
}
