"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
	RiAddCircleLine,
	RiLoader4Line,
	RiBankLine,
	RiPencilLine,
	RiDeleteBin5Line,
} from "@remixicon/react";
import { toast } from "sonner";
import { deleteCostCenterAction } from "./actions";
import { CostCenterDialog, type CostCenterItem } from "@/components/centro-custo/cost-center-dialog";
import { ConfirmActionDialog } from "@/components/confirm-action-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import MoneyValues from "@/components/money-values";

type CostCenterRow = {
	id: string;
	name: string;
	alertThreshold: string | null;
	companyId: string;
};

interface CentroCustoPageProps {
	companyId: string | null;
	initialItems: CostCenterRow[];
}

export function CentroCustoPage({ companyId, initialItems }: CentroCustoPageProps) {
	const [items, setItems] = useState<CostCenterItem[]>(() =>
		initialItems.map((r) => ({
			id: r.id,
			name: r.name,
			alertThreshold: r.alertThreshold,
			companyId: r.companyId,
		})),
	);
	const [loading, setLoading] = useState(false);
	const router = useRouter();
	const [dialogOpen, setDialogOpen] = useState(false);
	const [editItem, setEditItem] = useState<CostCenterItem | null>(null);
	const [deleteOpen, setDeleteOpen] = useState(false);
	const [itemToDelete, setItemToDelete] = useState<CostCenterItem | null>(null);

	const loadItems = useCallback(() => {
		router.refresh();
	}, [router]);

	useEffect(() => {
		setItems(
			initialItems.map((r) => ({
				id: r.id,
				name: r.name,
				alertThreshold: r.alertThreshold,
				companyId: r.companyId,
			})),
		);
	}, [initialItems]);

	const handleAdd = useCallback(() => {
		setEditItem(null);
		setDialogOpen(true);
	}, []);

	const handleEdit = useCallback((item: CostCenterItem) => {
		setEditItem(item);
		setDialogOpen(true);
	}, []);

	const handleEditClose = useCallback(() => {
		setDialogOpen(false);
		setEditItem(null);
	}, []);

	const handleDeleteRequest = useCallback((item: CostCenterItem) => {
		setItemToDelete(item);
		setDeleteOpen(true);
	}, []);

	const handleDeleteConfirm = useCallback(async () => {
		if (!itemToDelete || !companyId) return;
		const result = await deleteCostCenterAction({
			id: itemToDelete.id,
			companyId,
		});
		if (result.success) {
			toast.success(result.message);
			setDeleteOpen(false);
			setItemToDelete(null);
			loadItems();
		} else {
			toast.error(result.error);
		}
	}, [itemToDelete, companyId, loadItems]);

	if (!companyId) {
		return (
			<Card>
				<CardContent className="pt-6">
					<p className="text-sm text-muted-foreground">
						Vincule-se a uma empresa para gerenciar centros de custo.
					</p>
				</CardContent>
			</Card>
		);
	}

	return (
		<div className="w-full max-w-4xl">
			<Card>
				<CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
					<div className="flex items-center gap-2">
						<RiBankLine className="size-6 text-primary" />
						<div>
							<CardTitle>Centros de custo</CardTitle>
							<CardDescription>
								Lista de centros de custo cadastrados e seus limites de alerta.
							</CardDescription>
						</div>
					</div>
					<Button type="button" onClick={handleAdd}>
						<RiAddCircleLine className="size-4" />
						Novo centro de custo
					</Button>
				</CardHeader>
				<CardContent>
					{loading ? (
						<div className="flex justify-center py-12">
							<RiLoader4Line className="size-8 animate-spin text-muted-foreground" />
						</div>
					) : items.length === 0 ? (
						<div className="flex min-h-[200px] flex-col items-center justify-center gap-4 rounded-lg border border-dashed bg-muted/10 p-10 text-center">
							<p className="text-sm text-muted-foreground">
								Nenhum centro de custo cadastrado. Clique em &quot;Novo centro de
								custo&quot; para começar.
							</p>
							<Button onClick={handleAdd}>
								<RiAddCircleLine className="size-4" />
								Novo centro de custo
							</Button>
						</div>
					) : (
						<div className="rounded-lg border">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Nome</TableHead>
										<TableHead>Limite de alerta</TableHead>
										<TableHead className="w-[100px]">Ações</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{items.map((item) => (
										<TableRow key={item.id}>
											<TableCell className="font-medium">{item.name}</TableCell>
											<TableCell>
												{item.alertThreshold ? (
													<MoneyValues
														amount={Number(item.alertThreshold)}
														className="text-muted-foreground"
													/>
												) : (
													<span className="text-muted-foreground">—</span>
												)}
											</TableCell>
											<TableCell>
												<div className="flex items-center gap-2">
													<Button
														variant="ghost"
														size="icon-sm"
														onClick={() => handleEdit(item)}
														title="Editar"
													>
														<RiPencilLine className="size-4" />
													</Button>
													<Button
														variant="ghost"
														size="icon-sm"
														onClick={() => handleDeleteRequest(item)}
														title="Remover"
														className="text-destructive hover:text-destructive"
													>
														<RiDeleteBin5Line className="size-4" />
													</Button>
												</div>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</CardContent>
			</Card>

			<CostCenterDialog
				mode={editItem ? "update" : "create"}
				companyId={companyId}
				open={dialogOpen}
				onOpenChange={(open) => {
					setDialogOpen(open);
					if (!open) handleEditClose();
				}}
				costCenter={editItem}
				onSuccess={loadItems}
			/>

			<ConfirmActionDialog
				open={deleteOpen && !!itemToDelete}
				onOpenChange={(open) => {
					if (!open) {
						setDeleteOpen(false);
						setItemToDelete(null);
					}
				}}
				title={
					itemToDelete
						? `Remover centro de custo "${itemToDelete.name}"?`
						: "Remover centro de custo?"
				}
				description="Essa ação é irreversível. Os lançamentos vinculados continuarão sem centro de custo."
				confirmLabel="Remover"
				pendingLabel="Removendo..."
				confirmVariant="destructive"
				onConfirm={handleDeleteConfirm}
				disabled={!itemToDelete}
			/>
		</div>
	);
}
