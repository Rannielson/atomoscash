"use client";

import { useMemo } from "react";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { LANCAMENTO_TRANSACTION_TYPES } from "@/lib/lancamentos/constants";
import { cn } from "@/lib/utils/ui";
import {
	getAccountLabel,
	getChildOptions,
	getLevel1Options,
	type ChartOfAccountTreeItem,
} from "@/lib/api/chart-of-accounts";
import { TransactionTypeSelectContent } from "../../select-items";
import type { ChartOfAccountSectionProps } from "./lancamento-dialog-types";

export function ChartOfAccountSection({
	formState,
	onFieldChange,
	chartOfAccountOptions,
	chartOfAccountsTree,
	isUpdateMode,
	hideTransactionType = false,
}: ChartOfAccountSectionProps) {
	const showTransactionTypeField = !isUpdateMode && !hideTransactionType;
	const transactionType: "Receita" | "Despesa" =
		formState.transactionType === "Receita" ? "Receita" : "Despesa";

	const level1Options = useMemo(() => {
		if (!chartOfAccountsTree?.length) return [];
		return getLevel1Options(chartOfAccountsTree, transactionType);
	}, [chartOfAccountsTree, transactionType]);

	const useCascading =
		Boolean(chartOfAccountsTree?.length) && level1Options.length > 0;

	const [level1Id, level2Id, level3Id] = useMemo(() => {
		const id = formState.chartOfAccountId;
		if (!id || !chartOfAccountsTree?.length) return [null, null, null];

		function findPath(
			node: ChartOfAccountTreeItem,
			targetId: string,
			path: string[],
		): string[] | null {
			const nextPath = [...path, node.id];
			if (node.id === targetId) return nextPath;
			for (const child of node.subAccounts ?? []) {
				const found = findPath(child, targetId, nextPath);
				if (found) return found;
			}
			return null;
		}

		for (const root of chartOfAccountsTree) {
			const path = findPath(root, id, []);
			if (path && path.length >= 1) {
				// path[0]=raiz (1, 2, 3...), path[1]=2.1, path[2]=2.1.1
				const l1 = path[0] ?? null;
				const l2 = path[1] ?? null;
				const l3 = path[2] ?? null;
				return [l1, l2, l3];
			}
		}
		return [null, null, null];
	}, [formState.chartOfAccountId, chartOfAccountsTree]);

	const level2Options = useMemo(() => {
		if (!useCascading || !chartOfAccountsTree || !level1Id) return [];
		return getChildOptions(level1Id, chartOfAccountsTree);
	}, [useCascading, chartOfAccountsTree, level1Id]);

	const level3Options = useMemo(() => {
		if (!useCascading || !chartOfAccountsTree || !level2Id) return [];
		return getChildOptions(level2Id, chartOfAccountsTree);
	}, [useCascading, chartOfAccountsTree, level2Id]);

	const selectedLabel = useMemo(() => {
		const id = formState.chartOfAccountId;
		if (!id) return null;
		if (useCascading && chartOfAccountsTree) {
			return getAccountLabel(id, chartOfAccountsTree);
		}
		return chartOfAccountOptions.find((o) => o.value === id)?.label ?? null;
	}, [
		formState.chartOfAccountId,
		useCascading,
		chartOfAccountsTree,
		chartOfAccountOptions,
	]);

	const handleLevel1Change = (value: string) => {
		onFieldChange("chartOfAccountId", value);
	};

	const handleLevel2Change = (value: string) => {
		onFieldChange("chartOfAccountId", value);
	};

	const handleLevel3Change = (value: string) => {
		onFieldChange("chartOfAccountId", value);
	};

	if (useCascading && chartOfAccountsTree?.length) {
		return (
			<div className="flex w-full flex-col gap-2 md:flex-row">
				{showTransactionTypeField ? (
					<div className="w-full space-y-1 md:w-1/2">
						<Label htmlFor="transactionType">Tipo de transação</Label>
						<Select
							value={formState.transactionType}
							onValueChange={(value) => {
								onFieldChange("transactionType", value);
								onFieldChange("chartOfAccountId", undefined);
							}}
						>
							<SelectTrigger id="transactionType" className="w-full">
								<SelectValue placeholder="Selecione">
									{formState.transactionType && (
										<TransactionTypeSelectContent
											label={formState.transactionType}
										/>
									)}
								</SelectValue>
							</SelectTrigger>
							<SelectContent>
								{LANCAMENTO_TRANSACTION_TYPES.filter(
									(type) => type !== "Transferência",
								).map((type) => (
									<SelectItem key={type} value={type}>
										<TransactionTypeSelectContent label={type} />
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				) : null}

				<div
					className={cn(
						"flex flex-col gap-2 w-full",
						showTransactionTypeField ? "md:w-1/2" : "md:w-full",
					)}
				>
					<Label>Plano de contas</Label>
					<div className="flex flex-col gap-2">
						{/* Nível 1: categoria (1, 2, 3...) */}
						<div className="space-y-1">
							<Select
								value={level1Id ?? ""}
								onValueChange={(v) => handleLevel1Change(v)}
							>
								<SelectTrigger>
									<SelectValue placeholder="1. Categoria (1, 2, 3…)" />
								</SelectTrigger>
								<SelectContent>
									{level1Options.map((opt) => (
										<SelectItem key={opt.value} value={opt.value}>
											{opt.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						{/* Nível 2: subcategoria (2.1, 2.2…) */}
						{level1Id && (level2Options.length > 0 || level2Id) ? (
							<div className="space-y-1">
								<Select
									value={level2Id ?? ""}
									onValueChange={(v) => handleLevel2Change(v)}
								>
									<SelectTrigger>
										<SelectValue placeholder="2. Subcategoria (2.1, 2.2…)" />
									</SelectTrigger>
									<SelectContent>
										{level2Options.length === 0 && level2Id ? (
											<SelectItem value={level2Id}>
												{getAccountLabel(level2Id, chartOfAccountsTree!) ?? level2Id}
											</SelectItem>
										) : (
											level2Options.map((opt) => (
												<SelectItem key={opt.value} value={opt.value}>
													{opt.label}
												</SelectItem>
											))
										)}
									</SelectContent>
								</Select>
							</div>
						) : null}

						{/* Nível 3: detalhe (2.1.1, 2.1.2…) */}
						{level2Id && (level3Options.length > 0 || level3Id) ? (
							<div className="space-y-1">
								<Select
									value={level3Id ?? ""}
									onValueChange={(v) => handleLevel3Change(v)}
								>
									<SelectTrigger>
										<SelectValue placeholder="3. Detalhe (2.1.1, 2.1.2…)" />
									</SelectTrigger>
									<SelectContent>
										{level3Options.length === 0 && level3Id ? (
											<SelectItem value={level3Id}>
												{getAccountLabel(level3Id, chartOfAccountsTree!) ?? level3Id}
											</SelectItem>
										) : (
											level3Options.map((opt) => (
												<SelectItem key={opt.value} value={opt.value}>
													{opt.label}
												</SelectItem>
											))
										)}
									</SelectContent>
								</Select>
							</div>
						) : null}
					</div>
				</div>
			</div>
		);
	}

	// Fallback: dropdown único (comportamento anterior)
	return (
		<div className="flex w-full flex-col gap-2 md:flex-row">
			{showTransactionTypeField ? (
				<div className="w-full space-y-1 md:w-1/2">
					<Label htmlFor="transactionType">Tipo de transação</Label>
					<Select
						value={formState.transactionType}
						onValueChange={(value) => onFieldChange("transactionType", value)}
					>
						<SelectTrigger id="transactionType" className="w-full">
							<SelectValue placeholder="Selecione">
								{formState.transactionType && (
									<TransactionTypeSelectContent
										label={formState.transactionType}
									/>
								)}
							</SelectValue>
						</SelectTrigger>
						<SelectContent>
							{LANCAMENTO_TRANSACTION_TYPES.filter(
								(type) => type !== "Transferência",
							).map((type) => (
								<SelectItem key={type} value={type}>
									<TransactionTypeSelectContent label={type} />
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			) : null}

			<div
				className={cn(
					"space-y-1 w-full",
					showTransactionTypeField ? "md:w-1/2" : "md:w-full",
				)}
			>
				<Label htmlFor="chartOfAccount">Plano de contas</Label>
				<Select
					value={formState.chartOfAccountId}
					onValueChange={(value) =>
						onFieldChange("chartOfAccountId", value)}
				>
					<SelectTrigger id="chartOfAccount" className="w-full">
						<SelectValue placeholder="Selecione">
							{selectedLabel}
						</SelectValue>
					</SelectTrigger>
					<SelectContent>
						{chartOfAccountOptions.length === 0 ? (
							<div className="px-2 py-6 text-center">
								<p className="text-sm text-muted-foreground">
									Nenhuma conta no plano. Configure em Plano de Contas.
								</p>
							</div>
						) : (
							chartOfAccountOptions.map((option) => (
								<SelectItem key={option.value} value={option.value}>
									{option.label}
								</SelectItem>
							))
						)}
					</SelectContent>
				</Select>
			</div>
		</div>
	);
}
