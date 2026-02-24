/**
 * Dados mockados para a página de lançamentos (modo validação)
 */

import type { LancamentoItem, SelectOption } from "@/components/lancamentos/types";

const MOCK_USER_ID = "mock-user-001";

function mapMockRowToLancamentoItem(
	row: (typeof mockLancamentosRows)[number],
): LancamentoItem {
	const amount = Number.parseFloat(row.amount);
	return {
		id: row.id,
		userId: MOCK_USER_ID,
		name: row.name,
		purchaseDate: row.purchaseDate.toISOString().slice(0, 10),
		period: row.period,
		transactionType: row.transactionType,
		amount,
		condition: row.condition,
		paymentMethod: row.paymentMethod,
		pagadorId: row.pagador.id,
		pagadorName: row.pagador.name,
		pagadorAvatar: row.pagador.avatarUrl,
		pagadorRole: "admin",
		contaId: row.conta?.id ?? null,
		contaName: row.conta?.name ?? null,
		contaLogo: row.conta?.logo ?? null,
		cartaoId: row.cartao?.id ?? null,
		cartaoName: row.cartao?.name ?? null,
		cartaoLogo: row.cartao?.logo ?? null,
		chartOfAccountId: row.chartOfAccount?.id ?? null,
		chartOfAccountCode: row.chartOfAccount?.code ?? null,
		chartOfAccountName: row.chartOfAccount?.name ?? null,
		chartOfAccountType: row.chartOfAccount?.type ?? null,
		costCenterId: null,
		costCenterName: null,
		installmentCount: null,
		recurrenceCount: null,
		currentInstallment: null,
		dueDate: null,
		boletoPaymentDate: null,
		note: row.note,
		isSettled: row.condition === "settled",
		isDivided: false,
		isAnticipated: false,
		anticipationId: null,
		seriesId: null,
	};
}

export function getMockLancamentosData() {
	return {
		lancamentosData: mockLancamentosRows.map(mapMockRowToLancamentoItem),
		optionSets: mockLancamentosOptionSets,
		estabelecimentos: mockEstabelecimentos,
	};
}

export const mockLancamentosRows: Array<{
	id: string;
	name: string;
	amount: string;
	purchaseDate: Date;
	transactionType: string;
	condition: string;
	paymentMethod: string;
	period: string;
	note: string | null;
	conta: { id: string; name: string; logo: string } | null;
	cartao: { id: string; name: string; logo: string } | null;
	chartOfAccount: { id: string; code: string; name: string; type: number } | null;
	pagador: { id: string; name: string; avatarUrl: string | null };
}> = [
	{
		id: "tx-001",
		name: "Supermercado",
		amount: "-245.90",
		purchaseDate: new Date("2025-02-18"),
		transactionType: "Despesa",
		condition: "settled",
		paymentMethod: "PIX",
		period: "2025-02",
		note: null,
		conta: { id: "acc-001", name: "Conta Corrente", logo: "bank" },
		cartao: null,
		chartOfAccount: { id: "coa-1", code: "6.1", name: "Alimentação", type: 2 },
		pagador: { id: "pag-001", name: "Principal", avatarUrl: null },
	},
	{
		id: "tx-002",
		name: "Salário",
		amount: "4580.00",
		purchaseDate: new Date("2025-02-05"),
		transactionType: "Receita",
		condition: "settled",
		paymentMethod: "TED",
		period: "2025-02",
		note: null,
		conta: { id: "acc-001", name: "Conta Corrente", logo: "bank" },
		cartao: null,
		chartOfAccount: { id: "coa-2", code: "1.1", name: "Salário", type: 1 },
		pagador: { id: "pag-001", name: "Principal", avatarUrl: null },
	},
];

export const mockFilterSources = {
	pagadorRows: [
		{ id: "pag-001", name: "Principal", role: "admin", avatarUrl: null },
	],
	contaRows: [
		{ id: "acc-001", name: "Conta Corrente", logo: "bank", accountType: "checking" },
	],
	cartaoRows: [] as Array<{ id: string; name: string; logo: string }>,
};

export const mockLancamentosOptionSets = {
	pagadorOptions: [{ value: "pag-001", label: "Principal" }] as SelectOption[],
	splitPagadorOptions: [{ value: "pag-001", label: "Principal" }] as SelectOption[],
	defaultPagadorId: "pag-001" as string | null,
	contaOptions: [{ value: "acc-001", label: "Conta Corrente" }] as SelectOption[],
	cartaoOptions: [] as SelectOption[],
	chartOfAccountOptions: [
		{ value: "coa-1", label: "6.1 - Alimentação", group: "2" },
		{ value: "coa-2", label: "1.1 - Salário", group: "1" },
	] as SelectOption[],
	pagadorFilterOptions: [{ slug: "principal", label: "Principal" }],
	chartOfAccountFilterOptions: [
		{ slug: "6-1-alimentacao", label: "6.1 - Alimentação" },
		{ slug: "1-1-salario", label: "1.1 - Salário" },
	],
	contaCartaoFilterOptions: [{ slug: "conta-corrente", label: "Conta Corrente", kind: "conta" as const }],
};

export const mockEstabelecimentos = ["Supermercado XYZ", "Posto Shell", "Farmácia"];
