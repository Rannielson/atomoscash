import { and, desc, eq, inArray, lt, type SQL, sql } from "drizzle-orm";
import { contas, lancamentos, pagadores } from "@/db/schema";
import { INITIAL_BALANCE_NOTE } from "@/lib/accounts/constants";
import { db } from "@/lib/db";
import { PAGADOR_ROLE_ADMIN } from "@/lib/pagadores/constants";

export type AccountSummaryData = {
	openingBalance: number;
	currentBalance: number;
	totalIncomes: number;
	totalExpenses: number;
};

export async function fetchAccountData(userIds: string[], contaId: string) {
	const contaUserIdCond =
		userIds.length === 1 ? eq(contas.userId, userIds[0]) : inArray(contas.userId, userIds);

	const account = await db.query.contas.findFirst({
		columns: {
			id: true,
			name: true,
			accountType: true,
			status: true,
			initialBalance: true,
			logo: true,
			note: true,
		},
		where: and(eq(contas.id, contaId), contaUserIdCond),
	});

	return account;
}

export async function fetchAccountSummary(
	userIds: string[],
	contaId: string,
	selectedPeriod: string,
): Promise<AccountSummaryData> {
	const [periodSummary] = await db
		.select({
			netAmount: sql<number>`
        coalesce(
          sum(
            case
              when ${lancamentos.note} = ${INITIAL_BALANCE_NOTE} then 0
              else ${lancamentos.amount}
            end
          ),
          0
        )
      `,
			incomes: sql<number>`
        coalesce(
          sum(
            case
              when ${lancamentos.note} = ${INITIAL_BALANCE_NOTE} then 0
              when ${lancamentos.transactionType} = 'Receita' then ${lancamentos.amount}
              else 0
            end
          ),
          0
        )
      `,
			expenses: sql<number>`
        coalesce(
          sum(
            case
              when ${lancamentos.note} = ${INITIAL_BALANCE_NOTE} then 0
              when ${lancamentos.transactionType} = 'Despesa' then ${lancamentos.amount}
              else 0
            end
          ),
          0
        )
      `,
		})
		.from(lancamentos)
		.innerJoin(pagadores, eq(lancamentos.pagadorId, pagadores.id))
		.where(
			and(
				userIds.length === 1
					? eq(lancamentos.userId, userIds[0])
					: inArray(lancamentos.userId, userIds),
				eq(lancamentos.contaId, contaId),
				eq(lancamentos.period, selectedPeriod),
				eq(lancamentos.isSettled, true),
				eq(pagadores.role, PAGADOR_ROLE_ADMIN),
			),
		);

	const [previousRow] = await db
		.select({
			previousMovements: sql<number>`
        coalesce(
          sum(
            case
              when ${lancamentos.note} = ${INITIAL_BALANCE_NOTE} then 0
              else ${lancamentos.amount}
            end
          ),
          0
        )
      `,
		})
		.from(lancamentos)
		.innerJoin(pagadores, eq(lancamentos.pagadorId, pagadores.id))
		.where(
			and(
				userIds.length === 1
					? eq(lancamentos.userId, userIds[0])
					: inArray(lancamentos.userId, userIds),
				eq(lancamentos.contaId, contaId),
				lt(lancamentos.period, selectedPeriod),
				eq(lancamentos.isSettled, true),
				eq(pagadores.role, PAGADOR_ROLE_ADMIN),
			),
		);

	const account = await fetchAccountData(userIds, contaId);
	if (!account) {
		throw new Error("Account not found");
	}

	const initialBalance = Number(account.initialBalance ?? 0);
	const previousMovements = Number(previousRow?.previousMovements ?? 0);
	const openingBalance = initialBalance + previousMovements;
	const netAmount = Number(periodSummary?.netAmount ?? 0);
	const totalIncomes = Number(periodSummary?.incomes ?? 0);
	const totalExpenses = Math.abs(Number(periodSummary?.expenses ?? 0));
	const currentBalance = openingBalance + netAmount;

	return {
		openingBalance,
		currentBalance,
		totalIncomes,
		totalExpenses,
	};
}

export async function fetchAccountLancamentos(
	filters: SQL[],
	settledOnly = true,
) {
	const allFilters = settledOnly
		? [...filters, eq(lancamentos.isSettled, true)]
		: filters;

	return db.query.lancamentos.findMany({
		where: and(...allFilters),
		with: {
			pagador: true,
			conta: true,
			cartao: true,
			categoria: true,
			costCenter: true,
		},
		orderBy: desc(lancamentos.purchaseDate),
	});
}
