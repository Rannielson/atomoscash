
export type MargemPorPlacaData = {
	margemPorPlaca: number | null;
	comparativoMesAnterior: number | null;
};

/**
 * Fase 1: retorna null até termos veículos e dados completos.
 * Fórmula: Mensalidade média - (Custo sinistro prop. + Rastreador + Impostos + Comissão)
 */
export async function fetchMargemPorPlaca(
	_userIds: string[],
	period: string,
): Promise<MargemPorPlacaData> {
	// TODO: quando tivermos veículos vinculados, calcular:
	// - totalReceitaMensalidades / qtdPlacas
	// - totalCustosSinistros / qtdPlacas, etc.
	return {
		margemPorPlaca: null,
		comparativoMesAnterior: null,
	};
}
