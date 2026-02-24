/**
 * Dados mockados para o layout do dashboard (layout.tsx)
 */

import { getMockUserSession } from "@/lib/auth/mock-server";
import { PAGADOR_ROLE_ADMIN } from "@/lib/pagadores/constants";
import type { DashboardNotificationsSnapshot } from "@/lib/dashboard/notifications";

export type MockLayoutData = {
	session: ReturnType<typeof getMockUserSession>;
	pagadoresList: Array<{
		id: string;
		name: string | null;
		avatarUrl: string | null;
		canEdit: boolean;
		role?: string;
		userId?: string;
	}>;
	adminPagador: { avatarUrl: string | null } | undefined;
	preLancamentosCount: number;
	fontPrefs: { systemFont: string; moneyFont: string };
	notificationsSnapshot: DashboardNotificationsSnapshot;
};

export function getMockLayoutData(
	_period: string,
): MockLayoutData {
	const session = getMockUserSession();
	const pagadoresList = [
		{
			id: "pag-001",
			name: "Principal",
			avatarUrl: null,
			canEdit: true,
			role: PAGADOR_ROLE_ADMIN,
			userId: session.user.id,
		},
	];
	const adminPagador = pagadoresList.find(
		(p) => p.role === PAGADOR_ROLE_ADMIN && p.userId === session.user.id,
	);

	return {
		session,
		pagadoresList,
		adminPagador,
		preLancamentosCount: 3,
		fontPrefs: { systemFont: "ai-sans", moneyFont: "ai-sans" },
		notificationsSnapshot: {
			notifications: [
				{
					id: "notif-001",
					type: "invoice",
					name: "Fatura Cartão Crédito",
					dueDate: "2025-03-10",
					status: "due_soon",
					amount: 4850,
					period: "2025-02",
					showAmount: true,
				},
			],
			totalCount: 1,
		},
	};
}
