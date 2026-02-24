"use client";

import { RiFileChartLine } from "@remixicon/react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { DreLineItem, DreMonthlyData } from "@/lib/relatorios/dre";
import { formatCurrency } from "@/lib/relatorios/utils";
import MonthNavigation from "@/components/month-picker/month-navigation";
import { DreLancamentosDrawer } from "./dre-lancamentos-drawer";

interface DreReportPageProps {
	data: DreMonthlyData;
	period: string;
	/** Quando false, exibe empty state solicitando configurar empresa/plano de contas */
	hasCompany: boolean;
}

function formatPercent(value: number): string {
	return `${value >= 0 ? "" : "-"}${Math.abs(value).toFixed(1).replace(".", ",")}%`;
}

function DreLine({
	item,
	depth,
	onViewLancamentos,
}: {
	item: DreLineItem;
	depth: number;
	onViewLancamentos: (code: string, title: string) => void;
}) {
	const paddingLeft = depth * 24;
	const isReceita = item.type === 1;
	const isNegative = item.value < 0;
	const valueClass =
		isReceita && !item.isReducerAccount
			? "text-emerald-600 dark:text-emerald-500"
			: isNegative
				? "text-destructive"
				: "text-foreground";

	return (
		<>
			<TableRow>
				<TableCell
					className="font-medium"
					style={{ paddingLeft: paddingLeft + 16 }}
				>
					<div className="flex items-center gap-2">
						<span>
							{item.code} {item.name}
						</span>
							{item.hasLancamentos && item.chartOfAccountId && (
								<Button
									variant="ghost"
									size="sm"
									className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
									onClick={() =>
										onViewLancamentos(
											item.code,
											`${item.code} ${item.name}`.trim() || item.name,
										)
									}
								>
									[▼ ver]
								</Button>
							)}
					</div>
				</TableCell>
				<TableCell className={`text-right tabular-nums ${valueClass}`}>
					{formatCurrency(item.value)}
				</TableCell>
				<TableCell className="text-right tabular-nums text-muted-foreground">
					{formatPercent(item.percentOfRevenue)}
				</TableCell>
			</TableRow>
			{item.children?.map((child) => (
				<DreLine
					key={child.code}
					item={child}
					depth={depth + 1}
					onViewLancamentos={onViewLancamentos}
				/>
			))}
		</>
	);
}

