/**
 * Cliente API para Plano de Contas (Chart of Accounts)
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5050";

export type AccountType = 1 | 2; // Revenue = 1, Expense = 2
export const ACCOUNT_TYPE_REVENUE: AccountType = 1;
export const ACCOUNT_TYPE_EXPENSE: AccountType = 2;

export type ChartOfAccountTreeItem = {
	id: string;
	code: string;
	name: string;
	type: AccountType;
	isReducerAccount: boolean;
	parentAccountId: string | null;
	isActive: boolean;
	subAccounts: ChartOfAccountTreeItem[];
};

export type CreateChartOfAccountInput = {
	code: string;
	name: string;
	type: AccountType;
	parentAccountId?: string | null;
	isReducerAccount?: boolean;
};

export type UpdateChartOfAccountInput = {
	name: string;
	type: AccountType;
	isReducerAccount?: boolean;
};

async function fetchApi<T>(
	endpoint: string,
	options?: RequestInit,
): Promise<T> {
	const res = await fetch(`${API_BASE}${endpoint}`, {
		...options,
		headers: {
			"Content-Type": "application/json",
			...(options?.headers as Record<string, string> ?? {}),
		},
	});
	if (!res.ok) {
		const text = await res.text();
		let err: string;
		try {
			const json = JSON.parse(text) as { error?: string };
			err = json.error ?? text;
		} catch {
			err = text;
		}
		throw new Error(err);
	}
	if (res.status === 204) return undefined as T;
	return res.json() as Promise<T>;
}

function tenantPath(tenantId: string) {
	return `/api/tenants/${tenantId}/chart-of-accounts`;
}

export async function getChartOfAccountsTree(
	tenantId: string,
	activeOnly = true,
): Promise<ChartOfAccountTreeItem[]> {
	const q = activeOnly ? "?activeOnly=true" : "?activeOnly=false";
	return fetchApi<ChartOfAccountTreeItem[]>(
		`${tenantPath(tenantId)}/tree${q}`,
	);
}

export async function seedChartOfAccounts(
	tenantId: string,
): Promise<void> {
	await fetchApi<void>(`${tenantPath(tenantId)}/seed`, {
		method: "POST",
	});
}

export async function createChartOfAccount(
	tenantId: string,
	input: CreateChartOfAccountInput,
): Promise<ChartOfAccountTreeItem> {
	return fetchApi<ChartOfAccountTreeItem>(
		`${tenantPath(tenantId)}`,
		{
			method: "POST",
			body: JSON.stringify({
				code: input.code.trim(),
				name: input.name.trim(),
				type: input.type,
				parentAccountId: input.parentAccountId ?? null,
				isReducerAccount: input.isReducerAccount ?? false,
			}),
		},
	);
}

export async function updateChartOfAccount(
	tenantId: string,
	id: string,
	input: UpdateChartOfAccountInput,
): Promise<ChartOfAccountTreeItem> {
	return fetchApi<ChartOfAccountTreeItem>(
		`${tenantPath(tenantId)}/${id}`,
		{
			method: "PUT",
			body: JSON.stringify({
				name: input.name.trim(),
				type: input.type,
				isReducerAccount: input.isReducerAccount ?? false,
			}),
		},
	);
}

export async function inactivateChartOfAccount(
	tenantId: string,
	id: string,
): Promise<void> {
	await fetchApi<void>(`${tenantPath(tenantId)}/${id}`, {
		method: "DELETE",
	});
}

/** Flatten tree to SelectOption[] - group = "1" (Receita) or "2" (Despesa), label = "code - name" */
export type ChartOfAccountSelectOption = {
	value: string;
	label: string;
	group: string;
	slug?: string | null;
};

function flattenTree(
	items: ChartOfAccountTreeItem[],
	acc: ChartOfAccountSelectOption[],
): void {
	for (const item of items) {
		if (!item.isActive) continue;
		const group = String(item.type);
		acc.push({
			value: item.id,
			label: `${item.code} - ${item.name}`,
			group,
			slug: `${item.code}-${item.name}`.toLowerCase().replace(/\s+/g, "-"),
		});
		if (item.subAccounts?.length) {
			flattenTree(item.subAccounts, acc);
		}
	}
}

export function chartOfAccountsTreeToSelectOptions(
	tree: ChartOfAccountTreeItem[],
): ChartOfAccountSelectOption[] {
	const result: ChartOfAccountSelectOption[] = [];
	flattenTree(tree, result);
	return result;
}

