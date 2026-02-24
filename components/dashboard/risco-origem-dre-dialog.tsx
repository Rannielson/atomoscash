"use client";

import { RiLoader4Line } from "@remixicon/react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
	fetchLancamentosPorCategoriaAction,
	fetchRiscoOrigemDREAction,
} from "@/app/(dashboard)/dashboard/actions";
import { LancamentoDetailsDialog } from "@/components/lancamentos/dialogs/lancamento-details-dialog";
import type { LancamentoItem } from "@/components/lancamentos/types";
import type { RiscoOrigemDreItem } from "@/lib/dashboard/risco-origem-dre";
import { cn } from "@/lib/utils/ui";

const formatCurrency = (v: number) =>
	new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
		minimumFractionDigits: 0,
		maximumFractionDigits: 0,
	}).format(v);

type RiscoOrigemDreDialogProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	period: string;
	costCenterId: string;
	origemNome: string;
};

export function RiscoOrigemDreDialog({
	open,
	onOpenChange,
	period,
	costCenterId,
	origemNome,
}: RiscoOrigemDreDialogProps) {
	const [dreData, setDreData] = useState<{
		items: RiscoOrigemDreItem[];
		custoTotal: number;
	} | null>(null);
	const [loading, setLoading] = useState(false);
	const [expandedChartId, setExpandedChartId] = useState<string | null>(null);
	const [lancamentosList, setLancamentosList] = useState<LancamentoItem[]>([]);
	const [loadingLancamentos, setLoadingLancamentos] = useState(false);
	const [selectedLancamento, setSelectedLancamento] =
		useState<LancamentoItem | null>(null);
	const [detailsOpen, setDetailsOpen] = useState(false);

	const loadDre = useCallback(async () => {
		if (!open) return;
		setLoading(true);
		try {
			const r = await fetchRiscoOrigemDREAction(
				period,
				costCenterId,
				origemNome,
			);
			if (r.success) {
				setDreData({ items: r.data.items, custoTotal: r.data.custoTotal });
			}
		} finally {
			setLoading(false);
		}
	}, [open, period, costCenterId, origemNome]);

	useEffect(() => {
		if (!open) {
			setDreData(null);
			setExpandedChartId(null);
			setLancamentosList([]);
			return;
		}
		loadDre();
	}, [open, costCenterId, period, origemNome, loadDre]);

	const handleCategoryClick = async (item: RiscoOrigemDreItem) => {
		if (!item.isFinal) return;
		if (expandedChartId === item.chartOfAccountId) {
			setExpandedChartId(null);
			setLancamentosList([]);
			return;
		}
		setLoadingLancamentos(true);
		setExpandedChartId(item.chartOfAccountId);
		try {
			const r = await fetchLancamentosPorCategoriaAction(
				period,
				costCenterId,
				item.chartOfAccountId,
			);
			if (r.success) setLancamentosList(r.data);
			else setLancamentosList([]);
		} finally {
			setLoadingLancamentos(false);
		}
	};

	const handleLancamentoClick = (l: LancamentoItem) => {
		setSelectedLancamento(l);
		setDetailsOpen(true);
	};

	return (
		<>
			<Dialog open={open} onOpenChange={onOpenChange}>
				<DialogContent className="sm:max-w-lg">
					<DialogHeader>
						<DialogTitle>DRE — {origemNome}</DialogTitle>
					</DialogHeader>
					{loading ? (
						<div className="flex items-center justify-center py-8">
							<RiLoader4Line className="size-8 animate-spin text-muted-foreground" />
						</div>
					) : dreData ? (
						<ScrollArea className="max-h-[60vh]">
							<div className="space-y-1 pr-4">
								{dreData.items.map((item) => (
									<div key={item.chartOfAccountId} className="space-y-0">
										<button
											type="button"
											onClick={() => handleCategoryClick(item)}
											className={cn(
												"flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-sm transition-colors",
												item.isFinal &&
													"hover:bg-muted cursor-pointer",
												!item.isFinal && "cursor-default",
											)}
										>
											<span className="truncate">
												{item.code} — {item.name}
											</span>
											<span className="ml-2 shrink-0">
												{formatCurrency(item.valor)}{" "}
												<span className="text-muted-foreground">
													({item.percentualCusto}%)
												</span>
											</span>
										</button>
										{expandedChartId === item.chartOfAccountId && (
											<div className="ml-4 mt-1 border-l-2 border-muted pl-3">
												{loadingLancamentos ? (
													<p className="py-2 text-sm text-muted-foreground">
														Carregando…
													</p>
												) : lancamentosList.length === 0 ? (
													<p className="py-2 text-sm text-muted-foreground">
														Nenhum lançamento
													</p>
												) : (
													<ul className="space-y-1 py-2">
														{lancamentosList.map((l) => (
															<li key={l.id}>
																<button
																	type="button"
																	onClick={() =>
																		handleLancamentoClick(l)
																	}
																	className="flex w-full items-center justify-between rounded px-2 py-1 text-left text-sm hover:bg-muted"
																>
																	<span className="truncate">
																		{l.displayLabel ?? l.name}
																	</span>
																	<span className="text-muted-foreground">
																		{formatCurrency(
																			Math.abs(l.amount),
																		)}
																	</span>
																</button>
															</li>
														))}
													</ul>
												)}
											</div>
										)}
									</div>
								))}
							</div>
						</ScrollArea>
					) : null}
				</DialogContent>
			</Dialog>

			<LancamentoDetailsDialog
				open={detailsOpen}
				onOpenChange={setDetailsOpen}
				lancamento={selectedLancamento}
			/>
		</>
	);
}
