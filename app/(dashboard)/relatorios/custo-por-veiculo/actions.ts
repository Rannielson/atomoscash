"use server";

import {
	fetchLancamentosPorVeiculos,
	searchVeiculosByTerm,
} from "@/lib/relatorios/custo-por-veiculo";
import { getDataScope } from "@/lib/auth/company";
import { getUser } from "@/lib/auth/server";
import type { LancamentoItem } from "@/components/lancamentos/types";

export type CustoPorVeiculoResult =
	| { success: true; data: LancamentoItem[]; veiculoCount: number }
	| { success: false; error: string };

export async function searchCustoPorVeiculoAction(
	search: string,
	companyId: string | null,
): Promise<CustoPorVeiculoResult> {
	try {
		const user = await getUser();
		const scope = await getDataScope(user.id);
		if (scope.userIds.length === 0) {
			return { success: false, error: "Sem acesso" };
		}
		if (!companyId?.trim()) {
			return { success: false, error: "Empresa não selecionada" };
		}

		const veiculosFound = await searchVeiculosByTerm(companyId, search ?? "");
		if (veiculosFound.length === 0) {
			return { success: true, data: [], veiculoCount: 0 };
		}

		const veiculoIds = veiculosFound.map((v) => v.id);
		const lancamentos = await fetchLancamentosPorVeiculos(
			scope.userIds,
			veiculoIds,
		);

		return {
			success: true,
			data: lancamentos,
			veiculoCount: veiculosFound.length,
		};
	} catch (e) {
		console.error("[searchCustoPorVeiculoAction]", e);
		return {
			success: false,
			error: e instanceof Error ? e.message : "Erro ao buscar dados",
		};
	}
}
