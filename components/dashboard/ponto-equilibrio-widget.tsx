"use client";

import { useMemo } from "react";
import { Pie, PieChart, Tooltip } from "recharts";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";

type PontoEquilibrioWidgetProps = {
	faltam: number;
	coberto: boolean;
	despesasTotal?: number;
	receitasConfirmadas?: number;
};

const formatCurrency = (v: number) =>
	new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	}).format(v);

const PIE_COLORS = { receitas: "#22c55e", despesas: "#ef4444" };

export function PontoEquilibrioWidget({
	faltam,
	coberto,
	despesasTotal = 0,
	receitasConfirmadas = 0,
}: PontoEquilibrioWidgetProps) {
	const chartConfig: ChartConfig = useMemo(
		() => ({
			receitas: { label: "Receitas", color: PIE_COLORS.receitas },
			despesas: { label: "Despesas", color: PIE_COLORS.despesas },
		}),
		[],
	);

	const pieData = useMemo(() => {
		const total = receitasConfirmadas + despesasTotal;
		if (total === 0) return [];
		return [
			{
				name: "Receitas",
				value: receitasConfirmadas,
				fill: PIE_COLORS.receitas,
			},
			{
				name: "Despesas",
				value: despesasTotal,
				fill: PIE_COLORS.despesas,
			},
		];
	}, [receitasConfirmadas, despesasTotal]);

	const hasData = pieData.some((d) => d.value > 0);

	return (
		<div className="flex flex-col gap-3">
			<div className="flex items-center gap-4">
				{hasData && (
					<ChartContainer config={chartConfig} className="h-[100px] w-[100px] shrink-0">
						<PieChart>
							<Pie
								data={pieData}
								cx="50%"
								cy="50%"
								innerRadius={28}
								outerRadius={42}
								paddingAngle={2}
								dataKey="value"
								nameKey="name"
							/>
							<Tooltip
								content={({ active, payload }) => {
									if (active && payload?.[0]) {
										const d = payload[0].payload;
										return (
											<div className="rounded-lg border bg-background p-2 text-xs shadow-sm">
												<div className="font-medium">{d.name}</div>
												<div className="text-muted-foreground">
													{formatCurrency(d.value)}
												</div>
											</div>
										);
									}
									return null;
								}}
							/>
						</PieChart>
					</ChartContainer>
				)}
				<div className="flex-1 text-center py-2">
					{coberto ? (
						<p className="text-lg font-semibold text-green-600">Custos cobertos</p>
					) : (
						<p className="text-sm text-muted-foreground">
							Faltam{" "}
							<span className="font-bold text-foreground">
								{formatCurrency(faltam)}
							</span>{" "}
							para cobrir os custos do mês
						</p>
					)}
				</div>
			</div>
		</div>
	);
}

export function PontoEquilibrioDetailContent({
	faltam,
	coberto,
	despesasTotal = 0,
	receitasConfirmadas = 0,
}: PontoEquilibrioWidgetProps) {
	const saldo = receitasConfirmadas - despesasTotal;

	return (
		<div className="space-y-4">
			<div className="grid gap-3 sm:grid-cols-2">
				<div className="rounded-lg border p-4">
					<div className="text-sm font-medium text-muted-foreground">
						Receitas confirmadas
					</div>
					<div className="text-xl font-bold text-emerald-600">
						{formatCurrency(receitasConfirmadas)}
					</div>
				</div>
				<div className="rounded-lg border p-4">
					<div className="text-sm font-medium text-muted-foreground">
						Total de despesas
					</div>
					<div className="text-xl font-bold text-destructive">
						{formatCurrency(despesasTotal)}
					</div>
				</div>
			</div>
			<div className="rounded-lg border p-4">
				<div className="text-sm font-medium text-muted-foreground">Saldo</div>
				<div
					className={`text-xl font-bold ${
						saldo >= 0 ? "text-emerald-600" : "text-destructive"
					}`}
				>
					{formatCurrency(saldo)}
				</div>
			</div>
			{!coberto && (
				<p className="text-sm text-muted-foreground">
					Faltam <strong>{formatCurrency(faltam)}</strong> para cobrir os custos do
					mês.
				</p>
			)}
		</div>
	);
}
