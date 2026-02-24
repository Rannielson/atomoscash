"use client";

import { useEffect } from "react";
import { CurrencyInput } from "@/components/ui/currency-input";
import { DatePicker } from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import {
	addMonthsToDate,
	formatDateForDb,
	parseLocalDateString,
} from "@/lib/utils/date";
import type { FormState } from "./lancamento-dialog-types";

export interface CustomInstallmentsSectionProps {
	formState: FormState;
	onFieldChange: <Key extends keyof FormState>(
		key: Key,
		value: FormState[Key],
	) => void;
	totalAmount: number;
}

export function CustomInstallmentsSection({
	formState,
	onFieldChange,
	totalAmount,
}: CustomInstallmentsSectionProps) {
	const count = Number(formState.installmentCount) || 0;
	const customInstallments = formState.customInstallments ?? [];

	// Inicializa customInstallments quando count muda ou está vazio
	useEffect(() => {
		if (count < 2 || formState.expensePaymentStatus !== "provisioned") return;

		const existing = customInstallments;
		if (existing.length === count) return;

		const baseDate = formState.purchaseDate
			? parseLocalDateString(formState.purchaseDate)
			: new Date();
		const equalAmount = totalAmount > 0 ? (totalAmount / count).toFixed(2) : "";

		const initial: Array<{ amount: string; dueDate: string }> = [];
		for (let i = 0; i < count; i++) {
			const dueDate = formatDateForDb(addMonthsToDate(baseDate, i));
			initial.push({
				amount: existing[i]?.amount ?? equalAmount,
				dueDate: existing[i]?.dueDate ?? dueDate,
			});
		}
		onFieldChange("customInstallments", initial);
	}, [
		count,
		formState.purchaseDate,
		formState.expensePaymentStatus,
		totalAmount,
		onFieldChange,
	]);

	if (count < 2) return null;

	const handleInstallmentChange = (
		index: number,
		field: "amount" | "dueDate",
		value: string,
	) => {
		const next = [...(formState.customInstallments ?? [])];
		if (!next[index]) return;
		next[index] = { ...next[index], [field]: value };
		onFieldChange("customInstallments", next);
	};

	const installmentsSum = customInstallments.reduce(
		(sum, i) => sum + (Number.parseFloat(i.amount) || 0),
		0,
	);
	const exceedsTotal = totalAmount > 0 && installmentsSum > totalAmount + 0.01;

	return (
		<div className="space-y-3">
			<div className="flex items-center justify-between">
				<Label>Parcelas (valor e data de vencimento)</Label>
				{exceedsTotal ? (
					<span className="text-xs text-destructive">
						Soma das parcelas não pode superar o total (R${" "}
						{totalAmount.toLocaleString("pt-BR", {
							minimumFractionDigits: 2,
							maximumFractionDigits: 2,
						})}
						)
					</span>
				) : null}
			</div>
			<div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
				{customInstallments.map((inst, index) => (
					<div
						key={index}
						className="flex gap-2 items-center flex-wrap"
					>
						<span className="text-xs font-medium w-6">
							{index + 1}ª
						</span>
						<CurrencyInput
							value={inst.amount}
							onValueChange={(v) =>
								handleInstallmentChange(index, "amount", v)
							}
							placeholder="R$ 0,00"
							className="flex-1 min-w-[100px]"
						/>
						<DatePicker
							value={inst.dueDate}
							onChange={(v) =>
								handleInstallmentChange(index, "dueDate", v ?? "")
							}
							placeholder="Vencimento"
							className="flex-1 min-w-[120px]"
						/>
					</div>
				))}
			</div>
		</div>
	);
}
