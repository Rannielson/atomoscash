import { and, desc, eq, ilike, inArray, isNull, ne, or } from "drizzle-orm";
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
import type { LancamentoItem } from "@/components/lancamentos/types";
import { mapLancamentosData } from "@/lib/lancamentos/page-helpers";
import { dbRead } from "@/lib/db";

export type CustoPorVeiculoFilters = {
	search: string;
	companyId: string | null;
};

/**
 * Busca veículos por placa, chassi ou nome (associado/voluntário).
 * Se searchTerm for vazio, retorna todos os veículos da empresa.
 */
export async function searchVeiculosByTerm(
	companyId: string,
	searchTerm: string,
): Promise<{ id: string }[]> {
	const conditions = [eq(veiculos.companyId, companyId)];

	if (searchTerm?.trim()) {
		const term = `%${searchTerm.trim()}%`;
		conditions.push(
			or(
				ilike(veiculos.placa, term),
				ilike(veiculos.chassi, term),
				ilike(veiculos.nomeAssociado, term),
				ilike(veiculos.nomeVoluntario, term),
			)!,
		);
	}

	const rows = await dbRead
		.select({ id: veiculos.id })
		.from(veiculos)
		.where(and(...conditions));
	return rows;
}

/**
 * Busca lançamentos vinculados a veículos, com dados do veículo.
 */
export async function fetchLancamentosPorVeiculos(
	userIds: string[],
	veiculoIds: string[],
): Promise<LancamentoItem[]> {
	if (veiculoIds.length === 0) return [];

	const userIdCond =
		userIds.length === 1
			? eq(lancamentos.userId, userIds[0])
			: inArray(lancamentos.userId, userIds);

	const rows = await dbRead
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
				userIdCond,
				inArray(lancamentos.veiculoId, veiculoIds),
				or(
					isNull(lancamentos.note),
					ne(lancamentos.note, INITIAL_BALANCE_NOTE),
					isNull(contas.excludeInitialBalanceFromIncome),
					eq(contas.excludeInitialBalanceFromIncome, false),
				),
			),
		)
		.orderBy(desc(lancamentos.purchaseDate), desc(lancamentos.createdAt));

	const mapped = mapLancamentosData(
		rows.map((r) => ({
			...r.lancamento,
			pagador: r.pagador,
			conta: r.conta,
			cartao: r.cartao,
			chartOfAccount: r.chartOfAccount,
			costCenter: r.costCenter,
			veiculo: r.veiculo,
		})),
	);

	return mapped;
}

