import { and, eq, gte, inArray, isNull, lte, ne, or, sql } from "drizzle-orm";
import { contas, lancamentos } from "@/db/schema";
import { toNumber } from "@/lib/dashboard/common";
import { dbRead } from "@/lib/db";
import { getAdminPagadorId } from "@/lib/pagadores/get-admin-id";
import { INITIAL_BALANCE_NOTE } from "@/lib/accounts/constants";

export type FluxoDia = {
	date: string;
	inflows: number;
	outflows: number;
};

export type FluxoCaixaDiarioData = {
	dias: FluxoDia[];
};

function next7Days(): string[] {
	const today = new Date();
	const dates: string[] = [];
	for (let i = 0; i < 7; i++) {
		const d = new Date(today);
		d.setDate(d.getDate() + i);
		dates.push(d.toISOString().slice(0, 10));
	}
	return dates;
}

export async function fetchFluxoCaixaDiario(
	userIds: string[],
): Promise<FluxoCaixaDiarioData> {
	if (userIds.length === 0) {
		return { dias: [] };
	}

	const adminPagadorId =
		userIds.length === 1 ? await getAdminPagadorId(userIds[0]) : null;
	if (userIds.length === 1 && !adminPagadorId) {
		return { dias: [] };
	}

	const todayStr = new Date().toISOString().slice(0, 10);
	const lastDayStr = next7Days()[6];
	const today = new Date(todayStr + "T00:00:00.000Z");
	const lastDay = new Date(lastDayStr + "T23:59:59.999Z");

	const userIdCond =
		userIds.length === 1
			? eq(lancamentos.userId, userIds[0])
			: inArray(lancamentos.userId, userIds);

	const rows = await dbRead
		.select({
			// Evita erro toISOString: PG retorna string, Drizzle espera Date
			dueDate: sql<string>`${lancamentos.dueDate}::text`.as("dueDate"),
			transactionType: lancamentos.transactionType,
			total: sql<number>`coalesce(sum(abs(${lancamentos.amount})), 0)`,
		})
		.from(lancamentos)
		.leftJoin(contas, eq(lancamentos.contaId, contas.id))
		.where(
			and(
				userIdCond,
				...(adminPagadorId ? [eq(lancamentos.pagadorId, adminPagadorId)] : []),
				or(
					eq(lancamentos.isSettled, false),
					sql`${lancamentos.isSettled} IS NULL`,
				),
				or(
					isNull(lancamentos.note),
					ne(lancamentos.note, INITIAL_BALANCE_NOTE),
				),
				sql`${lancamentos.dueDate} IS NOT NULL`,
				gte(lancamentos.dueDate, today),
				lte(lancamentos.dueDate, lastDay),
			),
		)
		.groupBy(lancamentos.dueDate, lancamentos.transactionType);

	const map = new Map<string, { inflows: number; outflows: number }>();
	for (const d of next7Days()) {
		map.set(d, { inflows: 0, outflows: 0 });
	}

	function toDateKey(v: unknown): string {
		if (v instanceof Date) return v.toISOString().slice(0, 10);
		if (typeof v === "string") return v.slice(0, 10);
		return String(v ?? "").slice(0, 10);
	}

	for (const row of rows) {
		const dateKey = toDateKey(row.dueDate);
		if (!dateKey || !map.has(dateKey)) continue;
		const entry = map.get(dateKey)!;
		const val = toNumber(row.total ?? 0);
		if (row.transactionType === "Receita") {
			entry.inflows += val;
		} else {
			entry.outflows += val;
		}
	}

	const dias: FluxoDia[] = next7Days().map((date) => {
		const e = map.get(date)!;
		return { date, inflows: e.inflows, outflows: e.outflows };
	});

	return { dias };
}
