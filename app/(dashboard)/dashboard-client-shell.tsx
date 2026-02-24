"use client";

import { SiteHeaderClient } from "@/components/header-dashboard-client";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import type { CompanyUserRole } from "@/lib/auth/constants";
import type { DashboardNotificationsSnapshot } from "@/lib/dashboard/notifications";
import { RouteGuard } from "@/components/auth/route-guard";

export type DashboardClientShellProps = {
	user: { id: string; name: string; email: string; image: string | null };
	pagadorAvatarUrl: string | null;
	pagadores: { id: string; name: string; avatarUrl?: string | null; canEdit?: boolean }[];
	preLancamentosCount: number;
	showSuperAdmin: boolean;
	userRole: CompanyUserRole | null;
	showManageUsers: boolean;
	notificationsSnapshot: DashboardNotificationsSnapshot;
	children: React.ReactNode;
};

/**
 * Shell do dashboard renderizado apenas no cliente.
 * Evita hydration mismatch do Radix UI (Collapsible, Dialog, Dropdown) com React 19.
 */
export function DashboardClientShell({
	user,
	pagadorAvatarUrl,
	pagadores,
	preLancamentosCount,
	showSuperAdmin,
	userRole,
	showManageUsers,
	notificationsSnapshot,
	children,
}: DashboardClientShellProps) {
	return (
		<SidebarProvider>
			<AppSidebar
				user={user}
				pagadorAvatarUrl={pagadorAvatarUrl}
				pagadores={pagadores}
				preLancamentosCount={preLancamentosCount}
				showSuperAdmin={showSuperAdmin}
				userRole={userRole}
				showManageUsers={showManageUsers}
				variant="sidebar"
			/>
			<SidebarInset>
				<SiteHeaderClient notificationsSnapshot={notificationsSnapshot} />
				<div className="flex flex-1 flex-col">
					<div className="@container/main flex flex-1 flex-col gap-2">
						<div className="flex flex-col gap-4 px-4 py-4 md:gap-6 md:px-6 lg:px-8">
							<RouteGuard userRole={userRole}>{children}</RouteGuard>
						</div>
					</div>
				</div>
			</SidebarInset>
		</SidebarProvider>
	);
}
