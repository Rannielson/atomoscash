"use server";

import { fetchLancamentosByAccountScope } from "@/lib/relatorios/dre";
import { getUser } from "@/lib/auth/server";
import { getDataScope } from "@/lib/auth/company";

export type FetchDreLancamentosResult =
	| { success: true; data: Awaited<ReturnType<typeof fetchLancamentosByAccountScope>> }
	| { success: false; error: string };

export async function fetchDreLancamentosAction(
	period: string,
	codePrefix: string,
): Promise<FetchDreLancamentosResult> {
	try {
		const user = await getUser();
		const scope = await getDataScope(user.id);
		const tenantId = scope.company?.id ?? null;

		if (!tenantId) {
			return {
				success: false,
				error: "DRE requer empresa com plano de contas configurado.",
			};
		}

		const data = await fetchLancamentosByAccountScope(
			scope.userIds,
			tenantId,
			period,
			codePrefix,
		);

		return { success: true, data };
	} catch (err) {
		console.error("[fetchDreLancamentosAction]", err);
		return {
			success: false,
			error:
				err instanceof Error ? err.message : "Erro ao buscar lançamentos.",
		};
	}
}
