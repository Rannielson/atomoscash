import { RiPencilLine } from "@remixicon/react";
import { notFound } from "next/navigation";
import { getRecentEstablishmentsAction } from "@/app/(dashboard)/lancamentos/actions";
import { AccountDialog } from "@/components/contas/account-dialog";
import { AccountStatementCard } from "@/components/contas/account-statement-card";
import type { Account } from "@/components/contas/types";
import { LancamentosPage as LancamentosSection } from "@/components/lancamentos/page/lancamentos-page";
import MonthNavigation from "@/components/month-picker/month-navigation";
import { Button } from "@/components/ui/button";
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
import { loadLogoOptions } from "@/lib/logo/options";
import { parsePeriodParam } from "@/lib/utils/period";
import {
	fetchAccountData,
	fetchAccountLancamentos,
	fetchAccountSummary,
} from "./data";

type PageSearchParams = Promise<ResolvedSearchParams>;

type PageProps = {
	params: Promise<{ contaId: string }>;
	searchParams?: PageSearchParams;
};

const capitalize = (value: string) =>
	value.length > 0 ? value[0]?.toUpperCase().concat(value.slice(1)) : value;

export default async function Page({ params, searchParams }: PageProps) {
	const { contaId } = await params;
	const userId = await getUserId();
	const scope = await getDataScope(userId);
	const resolvedSearchParams = searchParams ? await searchParams : undefined;

	const periodoParamRaw = getSingleParam(resolvedSearchParams, "periodo");
	const {
		period: selectedPeriod,
		monthName,
		year,
	} = parsePeriodParam(periodoParamRaw);

	const searchFilters = extractLancamentoSearchFilters(resolvedSearchParams);

	const account = await fetchAccountData(scope.userIds, contaId);

	if (!account) {
		notFound();
	}

	const companyContext = await getCurrentCompany(userId);
	const companyId = companyContext?.company.id ?? null;

	let chartOfAccountsTree: Awaited<ReturnType<typeof getChartOfAccountsTree>> = [];
	let chartOfAccountFiltersRaw: { id: string; label: string; slug: string; type: string | null }[] = [];
	if (companyId) {
		try {
			chartOfAccountsTree = await getChartOfAccountsTree(companyId);
			chartOfAccountFiltersRaw = chartOfAccountsTreeToSluggedFilters(chartOfAccountsTree);
		} catch {
			// API indisponível
		}
	}

	const [filterSources, logoOptions, accountSummary, estabelecimentos] =
		await Promise.all([
			fetchLancamentoFilterSources(scope.userIds),
			loadLogoOptions(),
			fetchAccountSummary(scope.userIds, contaId, selectedPeriod),
			getRecentEstablishmentsAction(),
		]);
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
		accountId: account.id,
	});

	const lancamentoRows = await fetchAccountLancamentos(filters);

	const lancamentosData = mapLancamentosData(lancamentoRows);

	const { openingBalance, currentBalance, totalIncomes, totalExpenses } =
		accountSummary;

	const periodLabel = `${capitalize(monthName)} de ${year}`;

	const accountDialogData: Account = {
		id: account.id,
		name: account.name,
		accountType: account.accountType,
		status: account.status,
		note: account.note,
		logo: account.logo,
		initialBalance: Number(account.initialBalance ?? 0),
		balance: currentBalance,
	};

	const {
		pagadorOptions,
		splitPagadorOptions,
		defaultPagadorId,
		contaOptions,
		cartaoOptions,
		chartOfAccountOptions,
		pagadorFilterOptions,
		chartOfAccountFilterOptions,
		contaCartaoFilterOptions,
	} = buildOptionSets({
		...sluggedFilters,
		pagadorRows: filterSources.pagadorRows,
		limitContaId: account.id,
	});

	return (
		<main className="flex flex-col gap-6">
			<MonthNavigation />

			<AccountStatementCard
				accountName={account.name}
				accountType={account.accountType}
				status={account.status}
				periodLabel={periodLabel}
				openingBalance={openingBalance}
				currentBalance={currentBalance}
				totalIncomes={totalIncomes}
				totalExpenses={totalExpenses}
				logo={account.logo}
				actions={
					<AccountDialog
						mode="update"
						account={accountDialogData}
						logoOptions={logoOptions}
						trigger={
							<Button
								type="button"
								variant="ghost"
								size="icon-sm"
								className="text-muted-foreground hover:text-foreground"
								aria-label="Editar conta"
							>
								<RiPencilLine className="size-4" />
							</Button>
						}
					/>
				}
			/>

			<section className="flex flex-col gap-4">
				<LancamentosSection
					currentUserId={userId}
					lancamentos={lancamentosData}
					pagadorOptions={pagadorOptions}
					splitPagadorOptions={splitPagadorOptions}
					defaultPagadorId={defaultPagadorId}
					contaOptions={contaOptions}
					cartaoOptions={cartaoOptions}
					chartOfAccountOptions={chartOfAccountOptions}
					chartOfAccountsTree={chartOfAccountsTree}
					pagadorFilterOptions={pagadorFilterOptions}
					chartOfAccountFilterOptions={chartOfAccountFilterOptions}
					contaCartaoFilterOptions={contaCartaoFilterOptions}
					selectedPeriod={selectedPeriod}
					estabelecimentos={estabelecimentos}
					allowCreate={false}
				/>
			</section>
		</main>
	);
}
