/**
 * Dados mockados para a página de contas (modo validação)
 */

import type { AccountData } from "@/app/(dashboard)/contas/data";

export const mockActiveAccounts: AccountData[] = [
	{
		id: "acc-001",
		name: "Conta Corrente",
		accountType: "checking",
		status: "active",
		note: null,
		logo: "bank",
		initialBalance: 85000,
		balance: 92100,
		excludeFromBalance: false,
		excludeInitialBalanceFromIncome: false,
	},
	{
		id: "acc-002",
		name: "Poupança",
		accountType: "savings",
		status: "active",
		note: null,
		logo: "piggy",
		initialBalance: 20000,
		balance: 32400,
		excludeFromBalance: false,
		excludeInitialBalanceFromIncome: false,
	},
];

export const mockArchivedAccounts: AccountData[] = [];

export const mockLogoOptions = ["bank", "piggy", "credit-card", "wallet"];

export function getMockContasData() {
	return {
		activeAccounts: mockActiveAccounts,
		archivedAccounts: mockArchivedAccounts,
		logoOptions: mockLogoOptions,
	};
}
