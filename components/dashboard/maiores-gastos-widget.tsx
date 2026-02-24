"use client";

import { useMemo } from "react";
import { Pie, PieChart, Tooltip } from "recharts";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";

type MaioresGastosItem = {
	code: string;
	name: string;
	total: number;
};

type MaioresGastosWidgetProps = {
	items: MaioresGastosItem[];
};

const formatCurrency = (v: number) =>
	new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
		minimumFractionDigits: 0,
		maximumFractionDigits: 0,
	}).format(v);

const CHART_COLORS = [
	"var(--chart-1)",
	"var(--chart-2)",
	"var(--chart-3)",
	"var(--chart-4)",
	"var(--chart-5)",
];

export function MaioresGastosWidget({ items }: MaioresGastosWidgetProps) {
	const total = items.reduce((s, i) => s + i.total, 0);

	const chartConfig: ChartConfig = useMemo(() => {
		const config: ChartConfig = {};
		items.forEach((item, i) => {
			config[item.code] = {
				label: `${item.code} - ${item.name}`,
				color: CHART_COLORS[i % CHART_COLORS.length],
			};
		});
		return config;
	}, [items]);

	const pieData = useMemo(
		() =>
			items.map((item, i) => ({
				...item,
				fill: CHART_COLORS[i % CHART_COLORS.length],
				percentage: total > 0 ? (item.total / total) * 100 : 0,
			})),
		[items, total],
	);

	if (items.length === 0) {
		return (
			<p className="text-sm text-muted-foreground py-4 text-center">
				Nenhuma despesa no mês
			</p>
		);
	}

	return (
		<div className="flex gap-3">
			<ChartContainer config={chartConfig} className="h-[120px] w-[120px] shrink-0">
				<PieChart>
					<Pie
						data={pieData}
						cx="50%"
						cy="50%"
						innerRadius={32}
						outerRadius={50}
						paddingAngle={2}
						dataKey="total"
						nameKey="name"
						label={({ percentage }) => (percentage > 8 ? `${percentage.toFixed(0)}%` : "")}
					/>
					<Tooltip
						content={({ active, payload }) => {
							if (active && payload?.[0]) {
								const d = payload[0].payload;
								return (
									<div className="rounded-lg border bg-background p-2 text-xs shadow-sm max-w-[200px]">
										<div className="font-medium truncate">
											{d.code} — {d.name}
										</div>
										<div className="text-muted-foreground">
											{formatCurrency(d.total)} ({d.percentage?.toFixed(1)}%)
										</div>
									</div>
								);
							}
							return null;
						}}
					/>
				</PieChart>
			</ChartContainer>
			<ul className="flex-1 space-y-2 min-w-0">
				{items.map((item, i) => (
					<li key={`${item.code}-${i}`} className="flex justify-between text-sm">
						<span className="truncate flex-1 min-w-0">
							{item.code} — {item.name}
						</span>
						<span className="font-medium shrink-0 ml-2">
							{formatCurrency(item.total)}
						</span>
					</li>
				))}
			</ul>
		</div>
	);
}

export function MaioresGastosDetailContent({ items }: MaioresGastosWidgetProps) {
	const total = items.reduce((s, i) => s + i.total, 0);

	if (items.length === 0) {
		return (
			<p className="text-sm text-muted-foreground py-4 text-center">
				Nenhuma despesa no mês
			</p>
		);
	}

	return (
		<div className="space-y-4">
			<ul className="space-y-3">
				{items.map((item, i) => {
					const pct = total > 0 ? (item.total / total) * 100 : 0;
					return (
						<li
							key={`${item.code}-${i}`}
							className="flex justify-between items-center rounded-lg border p-3"
						>
							<span className="font-medium truncate flex-1">
								{item.code} — {item.name}
							</span>
							<div className="text-right shrink-0 ml-2">
								<span className="font-semibold">{formatCurrency(item.total)}</span>
								<span className="text-muted-foreground text-sm ml-2">
									({pct.toFixed(1)}%)
								</span>
							</div>
						</li>
					);
				})}
			</ul>
			<div className="rounded-lg border p-3 font-semibold flex justify-between">
				<span>Total</span>
				<span>{formatCurrency(total)}</span>
			</div>
		</div>
	);
}
