import { unstable_cache } from "next/cache";
import { getDataScope } from "@/lib/auth/company";
import { fetchDashboardCardMetrics } from "./metrics";
import { fetchSinistralidadeIndex } from "./sinistralidade";
import { fetchFluxoCaixaDiario } from "./fluxo-caixa-diario";
import { fetchMaioresGastosPareto } from "./maiores-gastos-pareto";
import { fetchPontoEquilibrio } from "./ponto-equilibrio";
import { fetchMargemPorPlaca } from "./margem-por-placa";
import { fetchRiscoOrigem } from "./risco-origem";

async function fetchDashboardDataInternal(
	userIds: string[],
	period: string,
) {
	const [
		metrics,
		sinistralidadeData,
		fluxoCaixaDiarioData,
		maioresGastosParetoData,
		pontoEquilibrioData,
		margemPorPlacaData,
	] = await Promise.all([
		fetchDashboardCardMetrics(userIds, period),
		fetchSinistralidadeIndex(userIds, period),
		fetchFluxoCaixaDiario(userIds),
		fetchMaioresGastosPareto(userIds, period),
		fetchPontoEquilibrio(userIds, period),
		fetchMargemPorPlaca(userIds, period),
	]);

	let riscoOrigemData: Awaited<ReturnType<typeof fetchRiscoOrigem>> = {
		items: [],
	};
	try {
		riscoOrigemData = await fetchRiscoOrigem(
			userIds,
			period,
			sinistralidadeData.receitaMensalidades,
		);
	} catch (err) {
		console.error("[fetchRiscoOrigem] Erro ao buscar dados:", err);
	}

	return {
		metrics,
		sinistralidadeData,
		fluxoCaixaDiarioData,
		maioresGastosParetoData,
		pontoEquilibrioData,
		margemPorPlacaData,
		riscoOrigemData,
	};
}

/**
 * Cached dashboard data fetcher.
 * Uses unstable_cache with tags for revalidation on mutations.
 * Com empresa: cache por companyId. Sem empresa: cache por userId.
 */
export async function fetchDashboardData(userId: string, period: string) {
	const scope = await getDataScope(userId);
	const cacheKey = scope.company
		? `dashboard-company-${scope.company.id}-${period}`
		: `dashboard-${userId}-${period}`;

	return unstable_cache(
		() => fetchDashboardDataInternal(scope.userIds, period),
		[cacheKey],
		{
			tags: [
				"dashboard",
				scope.company
					? `dashboard-company-${scope.company.id}`
					: `dashboard-${userId}`,
			],
			revalidate: 120,
		},
	)();
}

export type DashboardData = Awaited<ReturnType<typeof fetchDashboardData>>;
