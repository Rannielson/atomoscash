import { getCurrentCompany } from "@/lib/auth/company";
import { getUserId } from "@/lib/auth/server";
import { fetchCostCentersByCompany } from "@/app/(dashboard)/centro-custo/data";
import { ErpPageClient } from "./erp-page-client";

export const metadata = {
	title: "Integrações ERP | ÁtomosCash",
	description:
		"Configure conexões com ERPs de nicho (Hinova, SGA, South) e mapeamento cooperativa → centro de custo",
};

export default async function Page() {
	const userId = await getUserId();
	const companyContext = await getCurrentCompany(userId);
	const companyId = companyContext?.company.id ?? null;

	const costCenters =
		companyId != null
			? await fetchCostCentersByCompany(companyId)
			: [];

	const costCenterOptions = costCenters.map((c) => ({
		value: c.id,
		label: c.name,
	}));

	return (
		<ErpPageClient
			tenantId={companyId}
			costCenterOptions={costCenterOptions}
		/>
	);
}
