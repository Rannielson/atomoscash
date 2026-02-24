/**
 * Dados mockados do dashboard para validação visual
 * Compatível com os tipos retornados por fetchDashboardData
 */

import type { DashboardData } from "@/lib/dashboard/fetch-dashboard-data";
import { getPreviousPeriod } from "@/lib/utils/period";

const PERIOD = "2025-02";
const PREV_PERIOD = getPreviousPeriod(PERIOD);

export const mockDashboardMetrics = {
	period: PERIOD,
	previousPeriod: PREV_PERIOD,
	receitas: { current: 45800, previous: 42100 },
	despesas: { current: 31200, previous: 28900 },
	balanco: { current: 14600, previous: 13200 },
	previsto: { current: 38500, previous: 24000 },
};

const today = new Date();
const next7Days = () => {
	const dates: string[] = [];
	for (let i = 0; i < 7; i++) {
		const d = new Date(today);
		d.setDate(d.getDate() + i);
		dates.push(d.toISOString().slice(0, 10));
	}
	return dates;
};

export const mockSinistralidadeData = {
	percentual: 68.5,
	totalSinistros: 18500,
	receitaMensalidades: 27000,
};

export const mockFluxoCaixaDiarioData = {
	dias: next7Days().map((date, i) => ({
		date,
		inflows: 1200 + i * 300,
		outflows: 800 + i * 200,
	})),
};

export const mockMaioresGastosParetoData = {
	items: [
		{ code: "2.1", name: "Indenizações", total: 12500 },
		{ code: "2.2", name: "Reparos", total: 5200 },
		{ code: "2.3", name: "Logística", total: 800 },
		{ code: "3.1", name: "Administrativo", total: 4200 },
		{ code: "3.2", name: "Marketing", total: 1500 },
	],
};

export const mockPontoEquilibrioData = {
	faltam: 5200,
	despesasTotal: 31200,
	receitasConfirmadas: 26000,
	coberto: false,
};

export const mockMargemPorPlacaData = {
	margemPorPlaca: null,
	comparativoMesAnterior: null,
};

export const mockRiscoOrigemData = {
	items: [] as {
		origem: string;
		custoLiquido: number;
		percentualReceita: number;
		costCenterId: string | null;
	}[],
};

export function getMockDashboardData(_userId: string, _period: string): DashboardData {
	return {
		metrics: mockDashboardMetrics,
		sinistralidadeData: mockSinistralidadeData,
		fluxoCaixaDiarioData: mockFluxoCaixaDiarioData,
		maioresGastosParetoData: mockMaioresGastosParetoData,
		pontoEquilibrioData: mockPontoEquilibrioData,
		margemPorPlacaData: mockMargemPorPlacaData,
		riscoOrigemData: mockRiscoOrigemData,
	};
}
