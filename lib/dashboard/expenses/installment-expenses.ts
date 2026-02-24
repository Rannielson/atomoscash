import { and, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { lancamentos } from "@/db/schema";
import {
	ACCOUNT_AUTO_INVOICE_NOTE_PREFIX,
	INITIAL_BALANCE_NOTE,
} from "@/lib/accounts/constants";
import { toNumber } from "@/lib/dashboard/common";
import { dbRead } from "@/lib/db";
import { getAdminPagadorId } from "@/lib/pagadores/get-admin-id";

export type InstallmentExpense = {
	id: string;
	name: string;
	amount: number;
	paymentMethod: string;
	currentInstallment: number | null;
	installmentCount: number | null;
	dueDate: Date | null;
	purchaseDate: Date;
	period: string;
};

export type InstallmentExpensesData = {
	expenses: InstallmentExpense[];
};

export async function fetchInstallmentExpenses(
	userIds: string[],
	period: string,
): Promise<InstallmentExpensesData> {
	if (userIds.length === 0) {
		return { expenses: [] };
	}

	const adminPagadorId =
		userIds.length === 1 ? await getAdminPagadorId(userIds[0]) : null;

	if (userIds.length === 1 && !adminPagadorId) {
		return { expenses: [] };
	}

	const userIdCondition =
		userIds.length === 1
			? eq(lancamentos.userId, userIds[0])
			: inArray(lancamentos.userId, userIds);

	const rows = await dbRead
		.select({
			id: lancamentos.id,
			name: lancamentos.name,
			amount: lancamentos.amount,
			paymentMethod: lancamentos.paymentMethod,
			currentInstallment: lancamentos.currentInstallment,
			installmentCount: lancamentos.installmentCount,
			dueDate: lancamentos.dueDate,
			purchaseDate: lancamentos.purchaseDate,
			period: lancamentos.period,
		})
		.from(lancamentos)
		.where(
			and(
				userIdCondition,
				eq(lancamentos.period, period),
				eq(lancamentos.transactionType, "Despesa"),
				eq(lancamentos.condition, "Parcelado"),
				eq(lancamentos.isAnticipated, false),
				...(adminPagadorId ? [eq(lancamentos.pagadorId, adminPagadorId)] : []),
				or(
					isNull(lancamentos.note),
					and(
						sql`${lancamentos.note} != ${INITIAL_BALANCE_NOTE}`,
						sql`${lancamentos.note} NOT LIKE ${`${ACCOUNT_AUTO_INVOICE_NOTE_PREFIX}%`}`,
					),
				),
			),
		)
		.orderBy(desc(lancamentos.purchaseDate), desc(lancamentos.createdAt));

	const expenses = rows
		.map(
			(row): InstallmentExpense => ({
				id: row.id,
				name: row.name,
				amount: Math.abs(toNumber(row.amount)),
				paymentMethod: row.paymentMethod,
				currentInstallment: row.currentInstallment,
				installmentCount: row.installmentCount,
				dueDate: row.dueDate ?? null,
				purchaseDate: row.purchaseDate,
				period: row.period,
			}),
		)
		.sort((a, b) => {
			// Calcula parcelas restantes para cada item
			const remainingA =
				a.installmentCount && a.currentInstallment
					? a.installmentCount - a.currentInstallment
					: 0;
			const remainingB =
				b.installmentCount && b.currentInstallment
					? b.installmentCount - b.currentInstallment
					: 0;

			// Ordena do menor número de parcelas restantes para o maior
			return remainingA - remainingB;
		});

	return {
		expenses,
	};
}
