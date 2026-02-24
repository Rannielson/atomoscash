#!/usr/bin/env tsx
/**
 * Migração: Categoria -> Plano de Contas
 * Mapeia categorias existentes para contas no plano e atualiza lancamentos, orcamentos e antecipacoes.
 * Uso: pnpm exec tsx scripts/migrate-categoria-to-chart-of-accounts.ts
 *
 * Pré-requisitos: Backend rodando (API em NEXT_PUBLIC_API_URL), coluna chart_of_account_id já criada.
 */

import { config } from "dotenv";
import { and, eq, inArray } from "drizzle-orm";
import {
	antecipacoesParcelas,
	categorias,
	chartOfAccounts,
	companies,
	companyUsers,
	lancamentos,
	orcamentos,
} from "@/db/schema";
import { db } from "@/lib/db";
import {
	createChartOfAccount,
	getChartOfAccountsTree,
	seedChartOfAccounts,
	ACCOUNT_TYPE_EXPENSE,
	ACCOUNT_TYPE_REVENUE,
	type ChartOfAccountTreeItem,
} from "@/lib/api/chart-of-accounts";

config();

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5050";

function flattenTree(
	items: ChartOfAccountTreeItem[],
): ChartOfAccountTreeItem[] {
	const result: ChartOfAccountTreeItem[] = [];
	for (const item of items) {
		result.push(item);
		if (item.subAccounts.length > 0) {
			result.push(...flattenTree(item.subAccounts));
		}
	}
	return result;
}

async function ensureSeedAndGetTree(
	tenantId: string,
): Promise<ChartOfAccountTreeItem[]> {
	try {
		await seedChartOfAccounts(tenantId);
	} catch {
		// Pode falhar se já tiver dados - ignorar
	}
	return getChartOfAccountsTree(tenantId, false);
}

async function findOrCreateMigrationGroup(
	tenantId: string,
	type: 1 | 2,
): Promise<ChartOfAccountTreeItem | null> {
	const tree = await getChartOfAccountsTree(tenantId, false);
	const flat = flattenTree(tree);
	const code = type === ACCOUNT_TYPE_EXPENSE ? "6" : "7";
	const name =
		type === ACCOUNT_TYPE_EXPENSE
			? "CATEGORIAS MIGRADAS (DESPESAS)"
			: "RECEITAS MIGRADAS";
	const existing = flat.find((a) => a.code === code);
	if (existing) return existing;
	try {
		const created = await createChartOfAccount(tenantId, {
			code,
			name,
			type,
			parentAccountId: null,
		});
		return created;
	} catch (err) {
		console.error(`Erro ao criar grupo ${code}:`, err);
		return null;
	}
}

