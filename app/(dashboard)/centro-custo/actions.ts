"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { costCenters } from "@/db/schema";
import {
	type ActionResult,
	handleActionError,
	revalidateForEntity,
} from "@/lib/actions/helpers";
import { getCurrentCompany } from "@/lib/auth/company";
import { getUserId } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { uuidSchema } from "@/lib/schemas/common";

const costCenterBaseSchema = z.object({
	name: z
		.string({ message: "Informe o nome do centro de custo." })
		.trim()
		.min(1, "Informe o nome do centro de custo."),
	alertThreshold: z
		.string()
		.trim()
		.optional()
		.transform((val) => {
			if (!val || val === "") return null;
			const parsed = Number.parseFloat(val.replace(",", "."));
			return Number.isNaN(parsed) || parsed < 0 ? null : String(parsed);
		}),
});

const createCostCenterSchema = costCenterBaseSchema.extend({
	companyId: uuidSchema("Empresa"),
});

const updateCostCenterSchema = costCenterBaseSchema.extend({
	id: uuidSchema("Centro de custo"),
	companyId: uuidSchema("Empresa"),
});

const deleteCostCenterSchema = z.object({
	id: uuidSchema("Centro de custo"),
	companyId: uuidSchema("Empresa"),
});

type CreateInput = z.infer<typeof createCostCenterSchema>;
type UpdateInput = z.infer<typeof updateCostCenterSchema>;
type DeleteInput = z.infer<typeof deleteCostCenterSchema>;

async function ensureCompanyAccess(companyId: string) {
	const userId = await getUserId();
	const ctx = await getCurrentCompany(userId);
	if (!ctx || ctx.company.id !== companyId) {
		throw new Error("Acesso negado a esta empresa.");
	}
}

export async function createCostCenterAction(
	input: CreateInput,
): Promise<ActionResult> {
	try {
		await ensureCompanyAccess(input.companyId);
		const data = createCostCenterSchema.parse(input);

		await db.insert(costCenters).values({
			name: data.name.trim(),
			alertThreshold: data.alertThreshold,
			companyId: data.companyId,
		});

		revalidateForEntity("cost_centers");

		return { success: true, message: "Centro de custo criado com sucesso." };
	} catch (error) {
		return handleActionError(error);
	}
}

export async function updateCostCenterAction(
	input: UpdateInput,
): Promise<ActionResult> {
	try {
		await ensureCompanyAccess(input.companyId);
		const data = updateCostCenterSchema.parse(input);

		const [updated] = await db
			.update(costCenters)
			.set({
				name: data.name.trim(),
				alertThreshold: data.alertThreshold,
				updatedAt: new Date(),
			})
			.where(
				and(
					eq(costCenters.id, data.id),
					eq(costCenters.companyId, data.companyId),
				),
			)
			.returning();

		if (!updated) {
			return {
				success: false,
				error: "Centro de custo não encontrado.",
			};
		}

		revalidateForEntity("cost_centers");

		return { success: true, message: "Centro de custo atualizado com sucesso." };
	} catch (error) {
		return handleActionError(error);
	}
}

export async function deleteCostCenterAction(
	input: DeleteInput,
): Promise<ActionResult> {
	try {
		await ensureCompanyAccess(input.companyId);
		const data = deleteCostCenterSchema.parse(input);

		const [deleted] = await db
			.delete(costCenters)
			.where(
				and(
					eq(costCenters.id, data.id),
					eq(costCenters.companyId, data.companyId),
				),
			)
			.returning();

		if (!deleted) {
			return {
				success: false,
				error: "Centro de custo não encontrado.",
			};
		}

		revalidateForEntity("cost_centers");

		return { success: true, message: "Centro de custo removido com sucesso." };
	} catch (error) {
		return handleActionError(error);
	}
}
