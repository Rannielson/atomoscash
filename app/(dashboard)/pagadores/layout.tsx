import { RiGroupLine } from "@remixicon/react";
import PageDescription from "@/components/page-description";

export const metadata = {
	title: "Pagadores | ÁtomosCash",
};

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<section className="space-y-6 px-6">
			<PageDescription
				icon={<RiGroupLine />}
				title="Pagadores"
				subtitle="Gerencie pagadores e usuários do sistema com acesso à empresa."
			/>
			{children}
		</section>
	);
}
