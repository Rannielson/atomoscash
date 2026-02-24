"use client";

import { useCallback, useEffect, useState } from "react";
import {
	RiAddCircleLine,
	RiLoader4Line,
	RiStackLine,
	RiRefreshLine,
} from "@remixicon/react";
import { toast } from "sonner";
import {
	getChartOfAccountsTree,
	seedChartOfAccounts,
	inactivateChartOfAccount,
	type ChartOfAccountTreeItem,
} from "@/lib/api/chart-of-accounts";
import { ChartOfAccountDialog } from "@/components/plano-contas/chart-of-account-dialog";
import { ChartOfAccountTree } from "@/components/plano-contas/chart-of-account-tree";
import { ConfirmActionDialog } from "@/components/confirm-action-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface PlanoContasPageProps {
	companyId: string | null;
}

export function PlanoContasPage({ companyId }: PlanoContasPageProps) {
	const [tree, setTree] = useState<ChartOfAccountTreeItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [seeding, setSeeding] = useState(false);
	const [dialogOpen, setDialogOpen] = useState(false);
	const [editAccount, setEditAccount] = useState<ChartOfAccountTreeItem | null>(
		null,
	);
	const [addParent, setAddParent] = useState<ChartOfAccountTreeItem | null>(
		null,
	);
	const [inactivateOpen, setInactivateOpen] = useState(false);
	const [accountToInactivate, setAccountToInactivate] =
		useState<ChartOfAccountTreeItem | null>(null);

	const loadTree = useCallback(async () => {
		if (!companyId) return;
		setLoading(true);
		try {
			const data = await getChartOfAccountsTree(companyId);
			setTree(data);
		} catch (err) {
			toast.error(
				err instanceof Error ? err.message : "Erro ao carregar plano de contas.",
			);
			setTree([]);
		} finally {
			setLoading(false);
		}
	}, [companyId]);

	useEffect(() => {
		loadTree();
	}, [loadTree]);

	const handleSeed = useCallback(async () => {
		if (!companyId) return;
		setSeeding(true);
		try {
			await seedChartOfAccounts(companyId);
			toast.success("Plano de contas padrão criado.");
			await loadTree();
		} catch (err) {
			toast.error(
				err instanceof Error ? err.message : "Erro ao popular plano de contas.",
			);
		} finally {
			setSeeding(false);
		}
	}, [companyId, loadTree]);

	const handleAddRoot = useCallback(() => {
		setAddParent(null);
		setEditAccount(null);
		setDialogOpen(true);
	}, []);

	const handleAddChild = useCallback((parent: ChartOfAccountTreeItem) => {
		setAddParent(parent);
		setEditAccount(null);
		setDialogOpen(true);
	}, []);

	const handleEdit = useCallback((account: ChartOfAccountTreeItem) => {
		setEditAccount(account);
		setAddParent(null);
		setDialogOpen(true);
	}, []);

	const handleEditClose = useCallback(() => {
		setDialogOpen(false);
		setEditAccount(null);
		setAddParent(null);
	}, []);

	const handleInactivateRequest = useCallback(
		(account: ChartOfAccountTreeItem) => {
			setAccountToInactivate(account);
			setInactivateOpen(true);
		},
		[],
	);

	const handleInactivateConfirm = useCallback(async () => {
		if (!companyId || !accountToInactivate) return;
		try {
			await inactivateChartOfAccount(companyId, accountToInactivate.id);
			toast.success("Conta inativada.");
			setInactivateOpen(false);
			setAccountToInactivate(null);
			await loadTree();
		} catch (err) {
			toast.error(
				err instanceof Error
					? err.message
					: "Erro ao inativar conta.",
			);
			throw err;
		}
	}, [companyId, accountToInactivate, loadTree]);

	if (!companyId) {
		return (
			<Card>
				<CardContent className="pt-6">
					<p className="text-sm text-muted-foreground">
						Vincule-se a uma empresa para configurar o plano de contas.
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
						<RiStackLine className="size-6 text-primary" />
						<div>
							<CardTitle>Plano de Contas</CardTitle>
							<CardDescription>
								Estrutura hierárquica (1, 1.1, 1.1.1) para receitas e
								despesas.
							</CardDescription>
						</div>
					</div>
					<div className="flex items-center gap-2">
						<Button
							variant="outline"
							size="sm"
							onClick={loadTree}
							disabled={loading}
						>
							<RiRefreshLine className="size-4" />
							Atualizar
						</Button>
						{tree.length === 0 && (
							<Button
								onClick={handleSeed}
								disabled={seeding}
							>
								{seeding ? (
									<RiLoader4Line className="size-4 animate-spin" />
								) : null}
								Popular plano padrão
							</Button>
						)}
						<Button type="button" onClick={handleAddRoot}>
							<RiAddCircleLine className="size-4" />
							Nova conta
						</Button>
						<ChartOfAccountDialog
							mode="create"
							tenantId={companyId}
							parentAccount={addParent ?? undefined}
							tree={tree}
							open={dialogOpen && !editAccount}
							onOpenChange={(open) => {
								setDialogOpen(open);
								if (!open) setAddParent(null);
							}}
							onSuccess={loadTree}
						/>
					</div>
				</CardHeader>
				<CardContent>
					{loading ? (
						<div className="flex items-center justify-center py-12">
							<RiLoader4Line className="size-8 animate-spin text-muted-foreground" />
						</div>
					) : tree.length === 0 ? (
						<div className="flex min-h-[280px] flex-col items-center justify-center gap-4 rounded-lg border border-dashed bg-muted/10 p-10 text-center">
							<p className="text-sm text-muted-foreground">
								Nenhuma conta cadastrada. Popule o plano padrão ou
								adicione contas manualmente.
							</p>
							<Button onClick={handleSeed} disabled={seeding}>
								{seeding ? (
									<RiLoader4Line className="size-4 animate-spin" />
								) : null}
								Popular plano padrão
							</Button>
						</div>
					) : (
						<div className="rounded-lg border bg-card p-4">
							<ChartOfAccountTree
								items={tree}
								tenantId={companyId}
								onAddChild={handleAddChild}
								onEdit={handleEdit}
								onInactivate={handleInactivateRequest}
							/>
						</div>
					)}
				</CardContent>
			</Card>

			<ChartOfAccountDialog
				mode="update"
				tenantId={companyId}
				account={editAccount}
				tree={tree}
				open={dialogOpen && !!editAccount}
				onOpenChange={(open) => {
					if (!open) handleEditClose();
				}}
				onSuccess={loadTree}
			/>

			<ConfirmActionDialog
				open={inactivateOpen && !!accountToInactivate}
				onOpenChange={(open) => {
					if (!open) {
						setInactivateOpen(false);
						setAccountToInactivate(null);
					}
				}}
				title={
					accountToInactivate
						? `Inativar conta "${accountToInactivate.name}"?`
						: "Inativar conta?"
				}
				description="A conta será ocultada. Não é possível inativar uma conta que possui subcontas ativas."
				confirmLabel="Inativar"
				pendingLabel="Inativando..."
				confirmVariant="destructive"
				onConfirm={handleInactivateConfirm}
			/>
		</div>
	);
}
