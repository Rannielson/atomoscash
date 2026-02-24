import { and, desc, eq, isNull, ne, or, type SQL } from "drizzle-orm";
import {
	cartoes,
	chartOfAccounts,
	contas,
	costCenters,
	lancamentos,
	pagadores,
	veiculos,
} from "@/db/schema";
import { INITIAL_BALANCE_NOTE } from "@/lib/accounts/constants";
import { db } from "@/lib/db";

export async function fetchLancamentos(filters: SQL[]) {
	try {
		const lancamentoRows = await db
			.select({
				lancamento: lancamentos,
				pagador: pagadores,
				conta: contas,
				cartao: cartoes,
				chartOfAccount: chartOfAccounts,
				costCenter: costCenters,
				veiculo: veiculos,
			})
			.from(lancamentos)
			.leftJoin(pagadores, eq(lancamentos.pagadorId, pagadores.id))
			.leftJoin(contas, eq(lancamentos.contaId, contas.id))
			.leftJoin(cartoes, eq(lancamentos.cartaoId, cartoes.id))
			.leftJoin(chartOfAccounts, eq(lancamentos.chartOfAccountId, chartOfAccounts.id))
			.leftJoin(costCenters, eq(lancamentos.costCenterId, costCenters.id))
			.leftJoin(veiculos, eq(lancamentos.veiculoId, veiculos.id))
			.where(
				and(
					...filters,
					// Excluir saldos iniciais de contas que têm excludeInitialBalanceFromIncome = true
					or(
						// Incluir sempre que note não for saldo inicial (note null retorna NULL em ne(), gerando exclusão indevida)
						isNull(lancamentos.note),
						ne(lancamentos.note, INITIAL_BALANCE_NOTE),
						isNull(contas.excludeInitialBalanceFromIncome),
						eq(contas.excludeInitialBalanceFromIncome, false),
					),
				),
			)
			.orderBy(desc(lancamentos.purchaseDate), desc(lancamentos.createdAt));

		// Transformar resultado para o formato esperado
		return lancamentoRows.map((row) => ({
			...row.lancamento,
			pagador: row.pagador,
			conta: row.conta,
			cartao: row.cartao,
			chartOfAccount: row.chartOfAccount,
			costCenter: row.costCenter,
			veiculo: row.veiculo,
		}));
	} catch (err) {
		const pgCause =
			err &&
			typeof err === "object" &&
			"cause" in err &&
			err.cause &&
			typeof (err.cause as { message?: string }).message === "string"
				? (err.cause as { message: string; code?: string }).message
				: "";
		console.error(
			"[fetchLancamentos] Erro no banco:",
			err instanceof Error ? err.message : String(err),
			pgCause ? `\nCausa: ${pgCause}` : "",
		);
		throw err;
	}
}
