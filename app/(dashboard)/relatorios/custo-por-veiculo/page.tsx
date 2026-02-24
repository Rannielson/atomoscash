import { CustoPorVeiculoReportPage } from "@/components/relatorios/custo-por-veiculo-report-page";
import { getCurrentCompany } from "@/lib/auth/company";
import { getUserId } from "@/lib/auth/server";

export default async function Page() {
	const userId = await getUserId();
	const companyContext = await getCurrentCompany(userId);
	const companyId = companyContext?.company.id ?? null;

	return <CustoPorVeiculoReportPage companyId={companyId} />;
}
