import { asc, eq } from "drizzle-orm";
import { costCenters } from "@/db/schema";
import { db } from "@/lib/db";

export async function fetchCostCentersByCompany(companyId: string) {
	return db
		.select()
		.from(costCenters)
		.where(eq(costCenters.companyId, companyId))
		.orderBy(asc(costCenters.name));
}
