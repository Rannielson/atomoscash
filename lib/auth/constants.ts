/**
 * Company user roles - permissões por empresa
 */
export const COMPANY_USER_ROLE = {
	REGISTRATION_ONLY: "registration_only",
	VIEW_ONLY: "view_only",
	VIEW_AND_REGISTRATION: "view_and_registration",
	ADMINISTRATOR: "administrator",
} as const;

export type CompanyUserRole =
	(typeof COMPANY_USER_ROLE)[keyof typeof COMPANY_USER_ROLE];

export const COMPANY_USER_ROLE_LABEL: Record<CompanyUserRole, string> = {
	[COMPANY_USER_ROLE.REGISTRATION_ONLY]: "Apenas cadastro",
	[COMPANY_USER_ROLE.VIEW_ONLY]: "Apenas visualização",
	[COMPANY_USER_ROLE.VIEW_AND_REGISTRATION]: "Visualização e cadastro",
	[COMPANY_USER_ROLE.ADMINISTRATOR]: "Administrador",
};

/**
 * Company status
 */
export const COMPANY_STATUS = {
	ACTIVE: "active",
	SUSPENDED: "suspended",
	CANCELLED: "cancelled",
} as const;

export type CompanyStatus =
	(typeof COMPANY_STATUS)[keyof typeof COMPANY_STATUS];

export const COMPANY_STATUS_LABEL: Record<CompanyStatus, string> = {
	[COMPANY_STATUS.ACTIVE]: "Ativa",
	[COMPANY_STATUS.SUSPENDED]: "Suspensa",
	[COMPANY_STATUS.CANCELLED]: "Cancelada",
};
