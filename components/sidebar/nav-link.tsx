import {
	type RemixiconComponentType,
	RiArrowLeftRightLine,
	RiBankCard2Line,
	RiBankLine,
	RiBuilding4Line,
	RiCalendarEventLine,
	RiPlug2Line,
	RiDashboardLine,
	RiFileChartLine,
	RiFundsLine,
	RiGroupLine,
	RiInboxLine,
	RiPriceTag3Line,
	RiSettings2Line,
	RiSparklingLine,
	RiTodoLine,
	RiStackLine,
	RiTruckLine,
} from "@remixicon/react";
import type { CompanyUserRole } from "@/lib/auth/constants";
import { canViewSidebarItem } from "@/lib/auth/permissions";

export type SidebarSubItem = {
	title: string;
	url: string;
	avatarUrl?: string | null;
	isShared?: boolean;
	key?: string;
	icon?: RemixiconComponentType;
	badge?: number;
};

export type SidebarItem = {
	title: string;
	url: string;
	icon: RemixiconComponentType;
	isActive?: boolean;
	items?: SidebarSubItem[];
};

export type SidebarSection = {
	title: string;
	items: SidebarItem[];
};

export type SidebarNavData = {
	navMain: SidebarSection[];
	navSecondary: {
		title: string;
		url: string;
		icon: RemixiconComponentType;
	}[];
};

export interface PagadorLike {
	id: string;
	name: string | null;
	avatarUrl: string | null;
	canEdit?: boolean;
}

export interface SidebarNavOptions {
	pagadores: PagadorLike[];
	preLancamentosCount?: number;
	showSuperAdmin?: boolean;
	/** Role do usuário na empresa; null = sem empresa = acesso total */
	userRole?: CompanyUserRole | null;
	/** Admin da empresa - garante visibilidade da seção Organização */
	showManageUsers?: boolean;
}

function can(role: CompanyUserRole | null | undefined, key: Parameters<typeof canViewSidebarItem>[0]) {
	return canViewSidebarItem(key, role ?? null);
}

