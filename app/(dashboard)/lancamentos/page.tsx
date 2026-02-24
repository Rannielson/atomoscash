import { LancamentosPage } from "@/components/lancamentos/page/lancamentos-page";
import MonthNavigation from "@/components/month-picker/month-navigation";
import {
	chartOfAccountsTreeToSluggedFilters,
	getChartOfAccountsTree,
} from "@/lib/api/chart-of-accounts";
import { getCurrentCompany, getDataScope } from "@/lib/auth/company";
import { getUserId } from "@/lib/auth/server";
import {
	buildLancamentoWhere,
	buildOptionSets,
	buildSluggedFilters,
	buildSlugMaps,
	extractLancamentoSearchFilters,
	fetchLancamentoFilterSources,
	getSingleParam,
	mapLancamentosData,
	type ResolvedSearchParams,
} from "@/lib/lancamentos/page-helpers";
import { USE_MOCK_DATA } from "@/lib/mock/constants";
import { getMockLancamentosData } from "@/lib/mock/lancamentos-data";
import { parsePeriodParam } from "@/lib/utils/period";
import { getRecentEstablishmentsAction } from "./actions";
import { fetchCostCentersByCompany } from "@/app/(dashboard)/centro-custo/data";
import { fetchLancamentos } from "./data";

type PageSearchParams = Promise<ResolvedSearchParams>;

type PageProps = {
	searchParams?: PageSearchParams;
};

export default async function Page({ searchParams }: PageProps) {
	const userId = await getUserId();
	const resolvedSearchParams = searchParams ? await searchParams : undefined;

	const periodoParamRaw = getSingleParam(resolvedSearchParams, "periodo");
	const { period: selectedPeriod } = parsePeriodParam(periodoParamRaw);

	let lancamentosData;
	let pagadorOptions;
	let splitPagadorOptions;
	let defaultPagadorId;
	let contaOptions;
	let cartaoOptions;
	let chartOfAccountOptions;
	let chartOfAccountsTree: Awaited<ReturnType<typeof getChartOfAccountsTree>> | undefined;
	let costCenterOptions: { value: string; label: string }[];
	let pagadorFilterOptions;
	let chartOfAccountFilterOptions;
	let contaCartaoFilterOptions;
	let estabelecimentos;

	let companyId: string | null = null;
	if (USE_MOCK_DATA) {
		const mock = getMockLancamentosData();
		lancamentosData = mock.lancamentosData;
		costCenterOptions = [];
		pagadorOptions = mock.optionSets.pagadorOptions;
		splitPagadorOptions = mock.optionSets.splitPagadorOptions;
		defaultPagadorId = mock.optionSets.defaultPagadorId;
		contaOptions = mock.optionSets.contaOptions;
		cartaoOptions = mock.optionSets.cartaoOptions;
		chartOfAccountOptions = mock.optionSets.chartOfAccountOptions;
		pagadorFilterOptions = mock.optionSets.pagadorFilterOptions;
		chartOfAccountFilterOptions = mock.optionSets.chartOfAccountFilterOptions;
		contaCartaoFilterOptions = mock.optionSets.contaCartaoFilterOptions;
		estabelecimentos = mock.estabelecimentos;
	} else {
		const scope = await getDataScope(userId);
		const companyContext = await getCurrentCompany(userId);
		companyId = companyContext?.company.id ?? null;

		chartOfAccountsTree = [];
		let chartOfAccountFiltersRaw: { id: string; label: string; slug: string; type: string | null }[] = [];
		if (companyId) {
			try {
				chartOfAccountsTree = await getChartOfAccountsTree(companyId);
				chartOfAccountFiltersRaw = chartOfAccountsTreeToSluggedFilters(chartOfAccountsTree);
			} catch {
				// API indisponível ou sem plano; options vazios
			}
		}

		const searchFilters = extractLancamentoSearchFilters(resolvedSearchParams);
		const filterSources = await fetchLancamentoFilterSources(scope.userIds);
		const sluggedFilters = buildSluggedFilters({
			...filterSources,
			chartOfAccountFiltersRaw,
		});
		const slugMaps = buildSlugMaps(sluggedFilters);
		const filters = buildLancamentoWhere({
			userIds: scope.userIds,
			period: selectedPeriod,
			filters: searchFilters,
			slugMaps,
		});

		const lancamentoRows = await fetchLancamentos(filters);
		lancamentosData = mapLancamentosData(lancamentoRows);

		const optionSets = buildOptionSets({
			...sluggedFilters,
			pagadorRows: filterSources.pagadorRows,
		});
		pagadorOptions = optionSets.pagadorOptions;
		splitPagadorOptions = optionSets.splitPagadorOptions;
		defaultPagadorId = optionSets.defaultPagadorId;
		contaOptions = optionSets.contaOptions;
		cartaoOptions = optionSets.cartaoOptions;
		chartOfAccountOptions = optionSets.chartOfAccountOptions;
		costCenterOptions =
			companyId != null
				? (await fetchCostCentersByCompany(companyId)).map((c) => ({
						value: c.id,
						label: c.name,
					}))
				: [];
		pagadorFilterOptions = optionSets.pagadorFilterOptions;
		chartOfAccountFilterOptions = optionSets.chartOfAccountFilterOptions;
		contaCartaoFilterOptions = optionSets.contaCartaoFilterOptions;
		estabelecimentos = await getRecentEstablishmentsAction();
	}

	return (
		<main className="flex flex-col gap-6">
			<MonthNavigation />
			<LancamentosPage
				currentUserId={userId}
				lancamentos={lancamentosData}
				pagadorOptions={pagadorOptions}
				splitPagadorOptions={splitPagadorOptions}
				defaultPagadorId={defaultPagadorId}
				contaOptions={contaOptions}
				cartaoOptions={cartaoOptions}
				chartOfAccountOptions={chartOfAccountOptions}
				chartOfAccountsTree={chartOfAccountsTree}
				costCenterOptions={costCenterOptions}
				pagadorFilterOptions={pagadorFilterOptions}
				chartOfAccountFilterOptions={chartOfAccountFilterOptions}
				contaCartaoFilterOptions={contaCartaoFilterOptions}
				selectedPeriod={selectedPeriod}
				estabelecimentos={estabelecimentos}
				tenantId={companyId}
			/>
		</main>
	);
}
