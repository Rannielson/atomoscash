import { canUserAccessRoute, getCurrentCompany, getDataScope } from "@/lib/auth/company";
import { getUserId } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { PlanoContasPage } from "./plano-contas-page";

export const metadata = {
	title: "Plano de Contas | ÁtomosCash",
	description: "Configure o plano de contas da empresa",
};

export default async function Page() {
	const userId = await getUserId();
	const scope = await getDataScope(userId);

	if (!canUserAccessRoute(scope.role, "/plano-contas")) {
		redirect(scope.role === "registration_only" ? "/lancamentos" : "/dashboard");
	}

	const companyContext = await getCurrentCompany(userId);
	const companyId = companyContext?.company.id ?? null;

	return (
		<main className="flex w-full flex-col items-stretch gap-6">
			<div>
				<h1 className="text-2xl font-semibold tracking-tight">Plano de Contas</h1>
				<p className="text-muted-foreground mt-1">
					Configure a estrutura hierárquica de contas contábeis (receitas e
					despesas).
				</p>
			</div>
			<PlanoContasPage companyId={companyId} />
		</main>
	);
}
