"use client";

import { useState, useMemo } from "react";
import { Pie, PieChart, Tooltip } from "recharts";
import type { RiscoOrigemItem } from "@/lib/dashboard/risco-origem";
import { RiscoOrigemDreDialog } from "./risco-origem-dre-dialog";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { cn } from "@/lib/utils/ui";

type RiscoOrigemWidgetProps = {
	items: RiscoOrigemItem[];
	receitaTotal: number;
	period: string;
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

export function RiscoOrigemWidget({
	items,
	receitaTotal,
	period,
}: RiscoOrigemWidgetProps) {
	const [dreOpen, setDreOpen] = useState(false);
	const [selectedItem, setSelectedItem] = useState<RiscoOrigemItem | null>(
		null,
	);

	const handleItemClick = (item: RiscoOrigemItem) => {
		if (!item.costCenterId) return;
		setSelectedItem(item);
		setDreOpen(true);
	};

	const chartConfig: ChartConfig = useMemo(() => {
		const config: ChartConfig = {};
		items.slice(0, 5).forEach((item, i) => {
			const key = `origem_${i}`;
			config[key] = {
				label: item.origem,
				color: CHART_COLORS[i % CHART_COLORS.length],
			};
		});
		return config;
	}, [items]);

	const pieData = useMemo(
		() =>
			items.slice(0, 5).map((item, i) => ({
				name: item.origem,
				value: Math.abs(item.custoLiquido),
				fill: CHART_COLORS[i % CHART_COLORS.length],
				custoLiquido: item.custoLiquido,
				percentualReceita: item.percentualReceita,
			})),
		[items],
	);

	const hasData = pieData.some((d) => d.value > 0);

	if (items.length === 0) {
		return (
			<p className="text-sm text-muted-foreground py-4 text-center">
				Nenhum dado de sinistros por origem (vendedor/regional) ainda.
			</p>
		);
	}

	return (
		<>
			<div className="flex gap-3">
				{hasData && (
					<ChartContainer config={chartConfig} className="h-[100px] w-[100px] shrink-0">
						<PieChart>
							<Pie
								data={pieData}
								cx="50%"
								cy="50%"
								innerRadius={26}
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
											<div className="rounded-lg border bg-background p-2 text-xs shadow-sm max-w-[180px]">
												<div className="font-medium truncate">{d.name}</div>
												<div
													className={
														d.custoLiquido >= 0
															? "text-muted-foreground"
															: "text-destructive"
													}
												>
													{formatCurrency(d.custoLiquido)} ({d.percentualReceita}%)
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
					<div className="mb-2 border-b pb-2 text-xs text-muted-foreground">
						Receita Total: {formatCurrency(receitaTotal)}
					</div>
					<ul className="space-y-2">
						{items.slice(0, 5).map((item, i) => {
							const isClickable = Boolean(item.costCenterId);
							return (
								<li key={i}>
									<button
										type="button"
										onClick={() => handleItemClick(item)}
										disabled={!isClickable}
										className={cn(
											"flex w-full justify-between text-sm text-left rounded px-1 py-0.5 -mx-1 transition-colors",
											isClickable && "hover:bg-muted cursor-pointer",
											!isClickable && "cursor-default",
										)}
									>
										<span className="truncate flex-1">{item.origem}</span>
										<span className="ml-2 shrink-0 flex items-center gap-2">
											<span
												className={
													item.custoLiquido >= 0
														? "text-muted-foreground"
														: "text-destructive font-medium"
												}
											>
												{formatCurrency(item.custoLiquido)}
											</span>
											<span className="text-muted-foreground text-xs">
												({item.percentualReceita}%)
											</span>
										</span>
									</button>
								</li>
							);
						})}
					</ul>
				</div>
			</div>

			{selectedItem?.costCenterId && (
				<RiscoOrigemDreDialog
					open={dreOpen}
					onOpenChange={setDreOpen}
					period={period}
					costCenterId={selectedItem.costCenterId}
					origemNome={selectedItem.origem}
				/>
			)}
		</>
	);
}

export function RiscoOrigemDetailContent({
	items,
	receitaTotal,
	period,
}: RiscoOrigemWidgetProps) {
	const [dreOpen, setDreOpen] = useState(false);
	const [selectedItem, setSelectedItem] = useState<RiscoOrigemItem | null>(
		null,
	);

	const handleItemClick = (item: RiscoOrigemItem) => {
		if (!item.costCenterId) return;
		setSelectedItem(item);
		setDreOpen(true);
	};

	if (items.length === 0) {
		return (
			<p className="text-sm text-muted-foreground py-4 text-center">
				Nenhum dado de sinistros por origem ainda.
			</p>
		);
	}

	return (
		<>
			<div className="space-y-4">
				<div className="rounded-lg border p-3 text-sm text-muted-foreground">
					Receita Total: <strong className="text-foreground">{formatCurrency(receitaTotal)}</strong>
				</div>
				<p className="text-xs text-muted-foreground">
					Clique em uma origem para ver o DRE detalhado.
				</p>
				<ul className="space-y-2">
					{items.map((item, i) => {
						const isClickable = Boolean(item.costCenterId);
						return (
							<li key={i}>
								<button
									type="button"
									onClick={() => handleItemClick(item)}
									disabled={!isClickable}
									className={cn(
										"flex w-full justify-between text-sm text-left rounded-lg border p-3 transition-colors",
										isClickable && "hover:bg-muted cursor-pointer",
										!isClickable && "cursor-default opacity-75",
									)}
								>
									<span className="truncate flex-1 font-medium">{item.origem}</span>
									<span className="ml-2 shrink-0 flex items-center gap-2">
										<span
											className={
												item.custoLiquido >= 0
													? "text-muted-foreground"
													: "text-destructive font-medium"
											}
										>
											{formatCurrency(item.custoLiquido)}
										</span>
										<span className="text-muted-foreground text-xs">
											({item.percentualReceita}%)
										</span>
									</span>
								</button>
							</li>
						);
					})}
				</ul>
			</div>

			{selectedItem?.costCenterId && (
				<RiscoOrigemDreDialog
					open={dreOpen}
					onOpenChange={setDreOpen}
					period={period}
					costCenterId={selectedItem.costCenterId}
					origemNome={selectedItem.origem}
				/>
			)}
		</>
	);
}
