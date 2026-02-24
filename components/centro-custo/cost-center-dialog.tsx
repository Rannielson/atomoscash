"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import {
	createCostCenterAction,
	updateCostCenterAction,
} from "@/app/(dashboard)/centro-custo/actions";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type CostCenterItem = {
	id: string;
	name: string;
	alertThreshold: string | null;
	companyId: string;
};

interface CostCenterDialogProps {
	mode: "create" | "update";
	companyId: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	costCenter?: CostCenterItem | null;
	onSuccess: () => void;
}

export function CostCenterDialog({
	mode,
	companyId,
	open,
	onOpenChange,
	costCenter,
	onSuccess,
}: CostCenterDialogProps) {
	const [isPending, startTransition] = useTransition();
	const [name, setName] = useState("");
	const [alertThreshold, setAlertThreshold] = useState("");
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (open) {
			setError(null);
			if (mode === "update" && costCenter) {
				setName(costCenter.name);
				setAlertThreshold(
					costCenter.alertThreshold
						? String(Number(costCenter.alertThreshold).toFixed(2))
						: "",
				);
			} else {
				setName("");
				setAlertThreshold("");
			}
		}
	}, [open, mode, costCenter]);

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);
		const trimmedName = name.trim();
		if (!trimmedName) {
			setError("Informe o nome do centro de custo.");
			return;
		}

		startTransition(async () => {
			const thresholdValue = alertThreshold.trim();
			const thresholdForApi =
				thresholdValue && !Number.isNaN(Number(thresholdValue))
					? thresholdValue
					: undefined;

			if (mode === "create") {
				const result = await createCostCenterAction({
					name: trimmedName,
					alertThreshold: thresholdForApi,
					companyId,
				});
				if (result.success) {
					toast.success(result.message);
					onOpenChange(false);
					onSuccess();
				} else {
					setError(result.error ?? "Erro ao criar.");
					toast.error(result.error);
				}
			} else if (costCenter) {
				const result = await updateCostCenterAction({
					id: costCenter.id,
					name: trimmedName,
					alertThreshold: thresholdForApi,
					companyId,
				});
				if (result.success) {
					toast.success(result.message);
					onOpenChange(false);
					onSuccess();
				} else {
					setError(result.error ?? "Erro ao atualizar.");
					toast.error(result.error);
				}
			}
		});
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>
						{mode === "create" ? "Novo centro de custo" : "Editar centro de custo"}
					</DialogTitle>
					<DialogDescription>
						{mode === "create"
							? "Cadastre um centro de custo. Opcionalmente, defina um limite de alerta para despesas."
							: "Altere os dados do centro de custo."}
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={handleSubmit}>
					<div className="grid gap-4 py-4">
						<div className="grid gap-2">
							<Label htmlFor="name">Nome *</Label>
							<Input
								id="name"
								value={name}
								onChange={(e) => setName(e.target.value)}
								placeholder="Ex: Marketing, TI, Vendas"
								disabled={isPending}
							/>
						</div>
						<div className="grid gap-2">
							<Label htmlFor="alertThreshold">
								Limite de alerta (R$) - opcional
							</Label>
							<CurrencyInput
								id="alertThreshold"
								value={alertThreshold}
								onValueChange={setAlertThreshold}
								placeholder="R$ 0,00"
								disabled={isPending}
							/>
							<p className="text-xs text-muted-foreground">
								Quando as despesas do período ultrapassarem este valor, um alerta
								será exibido na tela principal.
							</p>
						</div>
						{error && (
							<p className="text-sm text-destructive">{error}</p>
						)}
					</div>
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => onOpenChange(false)}
							disabled={isPending}
						>
							Cancelar
						</Button>
						<Button type="submit" disabled={isPending}>
							{isPending ? "Salvando..." : mode === "create" ? "Criar" : "Salvar"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