/** For slugged filters: { id, label, slug, type }[] */
export type ChartOfAccountSluggedOption = {
	id: string;
	label: string;
	slug: string;
	type: string | null;
};

function slugify(value: string): string {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		|| "item";
}

/** Opções para cascata: { value: id, label: "code - name" } */
/** Nível 1: raízes (1, 2, 3, 4, 5 para Despesa / 1 para Receita) */
export function getLevel1Options(
	tree: ChartOfAccountTreeItem[],
	transactionType: "Receita" | "Despesa",
): { value: string; label: string }[] {
	const typeNum = transactionType === "Despesa" ? ACCOUNT_TYPE_EXPENSE : ACCOUNT_TYPE_REVENUE;
	return tree
		.filter((r) => r.type === typeNum && r.isActive)
		.map((r) => ({ value: r.id, label: `${r.code} - ${r.name}` }))
		.sort((a, b) => a.label.localeCompare(b.label, "pt-BR", { sensitivity: "base" }));
}


export function getChildOptions(
	parentId: string,
	tree: ChartOfAccountTreeItem[],
): { value: string; label: string }[] {
	function find(node: ChartOfAccountTreeItem, id: string): ChartOfAccountTreeItem | null {
		if (node.id === id) return node;
		for (const child of node.subAccounts ?? []) {
			const found = find(child, id);
			if (found) return found;
		}
		return null;
	}
	for (const root of tree) {
		const parent = find(root, parentId);
		if (parent?.subAccounts?.length) {
			return parent.subAccounts
				.filter((s) => s.isActive)
				.map((s) => ({ value: s.id, label: `${s.code} - ${s.name}` }))
				.sort((a, b) => a.label.localeCompare(b.label, "pt-BR", { sensitivity: "base" }));
		}
	}
	return [];
}

/** Verifica se a conta pertence ao grupo 2 (Sinistros / Custos Operacionais) */
export function isSinistrosAccount(
	accountId: string | undefined,
	tree: ChartOfAccountTreeItem[],
): boolean {
	if (!accountId || !tree?.length) return false;
	function find(node: ChartOfAccountTreeItem, id: string): ChartOfAccountTreeItem | null {
		if (node.id === id) return node;
		for (const child of node.subAccounts ?? []) {
			const found = find(child, id);
			if (found) return found;
		}
		return null;
	}
	for (const root of tree) {
		const acc = find(root, accountId);
		if (acc) return acc.code.startsWith("2");
	}
	return false;
}

/** Verifica se conta tem filhos (para saber se mostrar próximo nível) */
export function hasChildren(accountId: string, tree: ChartOfAccountTreeItem[]): boolean {
	function find(node: ChartOfAccountTreeItem, id: string): boolean {
		if (node.id === id) return (node.subAccounts?.length ?? 0) > 0;
		for (const child of node.subAccounts ?? []) {
			if (find(child, id)) return true;
		}
		return false;
	}
	return tree.some((root) => find(root, accountId));
}

/** Busca label da conta por id */
export function getAccountLabel(
	accountId: string,
	tree: ChartOfAccountTreeItem[],
): string | null {
	function find(node: ChartOfAccountTreeItem, id: string): string | null {
		if (node.id === id) return `${node.code} - ${node.name}`;
		for (const child of node.subAccounts ?? []) {
			const found = find(child, id);
			if (found) return found;
		}
		return null;
	}
	for (const root of tree) {
		const label = find(root, accountId);
		if (label) return label;
	}
	return null;
}

export function chartOfAccountsTreeToSluggedFilters(
	tree: ChartOfAccountTreeItem[],
): ChartOfAccountSluggedOption[] {
	const seen = new Map<string, number>();
	const result: ChartOfAccountSluggedOption[] = [];

	function walk(items: ChartOfAccountTreeItem[]) {
		for (const item of items) {
			if (!item.isActive) continue;
			const label = `${item.code} - ${item.name}`.trim() || "Sem descrição";
			const base = slugify(label);
			const count = seen.get(base) ?? 0;
			seen.set(base, count + 1);
			const slug = count === 0 ? base : `${base}-${count + 1}`;
			result.push({
				id: item.id,
				label,
				slug,
				type: String(item.type),
			});
			if (item.subAccounts?.length) {
				walk(item.subAccounts);
			}
		}
	}
	walk(tree);
	return result.sort((a, b) =>
		a.label.localeCompare(b.label, "pt-BR", { sensitivity: "base" }),
	);
}
