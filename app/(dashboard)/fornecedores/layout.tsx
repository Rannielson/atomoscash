import { RiTruckLine } from "@remixicon/react";
import PageDescription from "@/components/page-description";

export const metadata = {
	title: "Fornecedores | ÁtomosCash",
};

export default function FornecedoresLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<section className="space-y-6 px-6">
			<PageDescription
				icon={<RiTruckLine />}
				title="Fornecedores"
				subtitle="Visualize os lançamentos agrupados por fornecedor e consulte a lista de fornecedores cadastrados nas suas despesas."
			/>
			{children}
		</section>
	);
}
