#!/usr/bin/env tsx
/**
 * Seed Super Admin - cria ou atualiza o primeiro Super Admin
 * Requer: SUPER_ADMIN_EMAIL e SUPER_ADMIN_PASSWORD no .env
 *
 * Uso: pnpm tsx scripts/seed-super-admin.ts
 */

import { config } from "dotenv";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { account, user } from "@/db/schema";
import { db } from "@/lib/db";

config();

async function seedSuperAdmin() {
	const email = process.env.SUPER_ADMIN_EMAIL;
	const password = process.env.SUPER_ADMIN_PASSWORD;

	if (!email?.trim()) {
		console.error("❌ SUPER_ADMIN_EMAIL não definido no .env");
		process.exit(1);
	}

	if (!password?.trim()) {
		console.error("❌ SUPER_ADMIN_PASSWORD não definido no .env");
		process.exit(1);
	}

	const normalizedEmail = email.toLowerCase().trim();

	// Verificar se já existe
	const existing = await db
		.select({ id: user.id, isSuperAdmin: user.isSuperAdmin })
		.from(user)
		.where(eq(user.email, normalizedEmail))
		.limit(1);

	if (existing.length > 0) {
		const [u] = existing;
		if (u.isSuperAdmin) {
			console.log("✅ Super Admin já existe:", normalizedEmail);
			return;
		}
		await db
			.update(user)
			.set({ isSuperAdmin: true })
			.where(eq(user.id, u.id));
		console.log("✅ Super Admin atualizado:", normalizedEmail);
		return;
	}

	// Criar novo Super Admin
	const userId = randomUUID();
	const now = new Date();

	const hashedPassword = await hashPassword(password);

	await db.insert(user).values({
		id: userId,
		name: "Super Admin",
		email: normalizedEmail,
		emailVerified: true,
		image: null,
		isSuperAdmin: true,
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

	console.log("✅ Super Admin criado:", normalizedEmail);
}

seedSuperAdmin()
	.then(() => process.exit(0))
	.catch((err) => {
		console.error("❌ Erro ao seed Super Admin:", err);
		process.exit(1);
	});