async function main() {
	console.log("Iniciando migração Categoria -> Plano de Contas...");

	const companiesList = await db
		.select()
		.from(companies)
		.where(eq(companies.status, "active"));

	if (companiesList.length === 0) {
		console.log("Nenhuma empresa ativa encontrada.");
		return;
	}

	let totalLancamentos = 0;
	let totalOrcamentos = 0;
	let totalAntecipacoes = 0;

	for (const company of companiesList) {
		const tenantId = company.id;
		console.log(`\nEmpresa: ${company.corporateName} (${tenantId})`);

		// 1. Garantir plano de contas
		try {
			await ensureSeedAndGetTree(tenantId);
		} catch (err) {
			console.error(
				"  Erro ao conectar na API do plano de contas. Verifique se o backend está rodando em",
				API_BASE,
			);
			console.error(err);
			continue;
		}

		// 2. Obter usuários da empresa
		const cuRows = await db
			.select({ userId: companyUsers.userId })
			.from(companyUsers)
			.where(
				and(
					eq(companyUsers.companyId, tenantId),
					eq(companyUsers.isActive, true),
				),
			);
		const userIds = cuRows.map((r) => r.userId);
		if (userIds.length === 0) continue;

		// 3. Obter categorias dos usuários
		const catRows = await db
			.select()
			.from(categorias)
			.where(inArray(categorias.userId, userIds));

		if (catRows.length === 0) {
			console.log("  Nenhuma categoria para migrar.");
			continue;
		}

		// 4. Criar grupos de migração e mapear categoria -> chartOfAccount
		const expenseGroup = await findOrCreateMigrationGroup(
			tenantId,
			ACCOUNT_TYPE_EXPENSE,
		);
		const revenueGroup = await findOrCreateMigrationGroup(
			tenantId,
			ACCOUNT_TYPE_REVENUE,
		);

		// Map: categoriaId -> chartOfAccountId
		const categoriaToAccount = new Map<string, string>();
		// Map: "name|type" -> chartOfAccountId (evita criar duplicatas)
		const nameTypeToAccount = new Map<string, string>();

		// Re-fetch tree to get current state (including newly created groups)
		let fullTree = await getChartOfAccountsTree(tenantId, false);
		const expenseGroupCurrent = fullTree.find((a) => a.code === "6") ?? expenseGroup;
		const revenueGroupCurrent = fullTree.find((a) => a.code === "7") ?? revenueGroup;

		for (const cat of catRows) {
			const group =
				cat.type === "Despesa" ? expenseGroupCurrent : revenueGroupCurrent;
			if (!group) continue;

			const nameTypeKey = `${cat.name}|${cat.type}`;
			let chartOfAccountId = nameTypeToAccount.get(nameTypeKey);

			if (!chartOfAccountId) {
				fullTree = await getChartOfAccountsTree(tenantId, false);
				const flat = flattenTree(fullTree);
				const siblings = flat.filter(
					(a) =>
						a.parentAccountId === group.id &&
						a.code.startsWith(`${group.code}.`),
				);
				const nextNum = siblings.length + 1;
				const code = `${group.code}.${nextNum}`;
				const type =
					cat.type === "Despesa"
						? ACCOUNT_TYPE_EXPENSE
						: ACCOUNT_TYPE_REVENUE;

				try {
					const created = await createChartOfAccount(tenantId, {
						code,
						name: cat.name,
						type,
						parentAccountId: group.id,
					});
					chartOfAccountId = created.id;
					nameTypeToAccount.set(nameTypeKey, chartOfAccountId);
				} catch (err) {
					fullTree = await getChartOfAccountsTree(tenantId, false);
					const all = flattenTree(fullTree);
					const found = all.find(
						(a) =>
							a.name === cat.name &&
							a.type === type &&
							a.parentAccountId === group.id,
					);
					if (found) {
						chartOfAccountId = found.id;
						nameTypeToAccount.set(nameTypeKey, chartOfAccountId);
					} else {
						console.error(`  Falha ao criar conta para ${cat.name}:`, err);
						continue;
					}
				}
			}

			categoriaToAccount.set(cat.id, chartOfAccountId);
		}

		// 5. Atualizar lancamentos
		for (const [categoriaId, chartOfAccountId] of categoriaToAccount) {
			const res = await db
				.update(lancamentos)
				.set({ chartOfAccountId })
				.where(
					and(
						eq(lancamentos.categoriaId, categoriaId),
						inArray(lancamentos.userId, userIds),
					),
				)
				.returning({ id: lancamentos.id });
			totalLancamentos += res.length;
		}

		// 6. Atualizar orcamentos
		for (const [categoriaId, chartOfAccountId] of categoriaToAccount) {
			const res = await db
				.update(orcamentos)
				.set({ chartOfAccountId })
				.where(
					and(
						eq(orcamentos.categoriaId, categoriaId),
						inArray(orcamentos.userId, userIds),
					),
				)
				.returning({ id: orcamentos.id });
			totalOrcamentos += res.length;
		}

		// 7. Atualizar antecipacoes_parcelas (usa categoriaId do lancamento ou próprio)
		for (const [categoriaId, chartOfAccountId] of categoriaToAccount) {
			const res = await db
				.update(antecipacoesParcelas)
				.set({ chartOfAccountId })
				.where(
					and(
						eq(antecipacoesParcelas.categoriaId, categoriaId),
						inArray(antecipacoesParcelas.userId, userIds),
					),
				)
				.returning({ id: antecipacoesParcelas.id });
			totalAntecipacoes += res.length;
		}
	}

	console.log("\n✅ Migração concluída.");
	console.log(`   Lancamentos atualizados: ${totalLancamentos}`);
	console.log(`   Orçamentos atualizados: ${totalOrcamentos}`);
	console.log(`   Antecipações atualizadas: ${totalAntecipacoes}`);
}

main()
	.then(() => process.exit(0))
	.catch((err) => {
		console.error("❌ Erro na migração:", err);
		process.exit(1);
	});
