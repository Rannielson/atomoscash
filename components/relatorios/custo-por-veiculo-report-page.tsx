"use client";

import {
	RiFilePdfLine,
	RiLoader4Line,
	RiSearchLine,
} from "@remixicon/react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { searchCustoPorVeiculoAction } from "@/app/(dashboard)/relatorios/custo-por-veiculo/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { LancamentoDetailsDialog } from "@/components/lancamentos/dialogs/lancamento-details-dialog";
import { formatCurrency } from "@/lib/lancamentos/formatting-helpers";
import type { LancamentoItem } from "@/components/lancamentos/types";
import { formatDate } from "@/lib/utils/date";

type CustoPorVeiculoReportPageProps = {
	companyId: string | null;
};

const formatDateForExport = (dateString: string) => {
	const date = new Date(dateString);
	return date.toLocaleDateString("pt-BR", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	});
};

const getContaCartaoName = (l: LancamentoItem) =>
	l.contaName ?? l.cartaoName ?? "—";

export function CustoPorVeiculoReportPage({
	companyId,
}: CustoPorVeiculoReportPageProps) {
	const [search, setSearch] = useState("");
	const [lancamentos, setLancamentos] = useState<LancamentoItem[]>([]);
	const [loading, setLoading] = useState(false);
	const [veiculoCount, setVeiculoCount] = useState(0);
	const [selectedLancamento, setSelectedLancamento] =
		useState<LancamentoItem | null>(null);
	const [detailsOpen, setDetailsOpen] = useState(false);
	const [isExporting, setIsExporting] = useState(false);

	const handleSearch = useCallback(async () => {
		if (!companyId) return;
		setLoading(true);
		try {
			const r = await searchCustoPorVeiculoAction(search.trim(), companyId);
			if (r.success) {
				setLancamentos(r.data);
				setVeiculoCount(r.veiculoCount);
				if (r.veiculoCount === 0 && search.trim()) {
					toast.info("Nenhum veículo encontrado para a busca.");
				}
			} else {
				toast.error(r.error);
			}
		} finally {
			setLoading(false);
		}
	}, [search, companyId]);

	const total = lancamentos.reduce((s, l) => s + Number(l.amount), 0);

	// Carregar todos os custos por veículo ao montar a tela
	useEffect(() => {
		if (companyId) {
			searchCustoPorVeiculoAction("", companyId).then((r) => {
				if (r.success) {
					setLancamentos(r.data);
					setVeiculoCount(r.veiculoCount);
				}
			});
		}
	}, [companyId]);

	const exportToPDF = useCallback(() => {
		if (lancamentos.length === 0) {
			toast.error("Nenhum lançamento para exportar");
			return;
		}
		try {
			setIsExporting(true);
			const doc = new jsPDF({ orientation: "landscape" });

			doc.setFontSize(16);
			doc.text("Custo por Veículo - Extrato de Lançamentos", 14, 15);
			doc.setFontSize(10);
			doc.text(`Busca: ${search || "(todos)"}`, 14, 22);
			doc.text(
				`${lancamentos.length} lançamento(s) • ${veiculoCount} veículo(s)`,
				14,
				27,
			);
			doc.text(`Gerado em: ${new Date().toLocaleDateString("pt-BR")}`, 14, 32);

			const headers = [
				[
					"Data",
					"Descrição",
					"Placa",
					"Associado",
					"Tipo",
					"Condição",
					"Pagamento",
					"Valor",
					"Categoria",
					"Centro de Custo",
					"Conta/Cartão",
				],
			];

			const body = lancamentos.map((l) => [
				formatDateForExport(l.purchaseDate),
				l.name,
				l.veiculoPlaca ?? l.placaOuChassi ?? "—",
				l.veiculoNomeAssociado ?? "—",
				l.transactionType,
				l.condition,
				l.paymentMethod,
				formatCurrency(l.amount),
				l.chartOfAccountName ?? "—",
				l.costCenterName ?? "—",
				getContaCartaoName(l),
			]);

			autoTable(doc, {
				head: headers,
				body,
				startY: 38,
				styles: { fontSize: 8, cellPadding: 2 },
				headStyles: {
					fillColor: [59, 130, 246],
					textColor: 255,
					fontStyle: "bold",
				},
				columnStyles: {
					0: { cellWidth: 16 },
					1: { cellWidth: 30 },
					2: { cellWidth: 16 },
					3: { cellWidth: 28 },
					4: { cellWidth: 18 },
					5: { cellWidth: 20 },
					6: { cellWidth: 22 },
					7: { cellWidth: 22 },
					8: { cellWidth: 30 },
					9: { cellWidth: 28 },
					10: { cellWidth: 26 },
				},
				didParseCell: (cellData) => {
					if (cellData.section === "body" && cellData.column.index === 7) {
						const l = lancamentos[cellData.row.index];
						if (l?.transactionType === "Despesa") {
							cellData.cell.styles.textColor = [220, 38, 38];
						} else if (l?.transactionType === "Receita") {
							cellData.cell.styles.textColor = [22, 163, 74];
						}
					}
				},
				margin: { top: 38 },
			});

			// Total no final do PDF
			const finalY = (doc as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 38;
			doc.setFont("helvetica", "bold");
			doc.setFontSize(10);
			doc.text(
				`Total: ${formatCurrency(total)}`,
				14,
				finalY + 12,
			);

			const fileName = `custo-por-veiculo-${search || "extrato"}-${new Date().toISOString().slice(0, 10)}.pdf`;
			doc.save(fileName);
			toast.success("Relatório exportado em PDF com sucesso!");
		} catch (error) {
			console.error("Erro ao exportar PDF:", error);
			toast.error("Erro ao exportar relatório em PDF");
		} finally {
			setIsExporting(false);
		}
	}, [lancamentos, search, veiculoCount, total]);

	if (!companyId) {
		return (
			<Card>
				<CardContent className="py-12 text-center text-muted-foreground">
					O relatório de custo por veículo requer uma empresa selecionada.
				</CardContent>
			</Card>
		);
	}

	return (
		<>
			<div className="flex flex-col gap-6">
				<div className="flex flex-wrap items-center gap-3">
					<div className="relative flex-1 min-w-[200px] max-w-md">
						<RiSearchLine className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
						<Input
							placeholder="Buscar por placa, chassi ou nome do associado"
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							onKeyDown={(e) => e.key === "Enter" && handleSearch()}
							className="pl-9"
						/>
					</div>
					<Button onClick={handleSearch} disabled={loading}>
						{loading ? (
							<RiLoader4Line className="size-4 animate-spin" />
						) : (
							"Buscar"
						)}
					</Button>
					<Button
						variant="outline"
						onClick={exportToPDF}
						disabled={isExporting || lancamentos.length === 0}
					>
						<RiFilePdfLine className="size-4 mr-2" />
						Exportar PDF
					</Button>
				</div>

				{veiculoCount > 0 && (
					<p className="text-sm text-muted-foreground">
						{veiculoCount} veículo(s) encontrado(s) • {lancamentos.length}{" "}
						lançamento(s)
					</p>
				)}

				<Card>
					<CardContent className="p-0">
						{loading ? (
							<div className="flex items-center justify-center py-16">
								<RiLoader4Line className="size-8 animate-spin text-muted-foreground" />
							</div>
						) : lancamentos.length === 0 ? (
							<div className="py-16 text-center text-muted-foreground">
								{search.trim()
									? "Nenhum lançamento encontrado. Tente outra busca."
									: "Nenhum lançamento com veículo vinculado encontrado."}
							</div>
						) : (
							<div className="overflow-x-auto">
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Data</TableHead>
											<TableHead>Descrição</TableHead>
											<TableHead>Placa</TableHead>
											<TableHead>Associado</TableHead>
											<TableHead>Tipo</TableHead>
											<TableHead>Condição</TableHead>
											<TableHead>Pagamento</TableHead>
											<TableHead className="text-right">Valor</TableHead>
											<TableHead>Categoria</TableHead>
											<TableHead>Centro de Custo</TableHead>
											<TableHead>Conta/Cartão</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{lancamentos.map((l) => (
											<TableRow
												key={l.id}
												className="cursor-pointer hover:bg-muted/50"
												onClick={() => {
													setSelectedLancamento(l);
													setDetailsOpen(true);
												}}
											>
												<TableCell>{formatDate(l.purchaseDate)}</TableCell>
												<TableCell className="max-w-[180px] truncate">
													{l.name}
												</TableCell>
												<TableCell>
													{l.veiculoPlaca ?? l.placaOuChassi ?? "—"}
												</TableCell>
												<TableCell>
													{l.veiculoNomeAssociado ?? "—"}
												</TableCell>
												<TableCell>{l.transactionType}</TableCell>
												<TableCell>{l.condition}</TableCell>
												<TableCell>{l.paymentMethod}</TableCell>
												<TableCell
													className={`text-right tabular-nums ${
														l.transactionType === "Despesa"
															? "text-destructive"
															: "text-emerald-600"
													}`}
												>
													{formatCurrency(l.amount)}
												</TableCell>
												<TableCell>
													{l.chartOfAccountName ?? "—"}
												</TableCell>
												<TableCell>
													{l.costCenterName ?? "—"}
												</TableCell>
												<TableCell>
													{getContaCartaoName(l)}
												</TableCell>
											</TableRow>
										))}
										<TableRow className="bg-muted/50 font-semibold">
											<TableCell colSpan={7}>Total</TableCell>
											<TableCell
												className={`text-right tabular-nums ${
													total < 0 ? "text-destructive" : "text-emerald-600"
												}`}
											>
												{formatCurrency(total)}
											</TableCell>
											<TableCell colSpan={3} />
										</TableRow>
									</TableBody>
								</Table>
							</div>
						)}
					</CardContent>
				</Card>
			</div>

			<LancamentoDetailsDialog
				open={detailsOpen}
				onOpenChange={setDetailsOpen}
				lancamento={selectedLancamento}
			/>
		</>
	);
}
