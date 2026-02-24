"use server";

import { headers } from "next/headers";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { and, eq, asc, ne } from "drizzle-orm";
import {
	account,
	companies,
	companyUserProfiles,
	companyUsers,
	user,
} from "@/db/schema";
import { db } from "@/lib/db";
import { seedDefaultCategoriesForUser } from "@/lib/categorias/defaults";
import { ensureDefaultPagadorForUser } from "@/lib/pagadores/defaults";
import { auth } from "@/lib/auth/config";
import type { CompanyStatus } from "@/lib/auth/constants";

function slugify(value: string): string {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		|| `company-${Date.now()}`;
}

function onlyNumbers(str: string): string {
	return str.replace(/\D/g, "");
}

export type CreateCompanyInput = {
	corporateName: string;
	cnpj: string;
	street: string;
	number: string;
	complement?: string;
	neighborhood: string;
	city: string;
	state: string;
	zipCode: string;
	email: string;
	phone?: string;
	status?: CompanyStatus;
	legalRepresentativeName: string;
	legalRepresentativeCpf: string;
	adminEmail: string;
	adminName: string;
};

export async function createCompanyWithAdmin(
	input: CreateCompanyInput,
): Promise<{ success: boolean; companyId?: string; adminPassword?: string; error?: string }> {
	const session = await auth.api.getSession({ headers: await headers() });
	if (!session?.user) {
		return { success: false, error: "Não autenticado" };
	}

	const existingUser = await db
		.select({ id: user.id, isSuperAdmin: user.isSuperAdmin })
		.from(user)
		.where(eq(user.id, session.user.id))
		.limit(1);

	if (existingUser.length === 0 || !existingUser[0].isSuperAdmin) {
		return { success: false, error: "Acesso negado: apenas Super Admin pode criar empresas" };
	}

	const cnpjClean = onlyNumbers(input.cnpj);
	if (cnpjClean.length !== 14) {
		return { success: false, error: "CNPJ inválido" };
	}

	const slug = slugify(input.corporateName);
	const existingSlug = await db
		.select({ id: companies.id })
		.from(companies)
		.where(eq(companies.slug, slug))
		.limit(1);

	const finalSlug = existingSlug.length > 0 ? `${slug}-${Date.now()}` : slug;

	const adminEmail = input.adminEmail.toLowerCase().trim();
	const existingAdmin = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.email, adminEmail))
		.limit(1);

	if (existingAdmin.length > 0) {
		return { success: false, error: "E-mail do administrador já cadastrado" };
	}

	const adminPassword = randomUUID().replace(/-/g, "").slice(0, 12);
	const hashedPassword = await hashPassword(adminPassword);

	const companyId = randomUUID();
	const userId = randomUUID();
	const accountId = randomUUID();
	const now = new Date();

	await db.insert(companies).values({
		id: companyId,
		corporateName: input.corporateName,
		cnpj: cnpjClean,
		street: input.street,
		number: input.number,
		complement: input.complement ?? null,
		neighborhood: input.neighborhood,
		city: input.city,
		state: input.state,
		zipCode: onlyNumbers(input.zipCode),
		email: input.email,
		phone: input.phone ?? null,
		status: (input.status as "active" | "suspended" | "cancelled") ?? "active",
		legalRepresentativeName: input.legalRepresentativeName,
		legalRepresentativeCpf: onlyNumbers(input.legalRepresentativeCpf),
		slug: finalSlug,
	});

	await db.insert(user).values({
		id: userId,
		name: input.adminName,
		email: adminEmail,
		emailVerified: true,
		image: null,
		isSuperAdmin: false,
		createdAt: now,
		updatedAt: now,
	});

	await db.insert(account).values({
		id: accountId,
		accountId: userId,
		providerId: "credential",
		userId,
		password: hashedPassword,
		createdAt: now,
		updatedAt: now,
	});

	await db.insert(companyUsers).values({
		userId,
		companyId,
		role: "administrator",
		isActive: true,
	});

	await db.insert(companyUserProfiles).values({
		userId,
		companyId,
		fullName: input.legalRepresentativeName,
		cpf: onlyNumbers(input.legalRepresentativeCpf),
		rg: null,
		street: input.street,
		number: input.number,
		complement: input.complement ?? null,
		neighborhood: input.neighborhood,
		city: input.city,
		state: input.state,
		zipCode: onlyNumbers(input.zipCode),
		phone: input.phone ?? null,
		email: adminEmail,
	});

	try {
		await seedDefaultCategoriesForUser(userId);
		await ensureDefaultPagadorForUser({
			id: userId,
			name: input.adminName,
			email: adminEmail,
			image: null,
		});
	} catch (err) {
		console.error("[createCompanyWithAdmin] Falha ao criar dados padrão:", err);
	}

	return {
		success: true,
		companyId,
		adminPassword,
	};
}

