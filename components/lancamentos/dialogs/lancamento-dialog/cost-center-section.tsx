"use client";

import Link from "next/link";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import type { CostCenterSectionProps } from "./lancamento-dialog-types";

const COST_CENTER_NONE = "__none__";

export function CostCenterSection({
	formState,
	onFieldChange,
	costCenterOptions,
}: CostCenterSectionProps) {
	const selectValue =
		formState.costCenterId === undefined
			? ""
			: formState.costCenterId === ""
				? COST_CENTER_NONE
				: formState.costCenterId;

	return (
		<div className="space-y-1">
			<Label htmlFor="costCenter">Centro de Custo</Label>
			{costCenterOptions?.length ? (
				<Select
					value={selectValue}
					onValueChange={(value) =>
						onFieldChange(
							"costCenterId",
							value === COST_CENTER_NONE ? "" : value,
						)
					}
				>
					<SelectTrigger id="costCenter">
						<SelectValue placeholder="Selecione o centro de custo (opcional)" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value={COST_CENTER_NONE}>Nenhum</SelectItem>
						{costCenterOptions.map((opt) => (
							<SelectItem key={opt.value} value={opt.value}>
								{opt.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			) : (
				<div className="rounded-lg border border-dashed bg-muted/30 p-3 text-sm text-muted-foreground">
					Nenhum centro de custo cadastrado.{" "}
					<Link href="/centro-custo" className="underline hover:text-foreground">
						Cadastre em Centro de Custo
					</Link>
					.
				</div>
			)}
		</div>
	);
}
