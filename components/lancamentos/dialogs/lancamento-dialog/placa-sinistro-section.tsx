"use client";

import { useState } from "react";
import { RiSearchLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { upsertVeiculoFromHinovaAction } from "@/app/(dashboard)/lancamentos/actions";
import { buscarVeiculoHinova, type HinovaVeiculoItem } from "@/lib/api/hinova";
import { cn } from "@/lib/utils/ui";
import type { PlacaSinistroSectionProps } from "./lancamento-dialog-types";

export function PlacaSinistroSection({
	formState,
	onFieldChange,
	tenantId,
	cooperativaCostCenterMap = {},
}: PlacaSinistroSectionProps) {
	const [busy, setBusy] = useState(false);
	const [veiculoEncontrado, setVeiculoEncontrado] =
		useState<HinovaVeiculoItem | null>(null);
	const [erro, setErro] = useState<string | null>(null);

	const handleBuscar = async () => {
		const placa = formState.placaOuChassi?.trim();
		if (!placa || !tenantId) return;
		setBusy(true);
		setErro(null);
		setVeiculoEncontrado(null);
		onFieldChange("veiculoId", undefined);
		try {
			const items = await buscarVeiculoHinova(tenantId, placa);
			if (items.length === 0) {
				setErro("Nenhum veículo encontrado para esta placa/chassi.");
				return;
			}
			const primeiro = items[0] as HinovaVeiculoItem;
			setVeiculoEncontrado(primeiro);

			// Mapear cooperativa → centro de custo
			const codigoCooperativa = primeiro.codigo_cooperativa;
			if (codigoCooperativa && cooperativaCostCenterMap[codigoCooperativa]) {
				onFieldChange(
					"costCenterId",
					cooperativaCostCenterMap[codigoCooperativa],
				);
			}

			// Persistir veículo no banco e vincular ao lançamento
			const result = await upsertVeiculoFromHinovaAction(tenantId, primeiro);
			if (result.success && result.data) {
				onFieldChange("veiculoId", result.data.veiculoId);
			} else if (!result.success) {
				setErro(result.error ?? "Erro ao salvar dados do veículo");
			}
		} catch (e) {
			setErro(e instanceof Error ? e.message : "Erro ao buscar veículo");
		} finally {
			setBusy(false);
		}
	};

	return (
		<div className="space-y-2">
			<Label htmlFor="placaOuChassi">Placa ou Chassi do veículo *</Label>
			<div className="flex gap-2">
				<Input
					id="placaOuChassi"
					placeholder="Ex: AAA9999 ou chassi"
					value={formState.placaOuChassi ?? ""}
					onChange={(e) => {
						onFieldChange("placaOuChassi", e.target.value);
						setVeiculoEncontrado(null);
						setErro(null);
					}}
					className="flex-1"
					autoFocus
				/>
				<Button
					type="button"
					variant="secondary"
					onClick={handleBuscar}
					disabled={busy || !formState.placaOuChassi?.trim()}
					className="shrink-0 gap-1"
				>
					<RiSearchLine className={cn("size-4", busy && "animate-pulse")} />
					{busy ? "Buscando..." : "Buscar"}
				</Button>
			</div>
			{erro && (
				<p className="text-sm text-destructive">{erro}</p>
			)}
			{veiculoEncontrado && (
				<div className="rounded-lg border bg-muted/30 p-2 text-xs text-muted-foreground">
					<span className="font-medium text-foreground">
						{veiculoEncontrado.marca} {veiculoEncontrado.modelo}{" "}
						{veiculoEncontrado.ano_modelo}
					</span>
					{veiculoEncontrado.nome && (
						<> — {veiculoEncontrado.nome}</>
					)}
				</div>
			)}
		</div>
	);
}
