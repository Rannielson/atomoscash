import { RiBuilding4Line } from "@remixicon/react";
import LogoutButton from "@/components/auth/logout-button";

export default function SuperAdminLayout({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	return (
		<div className="flex min-h-svh flex-col">
			<header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background px-6">
				<div className="flex flex-1 items-center gap-2">
					<RiBuilding4Line className="size-5 text-primary" />
					<span className="font-semibold">Gerenciador de Empresas</span>
				</div>
				<LogoutButton />
			</header>
			<main className="flex-1 p-6">{children}</main>
		</div>
	);
}
