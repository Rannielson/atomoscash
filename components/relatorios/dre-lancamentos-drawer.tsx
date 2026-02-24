"use client";

import * as React from "react";
import { useTransition } from "react";
import type { LancamentoItem } from "@/components/lancamentos/types";
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { formatCurrency } from "@/lib/relatorios/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchDreLancamentosAction } from "@/app/(dashboard)/relatorios/dre/actions";

interface DreLancamentosDrawerProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	period: string;
	codePrefix: string;
	title: string;
}

export function DreLancamentosDrawer({
	open,
	onOpenChange,
	period,
	codePrefix,
	title,
}: DreLancamentosDrawerProps) {
	const [isPending, startTransition] = useTransition();
	const [lancamentos, setLancamentos] = React.useState<LancamentoItem[] | null>(
		null,
	);
	const [error, setError] = React.useState<string | null>(null);

	React.useEffect(() => {
		if (!open || !codePrefix) return;
		setLancamentos(null);
		setError(null);
		startTransition(async () => {
			const result = await fetchDreLancamentosAction(period, codePrefix);
			if (result.success) {
				setLancamentos(result.data);
			} else {
				setError(result.error);
			}
		});
	}, [open, codePrefix, period]);

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto">
				<SheetHeader>
					<SheetTitle>Lançamentos — {title}</SheetTitle>
				</SheetHeader>
				<div className="mt-4">
					{isPending && (
						<div className="space-y-3">
							<Skeleton className="h-10 w-full" />
							<Skeleton className="h-10 w-full" />
							<Skeleton className="h-10 w-full" />
						</div>
					)}
					{!isPending && error && (
						<p className="text-sm text-destructive">{error}</p>
					)}
					{!isPending && lancamentos && lancamentos.length === 0 && (
						<p className="text-sm text-muted-foreground">
							Nenhum lançamento encontrado para este período.
						</p>
					)}
					{!isPending && lancamentos && lancamentos.length > 0 && (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Data</TableHead>
									<TableHead>Descrição</TableHead>
									<TableHead className="text-right">Valor</TableHead>
									<TableHead>Conta</TableHead>
									<TableHead>Pagador</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{lancamentos.map((item) => (
									<TableRow key={item.id}>
										<TableCell className="text-muted-foreground text-sm whitespace-nowrap">
											{format(
												new Date(item.purchaseDate),
												"dd/MM/yyyy",
												{ locale: ptBR },
											)}
										</TableCell>
										<TableCell className="font-medium">
											{item.name}
										</TableCell>
										<TableCell
											className={`text-right tabular-nums ${
												item.transactionType === "Despesa"
													? "text-destructive"
													: "text-emerald-600 dark:text-emerald-500"
											}`}
										>
											{formatCurrency(item.amount)}
										</TableCell>
										<TableCell className="text-muted-foreground text-sm">
											{item.chartOfAccountCode && item.chartOfAccountName
												? `${item.chartOfAccountCode} - ${item.chartOfAccountName}`
												: "-"}
										</TableCell>
										<TableCell className="text-muted-foreground text-sm">
											{item.pagadorName ?? "-"}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</div>
			</SheetContent>
		</Sheet>
	);
}
