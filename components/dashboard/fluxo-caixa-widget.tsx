"use client";

import { RiArrowDownLine, RiArrowUpLine } from "@remixicon/react";
import { useMemo } from "react";
import { Pie, PieChart, Tooltip } from "recharts";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";

type FluxoDia = {
	date: string;
	inflows: number;
	outflows: number;
};

type FluxoCaixaWidgetProps = {
	dias: FluxoDia[];
};

const formatShortDate = (d: string) => {
	const [, m, day] = d.split("-");
	const months = [
		"Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
		"Jul", "Ago", "Set", "Out", "Nov", "Dez",
	];
	return `${Number(day)} ${months[Number(m ?? 1) - 1]}`;
};

const formatCurrency = (v: number) =>
	new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
		minimumFractionDigits: 0,
		maximumFractionDigits: 0,
	}).format(v);

const PIE_COLORS = { entradas: "#22c55e", saidas: "#ef4444" };

export function FluxoCaixaWidget({ dias }: FluxoCaixaWidgetProps) {
	const totalInflows = dias.reduce((s, d) => s + d.inflows, 0);
	const totalOutflows = dias.reduce((s, d) => s + d.outflows, 0);

	const chartConfig: ChartConfig = useMemo(
		() => ({
			entradas: { label: "Entradas", color: PIE_COLORS.entradas },
			saidas: { label: "Saídas", color: PIE_COLORS.saidas },
		}),
		[],
	);

	const pieData = useMemo(() => {
		const total = totalInflows + totalOutflows;
		if (total === 0) return [];
		return [
			{
				name: "Entradas",
				value: totalInflows,
				fill: PIE_COLORS.entradas,
			},
			{
				name: "Saídas",
				value: totalOutflows,
				fill: PIE_COLORS.saidas,
			},
		];
	}, [totalInflows, totalOutflows]);

	const maxVal = Math.max(...dias.flatMap((d) => [d.inflows, d.outflows]), 1);
	const hasData = pieData.some((d) => d.value > 0);

	return (
		<div className="space-y-3">
			<div className="flex items-center gap-3">
				{hasData && (
					<ChartContainer config={chartConfig} className="h-[90px] w-[90px] shrink-0">
						<PieChart>
							<Pie
								data={pieData}
								cx="50%"
								cy="50%"
								innerRadius={24}
								outerRadius={38}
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
				<div className="flex-1 min-w-0">
					<div className="flex gap-1 justify-between text-[10px] text-muted-foreground">
						{dias.map((d) => (
							<div
								key={d.date}
								className="flex flex-col items-center flex-1 min-w-0"
							>
								<span className="truncate w-full text-center">
									{formatShortDate(d.date)}
								</span>
								<div className="flex gap-0.5 mt-1 items-end justify-center h-12">
									{d.inflows > 0 && (
										<div
											className="w-2 bg-green-500 rounded-t min-h-[4px]"
											style={{
												height: `${Math.max(4, (d.inflows / maxVal) * 40)}px`,
											}}
											title={`Entradas: R$ ${d.inflows.toFixed(2)}`}
										/>
									)}
									{d.outflows > 0 && (
										<div
											className="w-2 bg-red-500/80 rounded-t min-h-[4px]"
											style={{
												height: `${Math.max(4, (d.outflows / maxVal) * 40)}px`,
											}}
											title={`Saídas: R$ ${d.outflows.toFixed(2)}`}
										/>
									)}
								</div>
							</div>
						))}
					</div>
				</div>
			</div>
			<div className="flex gap-3 text-xs text-muted-foreground justify-center pt-1">
				<span className="flex items-center gap-1">
					<RiArrowUpLine className="text-green-500 size-3" /> Entradas
				</span>
				<span className="flex items-center gap-1">
					<RiArrowDownLine className="text-red-500 size-3" /> Saídas
				</span>
			</div>
		</div>
	);
}

export function FluxoCaixaDetailContent({ dias }: FluxoCaixaWidgetProps) {
	const formatDate = (d: string) => {
		const date = new Date(d + "T12:00:00");
		return date.toLocaleDateString("pt-BR", {
			weekday: "short",
			day: "2-digit",
			month: "short",
		});
	};

	const totalEntradas = dias.reduce((s, d) => s + d.inflows, 0);
	const totalSaidas = dias.reduce((s, d) => s + d.outflows, 0);

	return (
		<div className="space-y-4">
			<div className="overflow-x-auto">
				<table className="w-full text-sm">
					<thead>
						<tr className="border-b">
							<th className="text-left py-2">Data</th>
							<th className="text-right py-2">Entradas</th>
							<th className="text-right py-2">Saídas</th>
							<th className="text-right py-2">Saldo do dia</th>
						</tr>
					</thead>
					<tbody>
						{dias.map((d) => {
							const saldo = d.inflows - d.outflows;
							return (
								<tr key={d.date} className="border-b">
									<td className="py-2">{formatDate(d.date)}</td>
									<td className="text-right tabular-nums text-emerald-600">
										{formatCurrency(d.inflows)}
									</td>
									<td className="text-right tabular-nums text-destructive">
										{formatCurrency(d.outflows)}
									</td>
									<td
										className={`text-right tabular-nums font-medium ${
											saldo >= 0 ? "text-emerald-600" : "text-destructive"
										}`}
									>
										{formatCurrency(saldo)}
									</td>
								</tr>
							);
						})}
					</tbody>
					<tfoot>
						<tr className="font-semibold">
							<td className="py-2">Total</td>
							<td className="text-right tabular-nums text-emerald-600">
								{formatCurrency(totalEntradas)}
							</td>
							<td className="text-right tabular-nums text-destructive">
								{formatCurrency(totalSaidas)}
							</td>
							<td
								className={`text-right tabular-nums ${
									totalEntradas - totalSaidas >= 0
										? "text-emerald-600"
										: "text-destructive"
								}`}
							>
								{formatCurrency(totalEntradas - totalSaidas)}
							</td>
						</tr>
					</tfoot>
				</table>
			</div>
		</div>
	);
}
