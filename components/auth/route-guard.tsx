"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { canUserAccessRoute } from "@/lib/auth/permissions";
import type { CompanyUserRole } from "@/lib/auth/constants";

interface RouteGuardProps {
	userRole: CompanyUserRole | null;
	children: React.ReactNode;
}

/**
 * Redireciona usuários sem permissão ao acessar rotas restritas.
 * registration_only sem dashboard -> /lancamentos
 * Outros roles sem permissão -> /dashboard (ou /lancamentos se não tiver dashboard)
 */
export function RouteGuard({ userRole, children }: RouteGuardProps) {
	const pathname = usePathname();
	const router = useRouter();

	useEffect(() => {
		if (!pathname) return;
		const allowed = canUserAccessRoute(userRole, pathname);
		if (!allowed) {
			// registration_only: sem dashboard, vai para lançamentos
			const fallback =
				userRole === "registration_only" ? "/lancamentos" : "/dashboard";
			router.replace(fallback);
		}
	}, [pathname, userRole, router]);

	return <>{children}</>;
}
