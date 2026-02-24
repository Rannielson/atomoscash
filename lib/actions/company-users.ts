"use server";

import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import {
	account,
	companyUserProfiles,
	companyUsers,
	pagadores,
	user,
} from "@/db/schema";
import { db } from "@/lib/db";
import { seedDefaultCategoriesForUser } from "@/lib/categorias/defaults";
import { ensureDefaultPagadorForUser } from "@/lib/pagadores/defaults";
import { headers } from "next/headers";
import { auth } from "@/lib/auth/config";
import {
	getCurrentCompany,
	getUserRoleInCompany,
	canManageUsers,
} from "@/lib/auth/company";
import type { CompanyUserRole } from "@/lib/auth/constants";

function onlyNumbers(str: string): string {
	return str.replace(/\D/g, "");
}

export type CreateCompanyUserInput = {
	fullName: string;
	cpf: string;
	rg?: string;
	street: string;
	number: string;
	complement?: string;
	neighborhood: string;
	city: string;
	state: string;
	zipCode: string;
	phone?: string;
	email: string;
	role: CompanyUserRole;
	isActive?: boolean;
	/** Avatar filename (ex: avatar1.png) - usado no pagador padrão */
	avatarUrl?: string;
};

export async function createCompanyUser(
	input: CreateCompanyUserInput,
): Promise<
	{ success: boolean; tempPassword?: string; error?: string }
> {
	const session = await auth.api.getSession({ headers: await headers() });
	if (!session?.user) {
		return { success: false, error: "Não autenticado" };
	}

	const companyContext = await getCurrentCompany(session.user.id);
	if (!companyContext) {
		return { success: false, error: "Usuário não pertence a nenhuma empresa" };
	}

	const role = await getUserRoleInCompany(
		session.user.id,
		companyContext.company.id,
	);
	if (!role || !canManageUsers(role)) {
		return { success: false, error: "Sem permissão para criar usuários" };
	}

	const email = input.email.toLowerCase().trim();
	const existingUser = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.email, email))
		.limit(1);

	if (existingUser.length > 0) {
		const existingLink = await db
			.select()
			.from(companyUsers)
			.where(
				and(
					eq(companyUsers.userId, existingUser[0].id),
					eq(companyUsers.companyId, companyContext.company.id),
				),
			)
			.limit(1);
		if (existingLink.length > 0) {
			return { success: false, error: "Usuário já existe nesta empresa" };
		}
	}

	const tempPassword = randomUUID().replace(/-/g, "").slice(0, 12);
	const hashedPassword = await hashPassword(tempPassword);
	const now = new Date();

	let userId: string;
	let createdNewUser = false;

	if (existingUser.length > 0) {
		userId = existingUser[0].id;
		await db.insert(companyUsers).values({
			userId,
			companyId: companyContext.company.id,
			role: input.role,
			isActive: input.isActive ?? true,
		});
		await db.insert(companyUserProfiles).values({
			userId,
			companyId: companyContext.company.id,
			fullName: input.fullName,
			cpf: onlyNumbers(input.cpf),
			rg: input.rg ?? null,
			street: input.street,
			number: input.number,
			complement: input.complement ?? null,
			neighborhood: input.neighborhood,
			city: input.city,
			state: input.state,
			zipCode: onlyNumbers(input.zipCode),
			phone: input.phone ?? null,
			email,
		});
	} else {
		userId = randomUUID();
		createdNewUser = true;

		await db.insert(user).values({
			id: userId,
			name: input.fullName,
			email,
			emailVerified: true,
			image: input.avatarUrl ?? null,
			isSuperAdmin: false,
			createdAt: now,
			updatedAt: now,
		});

		await db.insert(account).values({
			id: randomUUID(),
			accountId: userId,
			providerId: "credential",
			userId,
			password: hashedPassword,
			createdAt: now,
			updatedAt: now,
		});

		await db.insert(companyUsers).values({
			userId,
			companyId: companyContext.company.id,
			role: input.role,
			isActive: input.isActive ?? true,
		});

		await db.insert(companyUserProfiles).values({
			userId,
			companyId: companyContext.company.id,
			fullName: input.fullName,
			cpf: onlyNumbers(input.cpf),
			rg: input.rg ?? null,
			street: input.street,
			number: input.number,
			complement: input.complement ?? null,
			neighborhood: input.neighborhood,
			city: input.city,
			state: input.state,
			zipCode: onlyNumbers(input.zipCode),
			phone: input.phone ?? null,
			email,
		});

		try {
			await seedDefaultCategoriesForUser(userId);
			await ensureDefaultPagadorForUser({
				id: userId,
				name: input.fullName,
				email,
				image: null,
			});
		} catch (err) {
			console.error("[createCompanyUser] Falha ao criar dados padrão:", err);
		}
	}

	return {
		success: true,
		tempPassword: createdNewUser ? tempPassword : undefined,
	};
}