export async function getCompanies() {
	const session = await auth.api.getSession({ headers: await headers() });
	if (!session?.user) return [];

	const existingUser = await db
		.select({ isSuperAdmin: user.isSuperAdmin })
		.from(user)
		.where(eq(user.id, session.user.id))
		.limit(1);

	if (existingUser.length === 0 || !existingUser[0].isSuperAdmin) {
		return [];
	}

	return db.select().from(companies).orderBy(asc(companies.corporateName));
}

export async function getCompanyById(companyId: string) {
	const session = await auth.api.getSession({ headers: await headers() });
	if (!session?.user) return null;

	const [u] = await db
		.select({ isSuperAdmin: user.isSuperAdmin })
		.from(user)
		.where(eq(user.id, session.user.id))
		.limit(1);
	if (!u?.isSuperAdmin) return null;

	const [c] = await db
		.select()
		.from(companies)
		.where(eq(companies.id, companyId))
		.limit(1);
	return c ?? null;
}

export type UpdateCompanyInput = Partial<
	Pick<
		typeof companies.$inferInsert,
		| "corporateName"
		| "cnpj"
		| "street"
		| "number"
		| "complement"
		| "neighborhood"
		| "city"
		| "state"
		| "zipCode"
		| "email"
		| "phone"
		| "status"
		| "legalRepresentativeName"
		| "legalRepresentativeCpf"
	>
> & {
	/** E-mail de acesso do administrador da empresa */
	adminEmail?: string;
	/** Nome do administrador da empresa */
	adminName?: string;
};

async function assertSuperAdmin() {
	const session = await auth.api.getSession({ headers: await headers() });
	if (!session?.user) throw new Error("Não autenticado");
	const [u] = await db
		.select({ isSuperAdmin: user.isSuperAdmin })
		.from(user)
		.where(eq(user.id, session.user.id))
		.limit(1);
	if (!u?.isSuperAdmin) throw new Error("Acesso negado: apenas Super Admin");
	return session.user.id;
}

