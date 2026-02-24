"use server";

import { and, desc, eq, inArray } from "drizzle-orm";
import {
	cartoes,
	chartOfAccounts,
	contas,
	costCenters,
	lancamentos,
	pagadores,
	veiculos,
} from "@/db/schema";
import { mapLancamentosData } from "@/lib/lancamentos/page-helpers";
import { getDataScope } from "@/lib/auth/company";
import { getUser } from "@/lib/auth/server";
import {
	fetchRiscoOrigemDRE,
	type RiscoOrigemDreData,
} from "@/lib/dashboard/risco-origem-dre";
import { dbRead } from "@/lib/db";
import type { LancamentoItem } from "@/components/lancamentos/types";

export async function fetchRiscoOrigemDREAction(
	period: string,
	costCenterId: string,
	origemNome: string,
): Promise<{ success: true; data: RiscoOrigemDreData } | { success: false; error: string }> {
	try {
		const user = await getUser();
		const scope = await getDataScope(user.id);
		if (scope.userIds.length === 0) {
			return { success: false, error: "Sem acesso" };
		}
		const data = await fetchRiscoOrigemDRE(
			scope.userIds,
			period,
			costCenterId,
			origemNome,
		);
		if (!data) return { success: false, error: "Nenhum dado encontrado" };
		return { success: true, data };
	} catch (e) {
		console.error("[fetchRiscoOrigemDREAction]", e);
		return {
			success: false,
			error: e instanceof Error ? e.message : "Erro ao buscar DRE",
		};
	}
}

export async function fetchLancamentosPorCategoriaAction(
	period: string,
	costCenterId: string,
	chartOfAccountId: string,
): Promise<
	| { success: true; data: LancamentoItem[] }
	| { success: false; error: string }
> {
	try {
		const user = await getUser();
		const scope = await getDataScope(user.id);
		if (scope.userIds.length === 0) {
			return { success: false, error: "Sem acesso" };
		}
		const userIdCond =
			scope.userIds.length === 1
				? eq(lancamentos.userId, scope.userIds[0])
				: inArray(lancamentos.userId, scope.userIds);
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
					eq(lancamentos.period, period),
					eq(lancamentos.costCenterId, costCenterId),
					eq(lancamentos.chartOfAccountId, chartOfAccountId),
					eq(lancamentos.transactionType, "Despesa"),
					eq(lancamentos.isSettled, true),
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

		// Enriquecer com placa, modelo, nome do associado para exibição no DRE e detalhamento
		const enriched = mapped.map((l, i) => {
			const row = rows[i];
			const v = row?.veiculo;
			const placa = v?.placa ?? l.placaOuChassi ?? null;
			const nomeAssociado = v?.nomeAssociado ?? v?.nomeVoluntario ?? null;
			const placaENome =
				placa && nomeAssociado
					? `${placa} — ${nomeAssociado}`
					: placa || nomeAssociado || null;
			return {
				...l,
				displayLabel: placaENome ?? l.name,
				veiculoPlaca: placa ?? null,
				veiculoModelo: v?.modelo ?? null,
				veiculoNomeAssociado: nomeAssociado ?? null,
			};
		});

		return { success: true, data: enriched };
	} catch (e) {
		console.error("[fetchLancamentosPorCategoriaAction]", e);
		return {
			success: false,
			error: e instanceof Error ? e.message : "Erro ao buscar lançamentos",
		};
	}
}
