import {
	and,
	asc,
	eq,
	gte,
	ilike,
	inArray,
	isNull,
	lte,
	ne,
	not,
	or,
	sql,
	sum,
} from "drizzle-orm";
import { chartOfAccounts, contas, lancamentos } from "@/db/schema";
import {
	ACCOUNT_AUTO_INVOICE_NOTE_PREFIX,
	INITIAL_BALANCE_NOTE,
} from "@/lib/accounts/constants";
import { dbRead } from "@/lib/db";
import { getAdminPagadorId } from "@/lib/pagadores/get-admin-id";
import { safeToNumber } from "@/lib/utils/number";
import {
	addMonthsToPeriod,
	buildPeriodRange,
	comparePeriods,
	getPreviousPeriod,
} from "@/lib/utils/period";

const RECEITA = "Receita";
const DESPESA = "Despesa";
const TRANSFERENCIA = "Transferência";

type MetricPair = {
	current: number;
	previous: number;
};

export type DashboardCardMetrics = {
	period: string;
	previousPeriod: string;
	receitas: MetricPair;
	despesas: MetricPair;
	balanco: MetricPair;
	previsto: MetricPair;
};

type PeriodTotals = {
	receitas: number;
	despesas: number;
	balanco: number;
};

const createEmptyTotals = (): PeriodTotals => ({
	receitas: 0,
	despesas: 0,
	balanco: 0,
});

const ensurePeriodTotals = (
	store: Map<string, PeriodTotals>,
	period: string,
): PeriodTotals => {
	if (!store.has(period)) {
		store.set(period, createEmptyTotals());
	}
	const totals = store.get(period);
	// This should always exist since we just set it above
	if (!totals) {
		const emptyTotals = createEmptyTotals();
		store.set(period, emptyTotals);
		return emptyTotals;
	}
	return totals;
};

// Re-export for backward compatibility
export { getPreviousPeriod };

export async function fetchDashboardCardMetrics(
	userIds: string[],
	period: string,
): Promise<DashboardCardMetrics> {
	const previousPeriod = getPreviousPeriod(period);
	const primaryUserId = userIds[0];
	const adminPagadorId =
		userIds.length === 1 ? await getAdminPagadorId(primaryUserId) : null;
	if (userIds.length === 1 && !adminPagadorId) {
		return {
			period,
			previousPeriod,
			receitas: { current: 0, previous: 0 },
			despesas: { current: 0, previous: 0 },
			balanco: { current: 0, previous: 0 },
			previsto: { current: 0, previous: 0 },
		};
	}

	// Limitar scan histórico a 24 meses para evitar scans progressivamente mais lentos
	const startPeriod = addMonthsToPeriod(period, -24);

	const baseWhere = and(
		userIds.length === 1
			? eq(lancamentos.userId, userIds[0])
			: inArray(lancamentos.userId, userIds),
		...(adminPagadorId && userIds.length === 1
			? [eq(lancamentos.pagadorId, adminPagadorId)]
			: []),
		gte(lancamentos.period, startPeriod),
		lte(lancamentos.period, period),
		ne(lancamentos.transactionType, TRANSFERENCIA),
		or(
			isNull(lancamentos.note),
			not(ilike(lancamentos.note, `${ACCOUNT_AUTO_INVOICE_NOTE_PREFIX}%`)),
		),
		or(
			isNull(lancamentos.note),
			ne(lancamentos.note, INITIAL_BALANCE_NOTE),
			isNull(contas.excludeInitialBalanceFromIncome),
			eq(contas.excludeInitialBalanceFromIncome, false),
		),
	);

	const [receitaRows, despesaBrutaRows, deducoesRows] = await Promise.all([
		dbRead
			.select({
				period: lancamentos.period,
				totalAmount: sum(lancamentos.amount).as("total"),
			})
			.from(lancamentos)
			.leftJoin(contas, eq(lancamentos.contaId, contas.id))
			.where(and(baseWhere, eq(lancamentos.transactionType, RECEITA)))
			.groupBy(lancamentos.period)
			.orderBy(asc(lancamentos.period)),
		dbRead
			.select({
				period: lancamentos.period,
				total: sql<number>`coalesce(sum(abs(${lancamentos.amount})), 0)`,
			})
			.from(lancamentos)
			.leftJoin(contas, eq(lancamentos.contaId, contas.id))
			.leftJoin(
				chartOfAccounts,
				eq(lancamentos.chartOfAccountId, chartOfAccounts.id),
			)
			.where(
				and(
					baseWhere,
					eq(lancamentos.transactionType, DESPESA),
					or(
						eq(chartOfAccounts.isReducerAccount, false),
						isNull(chartOfAccounts.isReducerAccount),
					),
				),
			)
			.groupBy(lancamentos.period)
			.orderBy(asc(lancamentos.period)),
		dbRead
			.select({
				period: lancamentos.period,
				total: sql<number>`coalesce(sum(abs(${lancamentos.amount})), 0)`,
			})
			.from(lancamentos)
			.leftJoin(contas, eq(lancamentos.contaId, contas.id))
			.innerJoin(
				chartOfAccounts,
				eq(lancamentos.chartOfAccountId, chartOfAccounts.id),
			)
			.where(
				and(
					baseWhere,
					eq(lancamentos.transactionType, DESPESA),
					sql`${chartOfAccounts.isReducerAccount} = true`,
				),
			)
			.groupBy(lancamentos.period)
			.orderBy(asc(lancamentos.period)),
	]);

	const periodTotals = new Map<string, PeriodTotals>();

	for (const row of receitaRows) {
		if (!row.period) continue;
		const totals = ensurePeriodTotals(periodTotals, row.period);
		totals.receitas = safeToNumber(row.totalAmount);
	}

	for (const row of deducoesRows) {
		if (!row.period) continue;
		const totals = ensurePeriodTotals(periodTotals, row.period);
		totals.receitas += safeToNumber(row.total);
	}

	for (const row of despesaBrutaRows) {
		if (!row.period) continue;
		const totals = ensurePeriodTotals(periodTotals, row.period);
		totals.despesas = safeToNumber(row.total);
	}

	ensurePeriodTotals(periodTotals, period);
	ensurePeriodTotals(periodTotals, previousPeriod);

	const earliestPeriod =
		periodTotals.size > 0 ? Array.from(periodTotals.keys()).sort()[0] : period;

	const startRangePeriod =
		comparePeriods(earliestPeriod, previousPeriod) <= 0
			? earliestPeriod
			: previousPeriod;

	const periodRange = buildPeriodRange(startRangePeriod, period);
	const forecastByPeriod = new Map<string, number>();
	let runningForecast = 0;

	for (const key of periodRange) {
		const totals = ensurePeriodTotals(periodTotals, key);
		totals.balanco = totals.receitas - totals.despesas;
		runningForecast += totals.balanco;
		forecastByPeriod.set(key, runningForecast);
	}

	const currentTotals = ensurePeriodTotals(periodTotals, period);
	const previousTotals = ensurePeriodTotals(periodTotals, previousPeriod);

	return {
		period,
		previousPeriod,
		receitas: {
			current: currentTotals.receitas,
			previous: previousTotals.receitas,
		},
		despesas: {
			current: currentTotals.despesas,
			previous: previousTotals.despesas,
		},
		balanco: {
			current: currentTotals.balanco,
			previous: previousTotals.balanco,
		},
		previsto: {
			current: forecastByPeriod.get(period) ?? runningForecast,
			previous: forecastByPeriod.get(previousPeriod) ?? 0,
		},
	};
}