export async function updateCompany(
	companyId: string,
	input: UpdateCompanyInput,
): Promise<{ success: boolean; error?: string }> {
	try {
		await assertSuperAdmin();

		const updates: Record<string, unknown> = { updatedAt: new Date() };
		const companyKeys = [
			"corporateName", "cnpj", "street", "number", "complement",
			"neighborhood", "city", "state", "zipCode", "email", "phone",
			"status", "legalRepresentativeName", "legalRepresentativeCpf",
		];
		for (const [k, v] of Object.entries(input)) {
			if (v === undefined || !companyKeys.includes(k)) continue;
			if (k === "cnpj") updates.cnpj = onlyNumbers(String(v));
			else if (k === "zipCode") updates.zipCode = onlyNumbers(String(v));
			else if (k === "legalRepresentativeCpf")
				updates.legalRepresentativeCpf = onlyNumbers(String(v));
			else updates[k] = v;
		}

		await db
			.update(companies)
			.set(updates as Record<string, unknown>)
			.where(eq(companies.id, companyId));

		// Atualizar e-mail e nome do admin da empresa se informados
		if (input.adminEmail !== undefined || input.adminName !== undefined) {
			const adminUserId = await getCompanyAdminUserId(companyId);
			if (adminUserId) {
				const userUpdates: Record<string, unknown> = { updatedAt: new Date() };
				if (input.adminEmail !== undefined) {
					const newEmail = input.adminEmail.toLowerCase().trim();
					const exists = await db
						.select({ id: user.id })
						.from(user)
						.where(
							and(
								eq(user.email, newEmail),
								ne(user.id, adminUserId),
							),
						)
						.limit(1);
					if (exists.length > 0) {
						return {
							success: false,
							error: "E-mail de acesso já está em uso por outro usuário",
						};
					}
					userUpdates.email = newEmail;
				}
				if (input.adminName !== undefined) userUpdates.name = input.adminName;
				await db.update(user).set(userUpdates as Record<string, unknown>).where(eq(user.id, adminUserId));
				// Atualizar perfil do admin (companyUserProfiles) se houver alteração
				if (input.adminEmail !== undefined || input.adminName !== undefined) {
					const profileUpdates: Record<string, unknown> = { updatedAt: new Date() };
					if (input.adminEmail !== undefined)
						profileUpdates.email = input.adminEmail.toLowerCase().trim();
					if (input.adminName !== undefined) profileUpdates.fullName = input.adminName;
					await db
						.update(companyUserProfiles)
						.set(profileUpdates as Record<string, unknown>)
						.where(
							and(
								eq(companyUserProfiles.userId, adminUserId),
								eq(companyUserProfiles.companyId, companyId),
							),
						);
				}
			}
		}

		return { success: true };
	} catch (err) {
		return {
			success: false,
			error: err instanceof Error ? err.message : "Erro ao atualizar",
		};
	}
}

export async function deleteCompany(
	companyId: string,
): Promise<{ success: boolean; error?: string }> {
	try {
		await assertSuperAdmin();
		await db.delete(companies).where(eq(companies.id, companyId));
		return { success: true };
	} catch (err) {
		return {
			success: false,
			error: err instanceof Error ? err.message : "Erro ao excluir",
		};
	}
}

export async function getCompanyAdmin(
	companyId: string,
): Promise<{ userId: string; email: string; name: string } | null> {
	const [row] = await db
		.select({
			userId: user.id,
			email: user.email,
			name: user.name,
		})
		.from(companyUsers)
		.innerJoin(user, eq(companyUsers.userId, user.id))
		.where(
			and(
				eq(companyUsers.companyId, companyId),
				eq(companyUsers.role, "administrator"),
			),
		)
		.limit(1);
	return row ? { userId: row.userId, email: row.email, name: row.name } : null;
}

export async function getCompanyAdminUserId(
	companyId: string,
): Promise<string | null> {
	const [row] = await db
		.select({ userId: companyUsers.userId })
		.from(companyUsers)
		.where(
			and(
				eq(companyUsers.companyId, companyId),
				eq(companyUsers.role, "administrator"),
			),
		)
		.limit(1);
	return row?.userId ?? null;
}

export async function resetCompanyAdminPassword(
	companyId: string,
	newPassword: string,
): Promise<{ success: boolean; adminPassword?: string; error?: string }> {
	try {
		await assertSuperAdmin();

		const adminUserId = await getCompanyAdminUserId(companyId);
		if (!adminUserId) {
			return { success: false, error: "Administrador da empresa não encontrado" };
		}

		if (!newPassword || newPassword.length < 6) {
			return { success: false, error: "Senha deve ter no mínimo 6 caracteres" };
		}

		const hashedPassword = await hashPassword(newPassword);

		await db
			.update(account)
			.set({
				password: hashedPassword,
				updatedAt: new Date(),
			})
			.where(
				and(
					eq(account.userId, adminUserId),
					eq(account.providerId, "credential"),
				),
			);

		return { success: true, adminPassword: newPassword };
	} catch (err) {
		return {
			success: false,
			error: err instanceof Error ? err.message : "Erro ao redefinir senha",
		};
	}
}