export async function getCompanyUsers() {
	const session = await auth.api.getSession({ headers: await headers() });
	if (!session?.user) return [];

	const companyContext = await getCurrentCompany(session.user.id);
	if (!companyContext) return [];

	const role = await getUserRoleInCompany(
		session.user.id,
		companyContext.company.id,
	);
	if (!role || !canManageUsers(role)) return [];

	const rows = await db
		.select({
			userId: companyUsers.userId,
			role: companyUsers.role,
			isActive: companyUsers.isActive,
			fullName: companyUserProfiles.fullName,
			email: companyUserProfiles.email,
			pagadorId: pagadores.id,
			avatarUrl: pagadores.avatarUrl,
		})
		.from(companyUsers)
		.innerJoin(
			companyUserProfiles,
			and(
				eq(companyUserProfiles.userId, companyUsers.userId),
				eq(companyUserProfiles.companyId, companyUsers.companyId),
			),
		)
		.leftJoin(pagadores, eq(pagadores.userId, companyUsers.userId))
		.where(eq(companyUsers.companyId, companyContext.company.id));

	// Deduplica: um usuário pode ter vários pagadores, pega o primeiro
	const seen = new Set<string>();
	type Row = (typeof rows)[number];
	return rows
		.filter((r: Row) => {
			if (seen.has(r.userId)) return false;
			seen.add(r.userId);
			return true;
		})
		.map((r: Row) => ({
			userId: r.userId,
			role: r.role,
			isActive: r.isActive,
			fullName: r.fullName,
			email: r.email ?? "",
			pagadorId: r.pagadorId ?? null,
			avatarUrl: r.avatarUrl ?? null,
		}));
}

const changePasswordSchema = z
	.object({
		newPassword: z.string().min(6, "A senha deve ter no mínimo 6 caracteres"),
		confirmPassword: z.string(),
	})
	.refine((data) => data.newPassword === data.confirmPassword, {
		message: "As senhas não coincidem",
		path: ["confirmPassword"],
	});

export async function changeCompanyUserPassword(
	targetUserId: string,
	data: z.infer<typeof changePasswordSchema>,
): Promise<{ success: boolean; error?: string }> {
	const session = await auth.api.getSession({ headers: await headers() });
	if (!session?.user) {
		return { success: false, error: "Não autenticado" };
	}

	const companyContext = await getCurrentCompany(session.user.id);
	if (!companyContext) {
		return { success: false, error: "Usuário não pertence a nenhuma empresa" };
	}

	const role = await getUserRoleInCompany(
		session.user.id,
		companyContext.company.id,
	);
	if (!role || !canManageUsers(role)) {
		return { success: false, error: "Sem permissão para alterar senhas" };
	}

	// Verificar se o usuário alvo pertence à mesma empresa
	const targetLink = await db
		.select({ userId: companyUsers.userId })
		.from(companyUsers)
		.where(
			and(
				eq(companyUsers.userId, targetUserId),
				eq(companyUsers.companyId, companyContext.company.id),
			),
		)
		.limit(1);
	if (targetLink.length === 0) {
		return { success: false, error: "Usuário não encontrado nesta empresa" };
	}

	const validated = changePasswordSchema.safeParse(data);
	if (!validated.success) {
		const msg = validated.error.issues[0]?.message ?? "Dados inválidos";
		return { success: false, error: msg };
	}

	const hashedPassword = await hashPassword(validated.data.newPassword);

	const existingCredential = await db
		.select({ id: account.id })
		.from(account)
		.where(
			and(
				eq(account.userId, targetUserId),
				eq(account.providerId, "credential"),
			),
		)
		.limit(1);

	const now = new Date();
	if (existingCredential.length > 0) {
		await db
			.update(account)
			.set({
				password: hashedPassword,
				updatedAt: now,
			})
			.where(
				and(
					eq(account.userId, targetUserId),
					eq(account.providerId, "credential"),
				),
			);
	} else {
		// Usuário pode ter apenas Google OAuth; criar conta credential para permitir login com senha
		await db.insert(account).values({
			id: randomUUID(),
			accountId: targetUserId,
			providerId: "credential",
			userId: targetUserId,
			password: hashedPassword,
			createdAt: now,
			updatedAt: now,
		});
	}

	return { success: true };
}

const updateRoleSchema = z.object({
	role: z.enum([
		"registration_only",
		"view_only",
		"view_and_registration",
		"administrator",
	]),
});

export async function updateCompanyUserRole(
	targetUserId: string,
	data: z.infer<typeof updateRoleSchema>,
): Promise<{ success: boolean; error?: string }> {
	const session = await auth.api.getSession({ headers: await headers() });
	if (!session?.user) {
		return { success: false, error: "Não autenticado" };
	}

	const companyContext = await getCurrentCompany(session.user.id);
	if (!companyContext) {
		return { success: false, error: "Usuário não pertence a nenhuma empresa" };
	}

	const role = await getUserRoleInCompany(
		session.user.id,
		companyContext.company.id,
	);
	if (!role || !canManageUsers(role)) {
		return { success: false, error: "Sem permissão para alterar papéis" };
	}

	const targetLink = await db
		.select({ userId: companyUsers.userId })
		.from(companyUsers)
		.where(
			and(
				eq(companyUsers.userId, targetUserId),
				eq(companyUsers.companyId, companyContext.company.id),
			),
		)
		.limit(1);
	if (targetLink.length === 0) {
		return { success: false, error: "Usuário não encontrado nesta empresa" };
	}

	const validated = updateRoleSchema.safeParse(data);
	if (!validated.success) {
		return { success: false, error: "Papel inválido" };
	}

	await db
		.update(companyUsers)
		.set({ role: validated.data.role })
		.where(
			and(
				eq(companyUsers.userId, targetUserId),
				eq(companyUsers.companyId, companyContext.company.id),
			),
		);

	return { success: true };
}
