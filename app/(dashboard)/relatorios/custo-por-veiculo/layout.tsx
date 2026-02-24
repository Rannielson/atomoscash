import { RiCarLine } from "@remixicon/react";
import PageDescription from "@/components/page-description";

export const metadata = {
	title: "Custo por Veículo | ÁtomosCash",
};

export default function CustoPorVeiculoLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<section className="space-y-6 px-6">
			<PageDescription
				icon={<RiCarLine />}
				title="Custo por Veículo"
				subtitle="Extrato de lançamentos por veículo. Busque por placa, chassi ou nome do associado e exporte em PDF."
			/>
			{children}
		</section>
	);
}
