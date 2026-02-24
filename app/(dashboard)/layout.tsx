import { FontProvider } from "@/components/font-provider";
import { PrivacyProvider } from "@/components/privacy-provider";
import { DashboardClientShellWrapper } from "./dashboard-client-shell-wrapper";
import { getUserSession } from "@/lib/auth/server";
import { canManageUsers, getDataScope } from "@/lib/auth/company";
import { fetchDashboardNotifications } from "@/lib/dashboard/notifications";
import { fetchPagadoresWithAccess } from "@/lib/pagadores/access";
import { PAGADOR_ROLE_ADMIN } from "@/lib/pagadores/constants";
import { USE_MOCK_DATA } from "@/lib/mock/constants";
import { getMockLayoutData } from "@/lib/mock/layout-data";
import { fetchUserFontPreferences } from "@/lib/preferences/fonts";
import { parsePeriodParam } from "@/lib/utils/period";
import { fetchPendingInboxCount } from "./pre-lancamentos/data";

export default async function DashboardLayout({
	children,
	searchParams,
}: Readonly<{
	children: React.ReactNode;
	searchParams?: Promise<Record<string, string | string[] | undefined>>;
}>) {
	let session;
	let pagadoresList;
	let adminPagador;
	let notificationsSnapshot;
	let preLancamentosCount;
	let fontPrefs;
	let userRole: import("@/lib/auth/constants").CompanyUserRole | null = null;
	let showManageUsers = false;
	if (USE_MOCK_DATA) {
		const resolvedSearchParams = searchParams ? await searchParams : undefined;
		const periodoParam = resolvedSearchParams?.periodo;
		const singlePeriodoParam =
			typeof periodoParam === "string"
				? periodoParam
				: Array.isArray(periodoParam)
					? periodoParam[0]
					: null;
		const { period: currentPeriod } = parsePeriodParam(
			singlePeriodoParam ?? null,
		);
		const layoutData = getMockLayoutData(currentPeriod);
		session = layoutData.session;
		pagadoresList = layoutData.pagadoresList;
		adminPagador = layoutData.adminPagador;
		notificationsSnapshot = layoutData.notificationsSnapshot;
		preLancamentosCount = layoutData.preLancamentosCount;
		fontPrefs = layoutData.fontPrefs;
		showManageUsers = true; // Mock: simula admin para mostrar Organização
	} else {
		session = await getUserSession();
		const scope = await getDataScope(session.user.id);
		userRole = scope.role;
		showManageUsers =
			!!scope.role && canManageUsers(scope.role) ||
			session.user.email?.toLowerCase() === "admin@demo.local";
		pagadoresList = await fetchPagadoresWithAccess(scope.userIds, session.user.id);
		adminPagador = pagadoresList.find(
			(p) => p.role === PAGADOR_ROLE_ADMIN && p.userId === session.user.id,
		);
		const resolvedSearchParams = searchParams ? await searchParams : undefined;
		const periodoParam = resolvedSearchParams?.periodo;
		const singlePeriodoParam =
			typeof periodoParam === "string"
				? periodoParam
				: Array.isArray(periodoParam)
					? periodoParam[0]
					: null;
		const { period: currentPeriod } = parsePeriodParam(
			singlePeriodoParam ?? null,
		);
		notificationsSnapshot = await fetchDashboardNotifications(
			scope.userIds,
			currentPeriod,
		);
		const [count, prefs] = await Promise.all([
			fetchPendingInboxCount(session.user.id),
			fetchUserFontPreferences(session.user.id),
		]);
		preLancamentosCount = count;
		fontPrefs = prefs;
	}

	return (
		<FontProvider
			systemFont={fontPrefs.systemFont}
			moneyFont={fontPrefs.moneyFont}
		>
			<PrivacyProvider>
				<DashboardClientShellWrapper
					user={{ ...session.user, image: session.user.image ?? null }}
					pagadorAvatarUrl={adminPagador?.avatarUrl ?? null}
					pagadores={pagadoresList.map((item) => ({
						id: item.id,
						name: item.name,
						avatarUrl: item.avatarUrl,
						canEdit: item.canEdit,
					}))}
					preLancamentosCount={preLancamentosCount}
					showSuperAdmin={
						USE_MOCK_DATA ||
						(session?.user as { isSuperAdmin?: boolean } | undefined)
							?.isSuperAdmin === true
					}
					userRole={userRole}
					showManageUsers={showManageUsers}
					notificationsSnapshot={notificationsSnapshot}
				>
					{children}
				</DashboardClientShellWrapper>
			</PrivacyProvider>
		</FontProvider>
	);
}
