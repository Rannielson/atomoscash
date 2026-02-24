import { and, eq, gte, lte, ne } from "drizzle-orm";
import { lancamentos, pagadores } from "@/db/schema";
import { dbRead } from "@/lib/db";
import { PAGADOR_ROLE_ADMIN } from "@/lib/pagadores/constants";
import { getPreviousPeriod } from "@/lib/utils/period";
import { fetchTopEstabelecimentosData } from "@/lib/top-estabelecimentos/fetch-data";

const DESPESA = "Despesa";

export type FornecedorAgrupado = {
	name: string;
	count: number;
	totalAmount: number;
	avgAmount: number;
	categories: { name: string; count: number }[];
};

export type PeriodFilter = "3" | "6" | "12";

export type FornecedoresData = Awaited<
	ReturnType<typeof fetchTopEstabelecimentosData>
> & {
	/** Fornecedores com lançamentos no período selecionado */
	listaCadastradaNoPeriodo: string[];
	/** Todos os fornecedores já utilizados (histórico completo) */
	listaCadastradaCompleta: string[];
};

/**
 * Busca dados de fornecedores: lançamentos agrupados + lista de todos cadastrados.
 * Reutiliza fetchTopEstabelecimentosData (já filtra por Despesa).
 */
export async function fetchFornecedoresData(
	userId: string,
	currentPeriod: string,
	periodFilter: PeriodFilter = "6",
): Promise<FornecedoresData> {
	const data = await fetchTopEstabelecimentosData(
		userId,
		currentPeriod,
		periodFilter,
	);

	const months = parseInt(periodFilter, 10);
	const periods: string[] = [];
	let p = currentPeriod;
	for (let i = 0; i < months; i++) {
		periods.unshift(p);
		p = getPreviousPeriod(p);
	}
	const startPeriod = periods[0];

	const [listaCadastradaNoPeriodoRows, listaCadastradaCompleta] =
		await Promise.all([
			dbRead
				.select({ name: lancamentos.name })
				.from(lancamentos)
				.innerJoin(pagadores, eq(lancamentos.pagadorId, pagadores.id))
				.where(
					and(
						eq(lancamentos.userId, userId),
						eq(pagadores.role, PAGADOR_ROLE_ADMIN),
						eq(lancamentos.transactionType, DESPESA),
						gte(lancamentos.period, startPeriod),
						lte(lancamentos.period, currentPeriod),
					),
				)
				.groupBy(lancamentos.name)
				.orderBy(lancamentos.name),
			fetchListaCadastradaCompleta(userId),
		]);

	const listaCadastradaNoPeriodo = listaCadastradaNoPeriodoRows
		.map((r) => r.name)
		.filter((n) => n != null && n.trim().length > 0);

	return {
		...data,
		listaCadastradaNoPeriodo,
		listaCadastradaCompleta,
	};
}

/**
 * Lista todos os fornecedores já utilizados (independente do período).
 */
export async function fetchListaCadastradaCompleta(
	userId: string,
): Promise<string[]> {
	const rows = await dbRead
		.select({ name: lancamentos.name })
		.from(lancamentos)
		.innerJoin(pagadores, eq(lancamentos.pagadorId, pagadores.id))
		.where(
			and(
				eq(lancamentos.userId, userId),
				eq(pagadores.role, PAGADOR_ROLE_ADMIN),
				eq(lancamentos.transactionType, DESPESA),
				ne(lancamentos.name, ""),
			),
		)
		.groupBy(lancamentos.name)
		.orderBy(lancamentos.name);

	return rows.map((r) => r.name).filter((n) => n != null && n.trim().length > 0);
}
