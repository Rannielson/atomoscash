"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import {
	createChartOfAccount,
	updateChartOfAccount,
	type ChartOfAccountTreeItem,
	type CreateChartOfAccountInput,
	type UpdateChartOfAccountInput,
	ACCOUNT_TYPE_REVENUE,
	ACCOUNT_TYPE_EXPENSE,
} from "@/lib/api/chart-of-accounts";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { useControlledState } from "@/hooks/use-controlled-state";
import { useFormState } from "@/hooks/use-form-state";
import { cn } from "@/lib/utils/ui";

export type ChartOfAccountFormValues = {
	code: string;
	name: string;
	type: 1 | 2;
	parentAccountId: string | null;
	isReducerAccount: boolean;
};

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

function flattenForParentSelect(
	items: ChartOfAccountTreeItem[],
	_parentId: string | null,
	depth = 0,
): { id: string; code: string; name: string; depth: number }[] {
	const result: { id: string; code: string; name: string; depth: number }[] = [];
	for (const item of items) {
		// Só níveis 1 e 2 podem ter filhos (formato 1, 1.1 - máx 3 níveis)
		const parts = item.code.split(".");
		if (parts.length < 3) {
			result.push({
				id: item.id,
				code: item.code,
				name: item.name,
				depth,
			});
		}
		if (item.subAccounts.length > 0) {
			result.push(
				...flattenForParentSelect(
					item.subAccounts,
					item.id,
					depth + 1,
				),
			);
		}
	}
	return result;
}

function suggestNextCode(
	parent: ChartOfAccountTreeItem | null,
	tree: ChartOfAccountTreeItem[],
): string {
	const allItems = flattenTree(tree);
	if (!parent) {
		const rootCodes = allItems
			.filter((x) => !x.parentAccountId)
			.map((x) => {
				const n = parseInt(x.code, 10);
				return isNaN(n) ? 0 : n;
			});
		const max = rootCodes.length > 0 ? Math.max(...rootCodes) : 0;
		return String(max + 1);
	}

	const siblings = allItems.filter(
		(x) => x.parentAccountId === parent.id,
	);
	const prefix = parent.code + ".";
	const lastNum = siblings.reduce((acc, s) => {
		const suffix = s.code.replace(prefix, "");
		const n = parseInt(suffix, 10);
		return isNaN(n) ? acc : Math.max(acc, n);
	}, 0);
	return `${prefix}${lastNum + 1}`;
}

interface ChartOfAccountDialogProps {
	mode: "create" | "update";
	tenantId: string;
	trigger?: React.ReactNode;
	account?: ChartOfAccountTreeItem | null;
	parentAccount?: ChartOfAccountTreeItem | null;
	tree: ChartOfAccountTreeItem[];
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	onSuccess?: () => void;
}

const buildInitialValues = ({
	account,
	parentAccount,
	tree,
}: {
	account?: ChartOfAccountTreeItem | null;
	parentAccount?: ChartOfAccountTreeItem | null;
	tree: ChartOfAccountTreeItem[];
}): ChartOfAccountFormValues => {
	const flat = flattenForParentSelect(tree, null);
	const defaultParent = parentAccount?.id ?? (flat[0]?.id ?? null);

	return {
		code:
			account?.code ??
			suggestNextCode(parentAccount ?? null, tree),
		name: account?.name ?? "",
		type: (account?.type as 1 | 2) ?? ACCOUNT_TYPE_REVENUE,
		parentAccountId: account?.parentAccountId ?? defaultParent,
		isReducerAccount: account?.isReducerAccount ?? false,
	};
};

