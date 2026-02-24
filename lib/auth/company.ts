import { and, eq } from "drizzle-orm";
import {
	companies,
	companyUsers,
	type Company,
	type CompanyUser,
} from "@/db/schema";
import { db } from "@/lib/db";
import type { CompanyUserRole } from "./constants";

/**
 * Obtém a empresa atual do usuário (primeira empresa ativa)
 */
export async function getCurrentCompany(
	userId: string,
): Promise<{ company: Company; role: CompanyUserRole } | null> {
	const result = await db
		.select({
			company: companies,
			role: companyUsers.role,
		})
		.from(companyUsers)
		.innerJoin(companies, eq(companyUsers.companyId, companies.id))
		.where(
			and(
				eq(companyUsers.userId, userId),
				eq(companyUsers.isActive, true),
				eq(companies.status, "active"),
			),
		)
		.limit(1);

	const row = result[0];
	if (!row) return null;

	return {
		company: row.company,
		role: row.role as CompanyUserRole,
	};
}

export type DataScope = {
	userIds: string[];
	role: CompanyUserRole | null;
	company: Company | null;
};

/**
 * Obtém o escopo de dados: ids de usuários cujos dados o usuário pode ver.
 * - Com empresa: todos os usuários da empresa (dados compartilhados)
 * - Sem empresa: apenas o próprio usuário
 */
export async function getDataScope(userId: string): Promise<DataScope> {
	const companyContext = await getCurrentCompany(userId);
	if (!companyContext) {
		return { userIds: [userId], role: null, company: null };
	}

	const userIds = await getCompanyUserIds(companyContext.company.id);
	return {
		userIds: userIds.length > 0 ? userIds : [userId],
		role: companyContext.role,
		company: companyContext.company,
	};
}

/**
 * Retorna os IDs dos usuários ativos de uma empresa
 */
export async function getCompanyUserIds(companyId: string): Promise<string[]> {
	const rows = await db
		.select({ userId: companyUsers.userId })
		.from(companyUsers)
		.where(
			and(
				eq(companyUsers.companyId, companyId),
				eq(companyUsers.isActive, true),
			),
		);
	return rows.map((r) => r.userId);
}

/**
 * Obtém o role do usuário na empresa
 */
export async function getUserRoleInCompany(
	userId: string,
	companyId: string,
): Promise<CompanyUserRole | null> {
	const result = await db
		.select({ role: companyUsers.role })
		.from(companyUsers)
		.where(
			and(
				eq(companyUsers.userId, userId),
				eq(companyUsers.companyId, companyId),
			),
		)
		.limit(1);

	const row = result[0];
	if (!row) return null;

	return row.role as CompanyUserRole;
}

/**
 * Obtém o vínculo user-company (company_user)
 */
export async function getCompanyUser(
	userId: string,
	companyId: string,
): Promise<CompanyUser | null> {
	const result = await db
		.select()
		.from(companyUsers)
		.where(
			and(
				eq(companyUsers.userId, userId),
				eq(companyUsers.companyId, companyId),
			),
		)
		.limit(1);

	return result[0] ?? null;
}

export {
	canManageUsers,
	canRegister,
	canUserAccessRoute,
	canView,
	canViewSaldoReceber,
} from "./permissions";
