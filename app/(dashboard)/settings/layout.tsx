import { RiSettings2Line } from "@remixicon/react";
import PageDescription from "@/components/page-description";

export const metadata = {
	title: "Configurações | ÁtomosCash",
};

export default function SettingsLayout({
	children,
}: { children: React.ReactNode }) {
	return (
		<section className="space-y-6 px-6">
			<PageDescription
				icon={<RiSettings2Line />}
				title="Configurações"
				subtitle="Gerencie usuários e opções da empresa."
			/>
			{children}
		</section>
	);
}
