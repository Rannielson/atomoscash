import { DreReportPage } from "@/components/relatorios/dre-report-page";
import { getUserId } from "@/lib/auth/server";
import { getDataScope } from "@/lib/auth/company";
import {
	fetchDreMonthlyData,
	type DreMonthlyData,
} from "@/lib/relatorios/dre";
import { parsePeriodParam } from "@/lib/utils/period";

type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

type PageProps = {
	searchParams?: PageSearchParams;
};

const getSingleParam = (
	params: Record<string, string | string[] | undefined> | undefined,
	key: string,
): string | null => {
	const value = params?.[key];
	if (!value) return null;
	return Array.isArray(value) ? (value[0] ?? null) : value;
};

const EMPTY_DRE_DATA: DreMonthlyData = {
	period: "",
	receitaTotal: 0,
	receitas: { title: "RECEITAS", lines: [], total: 0, totalPercent: 0 },
	deducoesReceita: {
		title: "(-) Deduções / Devoluções",
		lines: [],
		total: 0,
		totalPercent: 0,
	},
	receitaLiquida: 0,
	receitaLiquidaPercent: 0,
	despesas: { title: "CUSTOS E DESPESAS", lines: [], total: 0, totalPercent: 0 },
	deducoesDespesa: {
		title: "(-) Deduções (ex: Franquias Recebidas)",
		lines: [],
		total: 0,
		totalPercent: 0,
	},
	totalDespesas: 0,
	totalDespesasPercent: 0,
	resultado: 0,
	resultadoPercent: 0,
};

export default async function Page({ searchParams }: PageProps) {
	const resolvedSearchParams = searchParams ? await searchParams : undefined;
	const periodoParam = getSingleParam(resolvedSearchParams, "periodo");
	const { period: selectedPeriod } = parsePeriodParam(periodoParam);

	const userId = await getUserId();
	const scope = await getDataScope(userId);
	const tenantId = scope.company?.id ?? null;
	const hasCompany = Boolean(tenantId);

	let data: DreMonthlyData;
	try {
		data = await fetchDreMonthlyData(
			scope.userIds,
			tenantId,
			selectedPeriod,
		);
	} catch (err) {
		console.error("[DRE] Erro ao buscar dados:", err);
		data = { ...EMPTY_DRE_DATA, period: selectedPeriod };
	}

	return (
		<main className="flex flex-col gap-6">
			<DreReportPage
				data={data}
				period={selectedPeriod}
				hasCompany={hasCompany}
			/>
		</main>
	);
}
