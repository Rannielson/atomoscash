"use client";

import { useMemo } from "react";
import { Pie, PieChart, Tooltip } from "recharts";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { cn } from "@/lib/utils/ui";

type SinistralidadeWidgetProps = {
	percentual: number;
	totalSinistros: number;
	receitaMensalidades: number;
};

const formatCurrency = (v: number) =>
	new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
		minimumFractionDigits: 0,
		maximumFractionDigits: 0,
	}).format(v);

const PIE_COLORS = { sinistros: "#ef4444", mensalidades: "#22c55e" };

export function SinistralidadeWidget({
	percentual,
	totalSinistros,
	receitaMensalidades,
}: SinistralidadeWidgetProps) {
	const cor =
		percentual <= 34 ? "bg-green-500" : percentual <= 40 ? "bg-amber-500" : "bg-red-500";

	const chartConfig: ChartConfig = useMemo(
		() => ({
			sinistros: { label: "Sinistros", color: PIE_COLORS.sinistros },
			mensalidades: { label: "Mensalidades", color: PIE_COLORS.mensalidades },
		}),
		[],
	);

	const pieData = useMemo(() => {
		const total = totalSinistros + receitaMensalidades;
		if (total === 0) return [];
		return [
			{
				name: "Sinistros",
				value: totalSinistros,
				fill: PIE_COLORS.sinistros,
				percentage: receitaMensalidades > 0 ? percentual : 100,
			},
			{
				name: "Mensalidades",
				value: receitaMensalidades,
				fill: PIE_COLORS.mensalidades,
				percentage: receitaMensalidades > 0 ? 100 - percentual : 0,
			},
		];
	}, [totalSinistros, receitaMensalidades, percentual]);

	const hasData = pieData.length > 0 && pieData.some((d) => d.value > 0);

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
								label={({ name, percentage }) =>
									percentage > 5 ? `${name}: ${percentage.toFixed(0)}%` : ""
								}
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
				<div className="flex-1 min-w-0">
					<div className="text-2xl font-bold">{percentual.toFixed(1)}%</div>
					<div className="h-2 w-full rounded-full bg-muted overflow-hidden mt-1">
						<div
							className={cn("h-full rounded-full transition-all", cor)}
							style={{ width: `${Math.min(100, percentual)}%` }}
						/>
					</div>
					<div className="text-xs text-muted-foreground mt-1">
						Verde ≤ 34% · Amarelo 35–40% · Vermelho &gt; 40%
					</div>
				</div>
			</div>
			<div className="flex gap-4 text-xs">
				<span>Sinistros: {formatCurrency(totalSinistros)}</span>
				<span>Mensalidades: {formatCurrency(receitaMensalidades)}</span>
			</div>
		</div>
	);
}

export function SinistralidadeDetailContent({
	totalSinistros,
	receitaMensalidades,
	percentual,
}: SinistralidadeWidgetProps) {
	return (
		<div className="space-y-4">
			<div className="grid gap-3 sm:grid-cols-2">
				<div className="rounded-lg border p-4">
					<div className="text-sm font-medium text-muted-foreground">
						Sinistros
					</div>
					<div className="text-xl font-bold text-destructive">
						{formatCurrency(totalSinistros)}
					</div>
				</div>
				<div className="rounded-lg border p-4">
					<div className="text-sm font-medium text-muted-foreground">
						Receita de mensalidades
					</div>
					<div className="text-xl font-bold text-emerald-600">
						{formatCurrency(receitaMensalidades)}
					</div>
				</div>
			</div>
			<div className="text-sm text-muted-foreground">
				Índice de sinistralidade: <strong>{percentual.toFixed(1)}%</strong>
			</div>
		</div>
	);
}