export function createSidebarNavData(
	options: SidebarNavOptions,
): SidebarNavData {
	const {
		pagadores,
		preLancamentosCount = 0,
		showSuperAdmin = false,
		userRole,
		showManageUsers = false,
	} = options;

	const pagadorItems = pagadores
		.map((pagador) => ({
			title: pagador.name?.trim().length
				? pagador.name.trim()
				: "Pagador sem nome",
			url: `/pagadores/${pagador.id}`,
			key: pagador.canEdit ? pagador.id : `${pagador.id}-shared`,
			isShared: !pagador.canEdit,
			avatarUrl: pagador.avatarUrl,
		}))
		.sort((a, b) =>
			a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base" }),
		);

	const pagadorItemsWithHistory: SidebarSubItem[] = pagadorItems;

	const gestaoItems: SidebarItem[] = [];
	if (can(userRole, "dashboard")) {
		gestaoItems.push({
			title: "Dashboard",
			url: "/dashboard",
			icon: RiDashboardLine,
		});
	}
	if (can(userRole, "lancamentos")) {
		gestaoItems.push({
			title: "Lançamentos",
			url: "/lancamentos",
			icon: RiArrowLeftRightLine,
			items: [
				{
					title: "Pré-Lançamentos",
					url: "/pre-lancamentos",
					key: "pre-lancamentos",
					icon: RiInboxLine,
					badge:
						preLancamentosCount > 0 ? preLancamentosCount : undefined,
				},
			],
		});
	}
	if (can(userRole, "calendario")) {
		gestaoItems.push({
			title: "Calendário",
			url: "/calendario",
			icon: RiCalendarEventLine,
		});
	}
	if (can(userRole, "cartoes")) {
		gestaoItems.push({
			title: "Cartões",
			url: "/cartoes",
			icon: RiBankCard2Line,
		});
	}
	if (can(userRole, "contas")) {
		gestaoItems.push({
			title: "Contas",
			url: "/contas",
			icon: RiBankLine,
		});
	}
	if (can(userRole, "orcamentos")) {
		gestaoItems.push({
			title: "Orçamentos",
			url: "/orcamentos",
			icon: RiFundsLine,
		});
	}
	if (can(userRole, "fornecedores")) {
		gestaoItems.push({
			title: "Fornecedores",
			url: "/fornecedores",
			icon: RiTruckLine,
		});
	}
	// Quando Organização está oculta, Anotações vai para Gestão
	if (can(userRole, "anotacoes") && !can(userRole, "organizacao")) {
		gestaoItems.push({
			title: "Anotações",
			url: "/anotacoes",
			icon: RiTodoLine,
		});
	}

	const navMain: SidebarSection[] = [];
	if (gestaoItems.length > 0) {
		navMain.push({ title: "Gestão Financeira", items: gestaoItems });
	}

	const showOrganizacao = can(userRole, "organizacao") || showManageUsers;
	if (showOrganizacao) {
		const orgItems: SidebarItem[] = [];
		if (can(userRole, "pagadores") || showManageUsers) {
			orgItems.push({
				title: "Pagadores",
				url: "/pagadores",
				icon: RiGroupLine,
				items: pagadorItemsWithHistory,
			});
		}
		if (can(userRole, "categorias") || showManageUsers) {
			orgItems.push({
				title: "Categorias",
				url: "/categorias",
				icon: RiPriceTag3Line,
			});
		}
		if (can(userRole, "anotacoes") || showManageUsers) {
			orgItems.push({
				title: "Anotações",
				url: "/anotacoes",
				icon: RiTodoLine,
			});
		}
		if (can(userRole, "plano_contas") || showManageUsers) {
			orgItems.push({
				title: "Plano de Contas",
				url: "/plano-contas",
				icon: RiStackLine,
			});
		}
		if (can(userRole, "centro_custo") || showManageUsers) {
			orgItems.push({
				title: "Centro de Custo",
				url: "/centro-custo",
				icon: RiBankLine,
			});
		}
		if (orgItems.length > 0) {
			navMain.push({ title: "Organização", items: orgItems });
		}
	}

	if (can(userRole, "analise")) {
		const analiseItems: SidebarItem[] = [];
		if (can(userRole, "insights")) {
			analiseItems.push({
				title: "Insights",
				url: "/insights",
				icon: RiSparklingLine,
			});
		}
		if (can(userRole, "dre")) {
			analiseItems.push({
				title: "DRE",
				url: "/relatorios/dre",
				icon: RiFileChartLine,
			});
		}
		if (can(userRole, "tendencias")) {
			analiseItems.push({
				title: "Tendências",
				url: "/relatorios/tendencias",
				icon: RiFileChartLine,
			});
		}
		if (can(userRole, "uso_cartoes")) {
			analiseItems.push({
				title: "Uso de Cartões",
				url: "/relatorios/uso-cartoes",
				icon: RiBankCard2Line,
			});
		}
		if (can(userRole, "dre")) {
			analiseItems.push({
				title: "Custo por Veículo",
				url: "/relatorios/custo-por-veiculo",
				icon: RiTruckLine,
			});
		}
		if (analiseItems.length > 0) {
			navMain.push({ title: "Análise", items: analiseItems });
		}
	}

	const navSecondary: { title: string; url: string; icon: RemixiconComponentType }[] = [];
	if (showSuperAdmin) {
		navSecondary.push({
			title: "Super Admin",
			url: "/super-admin/companies",
			icon: RiBuilding4Line as RemixiconComponentType,
		});
	}
	if (can(userRole, "integracao_erp")) {
		navSecondary.push({
			title: "Integrações ERP",
			url: "/ajustes/erp",
			icon: RiPlug2Line,
		});
	}
	navSecondary.push({
		title: "Ajustes",
		url: "/ajustes",
		icon: RiSettings2Line,
	});

	return {
		navMain,
		navSecondary,
	};
}
