import { DashboardGridEditableClient } from "@/components/dashboard/dashboard-grid-editable-client";
import { DashboardWelcome } from "@/components/dashboard/dashboard-welcome";
import { SectionCards } from "@/components/dashboard/section-cards";
import MonthNavigation from "@/components/month-picker/month-navigation";
import { getCurrentCompany, getDataScope } from "@/lib/auth/company";
import { canViewSaldoReceber } from "@/lib/auth/permissions";
import { getUser } from "@/lib/auth/server";
import { fetchDashboardData } from "@/lib/dashboard/fetch-dashboard-data";
import { USE_MOCK_DATA } from "@/lib/mock/constants";
import { getMockDashboardData } from "@/lib/mock/dashboard-data";
import { redirect } from "next/navigation";
import { parsePeriodParam } from "@/lib/utils/period";
import { fetchUserDashboardPreferences } from "./data";

type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

type PageProps = {
	searchParams?: PageSearchParams;
};

const getSingleParam = (
	params: Record<string, string | string[] | undefined> | undefined,
	key: string,
) => {
	const value = params?.[key];
	if (!value) return null;
	return Array.isArray(value) ? (value[0] ?? null) : value;
};

export default async function Page({ searchParams }: PageProps) {
	const user = await getUser();
	const scope = await getDataScope(user.id);
	if (scope.role === "registration_only") {
		redirect("/lancamentos");
	}
	const resolvedSearchParams = searchParams ? await searchParams : undefined;
	const periodoParam = getSingleParam(resolvedSearchParams, "periodo");
	const { period: selectedPeriod } = parsePeriodParam(periodoParam);

	const [data, preferences] = USE_MOCK_DATA
		? [
				getMockDashboardData(user.id, selectedPeriod),
				{
					disableMagnetlines: false,
					dashboardWidgets: null as { order: string[]; hidden: string[] } | null,
				},
			]
		: await Promise.all([
				fetchDashboardData(user.id, selectedPeriod),
				fetchUserDashboardPreferences(user.id),
			]);

	const { disableMagnetlines, dashboardWidgets } = preferences;

	// Se usuário pertence a empresa, verificar permissão de ver saldo a receber
	let canViewBalance = true;
	if (!USE_MOCK_DATA) {
		const companyContext = await getCurrentCompany(user.id);
		if (companyContext) {
			canViewBalance = canViewSaldoReceber(companyContext.role);
		}
	}

	return (
		<main className="flex flex-col gap-4">
			<DashboardWelcome
				name={user.name}
				disableMagnetlines={disableMagnetlines}
			/>
			<MonthNavigation />
			<SectionCards
				metrics={data.metrics}
				hideBalance={!canViewBalance}
			/>
			<DashboardGridEditableClient
				data={data}
				period={selectedPeriod}
				initialPreferences={dashboardWidgets}
				canViewSaldoReceber={canViewBalance}
			/>
		</main>
	);
}
