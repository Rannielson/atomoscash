#!/usr/bin/env tsx
/**
 * Seed Empresa Demo - cria empresa e admin para testes
 * Uso: pnpm db:seed-demo-company
 */

import { config } from "dotenv";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { and, eq, ne } from "drizzle-orm";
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

config();

const DEMO_EMAIL = "admin@demo.local";
const DEMO_PASSWORD = "Demo@123";

async function seedDemoCompany() {
	const adminEmail = DEMO_EMAIL.toLowerCase().trim();

	// Verificar se já existe
	const existing = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.email, adminEmail))
		.limit(1);

	if (existing.length > 0) {
		// Usuário existe: garantir role administrator em todas as empresas
		const updated = await db
			.update(companyUsers)
			.set({ role: "administrator" })
			.where(
				and(
					eq(companyUsers.userId, existing[0].id),
					ne(companyUsers.role, "administrator"),
				),
			)
			.returning({ userId: companyUsers.userId });
		console.log("✅ Empresa demo já existe. Admin:", adminEmail);
		console.log("   Senha:", DEMO_PASSWORD);
		if (updated.length > 0) {
			console.log("   Role corrigido para administrator.");
		}
		return;
	}

	// Verificar slug da empresa
	const existingSlug = await db
		.select({ id: companies.id })
		.from(companies)
		.where(eq(companies.slug, "empresa-demo"))
		.limit(1);

	const slug = existingSlug.length > 0 ? `empresa-demo-${Date.now()}` : "empresa-demo";

	const companyId = randomUUID();
	const userId = randomUUID();
	const accountId = randomUUID();
	const now = new Date();
	const hashedPassword = await hashPassword(DEMO_PASSWORD);

	await db.insert(companies).values({
		id: companyId,
		corporateName: "Empresa Demo Ltda",
		cnpj: "11222333000181",
		street: "Rua das Flores",
		number: "100",
		complement: "Sala 1",
		neighborhood: "Centro",
		city: "São Paulo",
		state: "SP",
		zipCode: "01310100",
		email: "contato@demo.local",
		phone: "11999999999",
		status: "active",
		legalRepresentativeName: "Admin Demo",
		legalRepresentativeCpf: "12345678901",
		slug,
	});

	await db.insert(user).values({
		id: userId,
		name: "Admin Demo",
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
		fullName: "Admin Demo",
		cpf: "12345678901",
		rg: null,
		street: "Rua das Flores",
		number: "100",
		complement: "Sala 1",
		neighborhood: "Centro",
		city: "São Paulo",
		state: "SP",
		zipCode: "01310100",
		phone: "11999999999",
		email: adminEmail,
	});

	try {
		await seedDefaultCategoriesForUser(userId);
		await ensureDefaultPagadorForUser({
			id: userId,
			name: "Admin Demo",
			email: adminEmail,
			image: null,
		});
	} catch (err) {
		console.error("Aviso: falha ao criar dados padrão:", err);
	}

	console.log("✅ Empresa demo criada!");
	console.log("   Admin:", adminEmail);
	console.log("   Senha:", DEMO_PASSWORD);
}

seedDemoCompany()
	.then(() => process.exit(0))
	.catch((err) => {
		console.error("❌ Erro ao seed empresa demo:", err);
		process.exit(1);
	});