export function ChartOfAccountDialog({
	mode,
	tenantId,
	trigger,
	account,
	parentAccount,
	tree,
	open,
	onOpenChange,
	onSuccess,
}: ChartOfAccountDialogProps) {
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [isPending, startTransition] = useTransition();

	const [dialogOpen, setDialogOpen] = useControlledState(
		open,
		false,
		onOpenChange,
	);

	const initialParent = parentAccount ?? (account ? null : null);
	const initialState = buildInitialValues({
		account,
		parentAccount: initialParent,
		tree,
	});

	const { formState, updateField, setFormState } =
		useFormState<ChartOfAccountFormValues>(initialState);

	useEffect(() => {
		if (dialogOpen) {
			const next = buildInitialValues({
				account,
				parentAccount: initialParent,
				tree,
			});
			setFormState(next);
			setErrorMessage(null);
		}
	}, [dialogOpen, account, initialParent, tree, setFormState]);

	useEffect(() => {
		if (!dialogOpen) setErrorMessage(null);
	}, [dialogOpen]);

	const parentOptions = flattenForParentSelect(tree, null);

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		setErrorMessage(null);

		if (mode === "update" && !account?.id) {
			setErrorMessage("Conta inválida.");
			return;
		}

		startTransition(async () => {
			try {
				if (mode === "create") {
					const input: CreateChartOfAccountInput = {
						code: formState.code.trim(),
						name: formState.name.trim(),
						type: formState.type,
						parentAccountId:
							formState.parentAccountId || null,
						isReducerAccount: formState.isReducerAccount,
					};
					await createChartOfAccount(tenantId, input);
					toast.success("Conta cadastrada.");
				} else {
					const input: UpdateChartOfAccountInput = {
						name: formState.name.trim(),
						type: formState.type,
						isReducerAccount: formState.isReducerAccount,
					};
					await updateChartOfAccount(
						tenantId,
						account!.id,
						input,
					);
					toast.success("Conta atualizada.");
				}
				setDialogOpen(false);
				onSuccess?.();
			} catch (err) {
				const msg =
					err instanceof Error ? err.message : "Erro ao salvar.";
				setErrorMessage(msg);
				toast.error(msg);
			}
		});
	};

	const content = (
		<form onSubmit={handleSubmit} className="flex flex-col gap-4">
			{mode === "create" && (
				<>
					<div className="flex flex-col gap-2">
						<Label htmlFor="parent">Conta pai</Label>
						<Select
							value={formState.parentAccountId ?? "root"}
							onValueChange={(v) =>
								updateField(
									"parentAccountId",
									v === "root" ? null : v,
								)
							}
						>
							<SelectTrigger id="parent">
								<SelectValue placeholder="Raiz (nível 1)" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="root">Raiz (nível 1)</SelectItem>
								{parentOptions.map((opt) => (
									<SelectItem key={opt.id} value={opt.id}>
										<span
											className={cn(
												opt.depth > 0 && "pl-4",
											)}
										>
											{opt.code} - {opt.name}
										</span>
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="flex flex-col gap-2">
						<Label htmlFor="code">Código</Label>
						<Input
							id="code"
							value={formState.code}
							onChange={(e) =>
								updateField("code", e.target.value)}
							placeholder="1, 1.1 ou 1.1.1"
							required
						/>
						<p className="text-xs text-muted-foreground">
							Formato hierárquico: 1, 1.1 ou 1.1.1
						</p>
					</div>
				</>
			)}
			<div className="flex flex-col gap-2">
				<Label htmlFor="name">Nome</Label>
				<Input
					id="name"
					value={formState.name}
					onChange={(e) =>
						updateField("name", e.target.value)}
					placeholder="Ex.: Receitas de Vendas"
					required
				/>
			</div>
			<div className="flex flex-col gap-2">
				<Label htmlFor="type">Tipo</Label>
				<Select
					value={String(formState.type)}
					onValueChange={(v) =>
						updateField("type", parseInt(v, 10) as 1 | 2)}
				>
					<SelectTrigger id="type">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value={String(ACCOUNT_TYPE_REVENUE)}>
							Receita
						</SelectItem>
						<SelectItem value={String(ACCOUNT_TYPE_EXPENSE)}>
							Despesa
						</SelectItem>
					</SelectContent>
				</Select>
			</div>
			<div className="flex items-center gap-2">
				<input
					type="checkbox"
					id="isReducer"
					checked={formState.isReducerAccount}
					onChange={(e) =>
						updateField("isReducerAccount", e.target.checked)}
					className="h-4 w-4 rounded border-input"
				/>
				<Label htmlFor="isReducer" className="font-normal cursor-pointer">
					Conta redutora (ex.: Franquias Recebidas)
				</Label>
			</div>
			{errorMessage && (
				<p className="text-sm text-destructive">{errorMessage}</p>
			)}
			<DialogFooter>
				<Button
					type="button"
					variant="outline"
					onClick={() => setDialogOpen(false)}
					disabled={isPending}
				>
					Cancelar
				</Button>
				<Button type="submit" disabled={isPending}>
					{isPending ? "Salvando..." : mode === "create" ? "Cadastrar" : "Salvar"}
				</Button>
			</DialogFooter>
		</form>
	);

	return (
		<Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
			{trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
			<DialogContent>
				<DialogHeader>
					<DialogTitle>
						{mode === "create" ? "Nova conta" : "Editar conta"}
					</DialogTitle>
					<DialogDescription>
						{mode === "create"
							? "Adicione uma conta ao plano de contas."
							: "Altere os dados da conta. Código e hierarquia não podem ser alterados."}
					</DialogDescription>
				</DialogHeader>
				{content}
			</DialogContent>
		</Dialog>
	);
}
