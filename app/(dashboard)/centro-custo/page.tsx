import { canUserAccessRoute, getCurrentCompany, getDataScope } from "@/lib/auth/company";
import { getUserId } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { CentroCustoPage } from "./centro-custo-page";
import { fetchCostCentersByCompany } from "./data";

export const metadata = {
	title: "Centro de Custo | ÁtomosCash",
	description: "Cadastre centros de custo e configure limites de alerta para despesas",
};

export default async function Page() {
	const userId = await getUserId();
	const scope = await getDataScope(userId);

	if (!canUserAccessRoute(scope.role, "/centro-custo")) {
		redirect(scope.role === "registration_only" ? "/lancamentos" : "/dashboard");
	}

	const companyContext = await getCurrentCompany(userId);
	const companyId = companyContext?.company.id ?? null;

	const initialItems =
		companyId != null
			? await fetchCostCentersByCompany(companyId)
			: [];

	return (
		<main className="flex w-full flex-col items-stretch gap-6">
			<div>
				<h1 className="text-2xl font-semibold tracking-tight">
					Centro de Custo
				</h1>
				<p className="text-muted-foreground mt-1">
					Cadastre centros de custo e configure limites de alerta. Ao ultrapassar
					o valor definido em despesas do período, um alerta será exibido.
				</p>
			</div>
			<CentroCustoPage companyId={companyId} initialItems={initialItems} />
		</main>
	);
}
