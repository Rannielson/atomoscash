import { and, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { categorias, contas, lancamentos, orcamentos } from "@/db/schema";
import {
	ACCOUNT_AUTO_INVOICE_NOTE_PREFIX,
	INITIAL_BALANCE_NOTE,
} from "@/lib/accounts/constants";
import { dbRead } from "@/lib/db";
import { getAdminPagadorId } from "@/lib/pagadores/get-admin-id";
import { calculatePercentageChange } from "@/lib/utils/math";
import { safeToNumber } from "@/lib/utils/number";
import { getPreviousPeriod } from "@/lib/utils/period";

export type CategoryIncomeItem = {
	categoryId: string;
	categoryName: string;
	categoryIcon: string | null;
	currentAmount: number;
	previousAmount: number;
	percentageChange: number | null;
	percentageOfTotal: number;
	budgetAmount: number | null;
	budgetUsedPercentage: number | null;
};

export type IncomeByCategoryData = {
	categories: CategoryIncomeItem[];
	currentTotal: number;
	previousTotal: number;
};

export async function fetchIncomeByCategory(
	userIds: string[],
	period: string,
): Promise<IncomeByCategoryData> {
	if (userIds.length === 0) {
		return { categories: [], currentTotal: 0, previousTotal: 0 };
	}

	const previousPeriod = getPreviousPeriod(period);

	const adminPagadorId =
		userIds.length === 1 ? await getAdminPagadorId(userIds[0]) : null;

	if (userIds.length === 1 && !adminPagadorId) {
		return { categories: [], currentTotal: 0, previousTotal: 0 };
	}

	const lancamentosUserIdCond =
		userIds.length === 1
			? eq(lancamentos.userId, userIds[0])
			: inArray(lancamentos.userId, userIds);
	const orcamentosUserIdCond =
		userIds.length === 1
			? eq(orcamentos.userId, userIds[0])
			: inArray(orcamentos.userId, userIds);

	// Single query: GROUP BY categoriaId + period for both current and previous periods
	const [rows, budgetRows] = await Promise.all([
		dbRead
			.select({
				categoryId: categorias.id,
				categoryName: categorias.name,
				categoryIcon: categorias.icon,
				period: lancamentos.period,
				total: sql<number>`coalesce(sum(${lancamentos.amount}), 0)`,
			})
			.from(lancamentos)
			.innerJoin(categorias, eq(lancamentos.categoriaId, categorias.id))
			.leftJoin(contas, eq(lancamentos.contaId, contas.id))
			.where(
				and(
					lancamentosUserIdCond,
					...(adminPagadorId ? [eq(lancamentos.pagadorId, adminPagadorId)] : []),
					inArray(lancamentos.period, [period, previousPeriod]),
					eq(lancamentos.transactionType, "Receita"),
					eq(categorias.type, "receita"),
					or(
						isNull(lancamentos.note),
						sql`${lancamentos.note} NOT LIKE ${`${ACCOUNT_AUTO_INVOICE_NOTE_PREFIX}%`}`,
					),
					// Excluir saldos iniciais se a conta tiver o flag ativo
					or(
						isNull(lancamentos.note),
						ne(lancamentos.note, INITIAL_BALANCE_NOTE),
						isNull(contas.excludeInitialBalanceFromIncome),
						eq(contas.excludeInitialBalanceFromIncome, false),
					),
				),
			)
			.groupBy(
				categorias.id,
				categorias.name,
				categorias.icon,
				lancamentos.period,
			),
		dbRead
			.select({
				categoriaId: orcamentos.categoriaId,
				amount: orcamentos.amount,
			})
			.from(orcamentos)
			.where(and(orcamentosUserIdCond, eq(orcamentos.period, period))),
	]);

	// Build budget lookup
	const budgetMap = new Map<string, number>();
	for (const row of budgetRows) {
		if (row.categoriaId) {
			budgetMap.set(row.categoriaId, safeToNumber(row.amount));
		}
	}

	// Build category data from grouped results
	const categoryMap = new Map<
		string,
		{
			name: string;
			icon: string | null;
			current: number;
			previous: number;
		}
	>();

	for (const row of rows) {
		const entry = categoryMap.get(row.categoryId) ?? {
			name: row.categoryName,
			icon: row.categoryIcon,
			current: 0,
			previous: 0,
		};

		const amount = Math.abs(safeToNumber(row.total));
		if (row.period === period) {
			entry.current = amount;
		} else {
			entry.previous = amount;
		}
		categoryMap.set(row.categoryId, entry);
	}

	// Calculate totals
	let currentTotal = 0;
	let previousTotal = 0;
	for (const entry of categoryMap.values()) {
		currentTotal += entry.current;
		previousTotal += entry.previous;
	}

	// Build result
	const categories: CategoryIncomeItem[] = [];
	for (const [categoryId, entry] of categoryMap) {
		const percentageChange = calculatePercentageChange(
			entry.current,
			entry.previous,
		);
		const percentageOfTotal =
			currentTotal > 0 ? (entry.current / currentTotal) * 100 : 0;

		const budgetAmount = budgetMap.get(categoryId) ?? null;
		const budgetUsedPercentage =
			budgetAmount && budgetAmount > 0
				? (entry.current / budgetAmount) * 100
				: null;

		categories.push({
			categoryId,
			categoryName: entry.name,
			categoryIcon: entry.icon,
			currentAmount: entry.current,
			previousAmount: entry.previous,
			percentageChange,
			percentageOfTotal,
			budgetAmount,
			budgetUsedPercentage,
		});
	}

	// Ordena por valor atual (maior para menor)
	categories.sort((a, b) => b.currentAmount - a.currentAmount);

	return {
		categories,
		currentTotal,
		previousTotal,
	};
}
