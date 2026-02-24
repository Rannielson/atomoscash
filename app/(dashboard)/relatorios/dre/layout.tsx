import { RiBarChartBoxLine } from "@remixicon/react";
import PageDescription from "@/components/page-description";

export const metadata = {
	title: "DRE Mensal | ÁtomosCash",
};

export default function DreLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<section className="space-y-6 px-6">
			<PageDescription
				icon={<RiBarChartBoxLine />}
				title="DRE Mensal"
				subtitle="Demonstração do Resultado do Exercício baseada no plano de contas, com percentual sobre receita e drill-down de lançamentos."
			/>
			{children}
		</section>
	);
}
