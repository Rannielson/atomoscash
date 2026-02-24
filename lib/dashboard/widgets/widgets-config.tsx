import {
	RiBarChart2Line,
	RiLineChartLine,
	RiPieChartLine,
	RiScalesLine,
	RiCarLine,
	RiGroupLine,
} from "@remixicon/react";
import type { ReactNode } from "react";
import {
	SinistralidadeDetailContent,
	SinistralidadeWidget,
} from "@/components/dashboard/sinistralidade-widget";
import {
	FluxoCaixaDetailContent,
	FluxoCaixaWidget,
} from "@/components/dashboard/fluxo-caixa-widget";
import {
	MaioresGastosDetailContent,
	MaioresGastosWidget,
} from "@/components/dashboard/maiores-gastos-widget";
import {
	PontoEquilibrioDetailContent,
	PontoEquilibrioWidget,
} from "@/components/dashboard/ponto-equilibrio-widget";
import {
	MargemPlacaDetailContent,
	MargemPlacaWidget,
} from "@/components/dashboard/margem-placa-widget";
import {
	RiscoOrigemDetailContent,
	RiscoOrigemWidget,
} from "@/components/dashboard/risco-origem-widget";
import type { DashboardData } from "@/lib/dashboard/fetch-dashboard-data";

const DEFAULT_SINISTRALIDADE = {
	percentual: 0,
	totalSinistros: 0,
	receitaMensalidades: 0,
};

export type WidgetConfig = {
	id: string;
	title: string;
	subtitle: string;
	icon: ReactNode;
	component: (props: { data: DashboardData; period: string }) => ReactNode;
	action?: ReactNode;
	/** Conteúdo do modal de detalhamento ao clicar no card */
	detailContent?: (props: {
		data: DashboardData;
		period: string;
	}) => ReactNode;
};

export const widgetsConfig: WidgetConfig[] = [
	{
		id: "sinistralidade",
		title: "Índice de Sinistralidade",
		subtitle: "Sinistros vs. receita de mensalidades",
		icon: <RiBarChart2Line className="size-4" />,
		component: ({ data }) => {
			const sd = data.sinistralidadeData ?? DEFAULT_SINISTRALIDADE;
			return (
				<SinistralidadeWidget
					percentual={sd.percentual}
					totalSinistros={sd.totalSinistros}
					receitaMensalidades={sd.receitaMensalidades}
				/>
			);
		},
		detailContent: ({ data }) => {
			const sd = data.sinistralidadeData ?? DEFAULT_SINISTRALIDADE;
			return (
				<SinistralidadeDetailContent
					percentual={sd.percentual}
					totalSinistros={sd.totalSinistros}
					receitaMensalidades={sd.receitaMensalidades}
				/>
			);
		},
	},
	{
		id: "fluxo-caixa-diario",
		title: "Fluxo de Caixa",
		subtitle: "Próximos 7 dias",
		icon: <RiLineChartLine className="size-4" />,
		component: ({ data }) => (
			<FluxoCaixaWidget dias={data.fluxoCaixaDiarioData.dias} />
		),
		detailContent: ({ data }) => (
			<FluxoCaixaDetailContent dias={data.fluxoCaixaDiarioData.dias} />
		),
	},
	{
		id: "maiores-gastos",
		title: "Maiores Gastos",
		subtitle: "Top 5 categorias do mês",
		icon: <RiPieChartLine className="size-4" />,
		component: ({ data }) => (
			<MaioresGastosWidget items={data.maioresGastosParetoData.items} />
		),
		detailContent: ({ data }) => (
			<MaioresGastosDetailContent items={data.maioresGastosParetoData.items} />
		),
	},
	{
		id: "ponto-equilibrio",
		title: "Ponto de Equilíbrio",
		subtitle: "Meta para cobrir custos",
		icon: <RiScalesLine className="size-4" />,
		component: ({ data }) => (
			<PontoEquilibrioWidget
				faltam={data.pontoEquilibrioData.faltam}
				coberto={data.pontoEquilibrioData.coberto}
				despesasTotal={data.pontoEquilibrioData.despesasTotal}
				receitasConfirmadas={data.pontoEquilibrioData.receitasConfirmadas}
			/>
		),
		detailContent: ({ data }) => (
			<PontoEquilibrioDetailContent
				faltam={data.pontoEquilibrioData.faltam}
				coberto={data.pontoEquilibrioData.coberto}
				despesasTotal={data.pontoEquilibrioData.despesasTotal}
				receitasConfirmadas={data.pontoEquilibrioData.receitasConfirmadas}
			/>
		),
	},
	{
		id: "margem-placa",
		title: "Margem por Placa",
		subtitle: "Contribuição por veículo",
		icon: <RiCarLine className="size-4" />,
		component: ({ data }) => (
			<MargemPlacaWidget
				margemPorPlaca={data.margemPorPlacaData.margemPorPlaca}
				comparativoMesAnterior={
					data.margemPorPlacaData.comparativoMesAnterior
				}
			/>
		),
		detailContent: ({ data }) => (
			<MargemPlacaDetailContent
				margemPorPlaca={data.margemPorPlacaData.margemPorPlaca}
				comparativoMesAnterior={
					data.margemPorPlacaData.comparativoMesAnterior
				}
			/>
		),
	},
	{
		id: "risco-origem",
		title: "Risco por Origem",
		subtitle: "Lucratividade por vendedor/regional",
		icon: <RiGroupLine className="size-4" />,
		component: ({ data, period }) => (
			<RiscoOrigemWidget
				items={data.riscoOrigemData?.items ?? []}
				receitaTotal={data.sinistralidadeData?.receitaMensalidades ?? 0}
				period={period}
			/>
		),
		detailContent: ({ data, period }) => (
			<RiscoOrigemDetailContent
				items={data.riscoOrigemData?.items ?? []}
				receitaTotal={data.sinistralidadeData?.receitaMensalidades ?? 0}
				period={period}
			/>
		),
	},
];