export function DreReportPage({
	data,
	period,
	hasCompany,
}: DreReportPageProps) {
	const [drawerState, setDrawerState] = useState<{
		open: boolean;
		codePrefix: string;
		title: string;
	} | null>(null);

	const onViewLancamentos = useCallback((codePrefix: string, title: string) => {
		setDrawerState({ open: true, codePrefix, title });
	}, []);

	const receitaTotal = data.receitaTotal;

	// Parse period (YYYY-MM) for display
	const [yearStr, monthStr] = period.split("-");
	const year = parseInt(yearStr ?? "", 10);
	const monthIndex = parseInt(monthStr ?? "1", 10) - 1;
	const monthNames = [
		"Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
		"Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
	];
	const monthLabel = monthNames[monthIndex] ?? "";
	const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

	return (
		<div className="flex flex-col gap-6">
			<MonthNavigation />
			{!hasCompany ? (
				<Card>
					<CardContent className="flex min-h-[300px] items-center justify-center py-12">
						<EmptyState
							media={<RiFileChartLine className="size-12 text-muted-foreground" />}
							title="DRE requer empresa com plano de contas"
							description="O relatório DRE é baseado no plano de contas da empresa. Configure uma empresa e o plano de contas para visualizar o DRE mensal."
							action={
								<Button asChild variant="outline">
									<Link href="/plano-contas">Ir para Plano de Contas</Link>
								</Button>
							}
						/>
					</CardContent>
				</Card>
			) : (
				<Card>
					<CardContent className="p-6">
						<div className="mb-6 space-y-1">
							<h2 className="text-lg font-semibold">
								DRE — {monthLabel}/{year}
							</h2>
							<p className="text-sm text-muted-foreground">
								Período: 01/{String(monthIndex + 1).padStart(2, "0")}/{year} a{" "}
								{String(daysInMonth).padStart(2, "0")}/{String(monthIndex + 1).padStart(2, "0")}/{year}
							</p>
							<p className="text-sm font-medium">
								Receita Total: {formatCurrency(receitaTotal)}
							</p>
						</div>
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Descrição</TableHead>
									<TableHead className="text-right w-32">Valor</TableHead>
									<TableHead className="text-right w-24">% Receita</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								<TableRow className="bg-muted/50">
									<TableCell colSpan={3} className="font-semibold">
										{data.receitas.title}
									</TableCell>
								</TableRow>
								{data.receitas.lines.map((item) => (
									<DreLine
										key={item.chartOfAccountId ?? item.name}
										item={item}
										depth={0}
										onViewLancamentos={onViewLancamentos}
									/>
								))}
								{data.deducoesReceita.lines.length > 0 && (
									<>
										<TableRow>
											<TableCell
												colSpan={3}
												className="font-medium text-muted-foreground"
											>
												{data.deducoesReceita.title}
											</TableCell>
										</TableRow>
										{data.deducoesReceita.lines.map((item) => (
											<DreLine
												key={item.code}
												item={item}
												depth={0}
												onViewLancamentos={onViewLancamentos}
											/>
										))}
									</>
								)}
								<TableRow className="bg-muted/50 font-semibold">
									<TableCell>(=) RECEITA LÍQUIDA</TableCell>
									<TableCell className="text-right">
										{formatCurrency(data.receitaLiquida)}
									</TableCell>
									<TableCell className="text-right">
										{formatPercent(data.receitaLiquidaPercent)}
									</TableCell>
								</TableRow>
								<TableRow className="bg-muted/50">
									<TableCell colSpan={3} className="font-semibold">
										{data.despesas.title}
									</TableCell>
								</TableRow>
								{data.despesas.lines.map((item) => (
									<DreLine
										key={item.code}
										item={item}
										depth={0}
										onViewLancamentos={onViewLancamentos}
									/>
								))}
								{data.deducoesDespesa.lines.length > 0 && (
									<>
										<TableRow>
											<TableCell
												colSpan={3}
												className="font-medium text-muted-foreground"
											>
												{data.deducoesDespesa.title}
											</TableCell>
										</TableRow>
										{data.deducoesDespesa.lines.map((item) => (
											<DreLine
												key={item.code}
												item={item}
												depth={0}
												onViewLancamentos={onViewLancamentos}
											/>
										))}
									</>
								)}
								<TableRow className="bg-muted/50 font-semibold">
									<TableCell>(=) TOTAL DESPESAS</TableCell>
									<TableCell className="text-right text-destructive">
										{formatCurrency(data.totalDespesas)}
									</TableCell>
									<TableCell className="text-right">
										{formatPercent(data.totalDespesasPercent)}
									</TableCell>
								</TableRow>
								<TableRow className="bg-primary/10 font-bold">
									<TableCell>(=) RESULTADO DO PERÍODO</TableCell>
									<TableCell
										className={`text-right ${
											data.resultado >= 0
												? "text-emerald-600 dark:text-emerald-500"
												: "text-destructive"
										}`}
									>
										{formatCurrency(data.resultado)}
									</TableCell>
									<TableCell className="text-right">
										{formatPercent(data.resultadoPercent)}
									</TableCell>
								</TableRow>
							</TableBody>
						</Table>
					</CardContent>
				</Card>
			)}
			{drawerState && (
				<DreLancamentosDrawer
					open={drawerState.open}
					onOpenChange={(open) => {
						if (!open) setDrawerState(null);
					}}
					period={period}
					codePrefix={drawerState.codePrefix}
					title={drawerState.title}
				/>
			)}
		</div>
	);
}
