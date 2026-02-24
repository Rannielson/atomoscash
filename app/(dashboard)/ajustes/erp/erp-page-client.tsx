"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { RiAddLine, RiPencilLine, RiDeleteBinLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
	createErpIntegration,
	deleteErpIntegration,
	getErpIntegrations,
	updateErpIntegration,
	type CreateErpIntegrationInput,
	type ErpIntegration,
	parseCooperativaMap,
	stringifyCooperativaMap,
	type CooperativaCostCenterMap,
} from "@/lib/api/erp-integrations";
import { USE_MOCK_DATA } from "@/lib/mock/constants";
import { mockErpIntegrations } from "@/lib/mock/erp-integrations-data";

type CostCenterOption = { value: string; label: string };

type ErpPageClientProps = {
	tenantId: string | null;
	costCenterOptions: CostCenterOption[];
};

export function ErpPageClient({ tenantId, costCenterOptions }: ErpPageClientProps) {
	const [integrations, setIntegrations] = useState<ErpIntegration[]>([]);
	const [loading, setLoading] = useState(true);
	const [dialogOpen, setDialogOpen] = useState(false);
	const [editingIntegration, setEditingIntegration] =
		useState<ErpIntegration | null>(null);
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const [toDelete, setToDelete] = useState<ErpIntegration | null>(null);
	const [form, setForm] = useState<CreateErpIntegrationInput & { settings?: string }>({
		provider: "Hinova",
		baseUrl: "",
		bearerToken: "",
		isActive: true,
	});
	const [cooperativaMap, setCooperativaMap] = useState<CooperativaCostCenterMap>({});
	const [newCooperativaCode, setNewCooperativaCode] = useState("");

	const loadIntegrations = useCallback(async () => {
		setLoading(true);
		try {
			if (USE_MOCK_DATA) {
				setIntegrations(mockErpIntegrations);
			} else if (tenantId) {
				const data = await getErpIntegrations(tenantId);
				setIntegrations(data);
			} else {
				setIntegrations([]);
			}
		} catch (e) {
			toast.error("Erro ao carregar integrações");
		} finally {
			setLoading(false);
		}
	}, [tenantId]);

	useEffect(() => {
		loadIntegrations();
	}, [loadIntegrations]);

	const handleOpenCreate = () => {
		setEditingIntegration(null);
		setForm({
			provider: "Hinova",
			baseUrl: "",
			bearerToken: "",
			isActive: true,
		});
		setCooperativaMap({});
		setDialogOpen(true);
	};

	const handleOpenEdit = (item: ErpIntegration) => {
		setEditingIntegration(item);
		setForm({
			provider: item.provider,
			baseUrl: item.baseUrl,
			bearerToken: "********",
			isActive: item.isActive,
		});
		setCooperativaMap(parseCooperativaMap(item.settings));
		setDialogOpen(true);
	};

	const handleAddCooperativaMapping = () => {
		if (!newCooperativaCode.trim()) return;
		setCooperativaMap((prev) => ({ ...prev, [newCooperativaCode.trim()]: "" }));
		setNewCooperativaCode("");
	};

	const handleRemoveCooperativaMapping = (code: string) => {
		setCooperativaMap((prev) => {
			const next = { ...prev };
			delete next[code];
			return next;
		});
	};

	const handleCooperativaCostCenterChange = (code: string, costCenterId: string) => {
		setCooperativaMap((prev) => ({
			...prev,
			[code]: costCenterId,
		}));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!USE_MOCK_DATA && !tenantId) {
			toast.error("Você precisa estar vinculado a uma empresa para configurar integrações");
			return;
		}
		const settings = Object.keys(cooperativaMap).length > 0
			? stringifyCooperativaMap(
					Object.fromEntries(
						Object.entries(cooperativaMap).filter(([, id]) => Boolean(id)),
					),
				)
			: undefined;

		try {
			if (USE_MOCK_DATA) {
				if (editingIntegration) {
					setIntegrations((prev) =>
						prev.map((i) =>
							i.id === editingIntegration.id
								? { ...i, baseUrl: form.baseUrl, isActive: form.isActive }
								: i,
						),
					);
					toast.success("Integração atualizada (modo demonstração)");
				} else {
					const newItem: ErpIntegration = {
						id: `erp-${Date.now()}`,
						tenantId: "tenant-001",
						provider: "Hinova",
						baseUrl: form.baseUrl,
						isActive: form.isActive ?? true,
						createdAt: new Date().toISOString(),
					};
					setIntegrations((prev) => [...prev, newItem]);
					toast.success("Integração criada (modo demonstração)");
				}
			} else if (tenantId) {
				if (editingIntegration) {
					await updateErpIntegration(
						tenantId,
						editingIntegration.id,
						{
							baseUrl: form.baseUrl,
							bearerToken: form.bearerToken,
							isActive: form.isActive ?? true,
							settings,
						},
					);
					toast.success("Integração atualizada");
				} else {
					await createErpIntegration(tenantId, {
						...form,
						settings,
					} as CreateErpIntegrationInput);
					toast.success("Integração criada");
				}
				loadIntegrations();
			}
			setDialogOpen(false);
		} catch (e) {
			toast.error("Erro ao salvar");
		}
	};

	const handleDelete = async () => {
		if (!toDelete) return;
		if (!USE_MOCK_DATA && !tenantId) return;
		try {
			if (USE_MOCK_DATA) {
				setIntegrations((prev) => prev.filter((i) => i.id !== toDelete.id));
				toast.success("Integração removida (modo demonstração)");
			} else if (tenantId) {
				await deleteErpIntegration(tenantId, toDelete.id);
				toast.success("Integração removida");
				loadIntegrations();
			}
			setDeleteDialogOpen(false);
			setToDelete(null);
		} catch (e) {
			toast.error("Erro ao remover");
		}
	};

	return (
		<div className="w-full max-w-4xl space-y-6">
			<div>
				<h1 className="text-2xl font-bold">Integrações ERP</h1>
				<p className="text-muted-foreground">
					Configure conexões com ERPs de nicho (Hinova, SGA, South)
				</p>
			</div>

			{!USE_MOCK_DATA && !tenantId && (
				<div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
					Para configurar integrações ERP, você precisa estar vinculado a uma empresa.
				</div>
			)}

			<Card>
				<CardHeader className="flex flex-row items-center justify-between">
					<div>
						<CardTitle>Integrações configuradas</CardTitle>
						<CardDescription>
							Gerencie tokens Bearer, URLs base e mapeamento cooperativa →
							centro de custo
						</CardDescription>
					</div>
					<Button
						onClick={handleOpenCreate}
						disabled={!USE_MOCK_DATA && !tenantId}
					>
						<RiAddLine className="size-4 mr-2" />
						Nova integração
					</Button>
				</CardHeader>
				<CardContent>
					{loading ? (
						<div className="py-8 text-center text-muted-foreground">
							Carregando...
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Provedor</TableHead>
									<TableHead>Base URL</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Última sincronia</TableHead>
									<TableHead className="w-[100px]">Ações</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{integrations.map((i) => (
									<TableRow key={i.id}>
										<TableCell className="font-medium">{i.provider}</TableCell>
										<TableCell className="text-muted-foreground text-xs max-w-[200px] truncate">
											{i.baseUrl}
										</TableCell>
										<TableCell>
											<Badge variant={i.isActive ? "default" : "secondary"}>
												{i.isActive ? "Ativo" : "Inativo"}
											</Badge>
										</TableCell>
										<TableCell className="text-muted-foreground text-sm">
											{i.lastSyncAt
												? new Date(i.lastSyncAt).toLocaleString("pt-BR")
												: "—"}
										</TableCell>
										<TableCell>
											<div className="flex gap-1">
												<Button
													variant="ghost"
													size="icon"
													onClick={() => handleOpenEdit(i)}
												>
													<RiPencilLine className="size-4" />
												</Button>
												<Button
													variant="ghost"
													size="icon"
													className="text-destructive"
													onClick={() => {
														setToDelete(i);
														setDeleteDialogOpen(true);
													}}
												>
													<RiDeleteBinLine className="size-4" />
												</Button>
											</div>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
				<DialogContent className="max-h-[90vh] overflow-y-auto">
					<form onSubmit={handleSubmit}>
						<DialogHeader>
							<DialogTitle>
								{editingIntegration ? "Editar integração" : "Nova integração Hinova"}
							</DialogTitle>
						</DialogHeader>
						<div className="grid gap-4 py-4">
							<div className="grid gap-2">
								<Label>Provedor</Label>
								<Input value="Hinova" disabled />
							</div>
							<div className="grid gap-2">
								<Label htmlFor="baseUrl">Base URL</Label>
								<Input
									id="baseUrl"
									value={form.baseUrl}
									onChange={(e) =>
										setForm((p) => ({ ...p, baseUrl: e.target.value }))
									}
									placeholder="https://api.hinova.com.br/api/sga/v2"
									required
								/>
							</div>
							<div className="grid gap-2">
								<Label htmlFor="bearerToken">Bearer Token</Label>
								<Input
									id="bearerToken"
									type="password"
									value={form.bearerToken}
									onChange={(e) =>
										setForm((p) => ({ ...p, bearerToken: e.target.value }))
									}
									placeholder={
										editingIntegration
											? "Deixe em branco para manter"
											: "Token de autenticação"
									}
									required={!editingIntegration}
								/>
							</div>

							<div className="space-y-2">
								<Label>Mapeamento Cooperativa → Centro de Custo</Label>
								<p className="text-xs text-muted-foreground">
									Vincule o código da cooperativa (Hinova) ao centro de custo da
									 aplicação. Usado em lançamentos de sinistros.
								</p>
								<div className="flex gap-2">
									<Input
										placeholder="Código cooperativa (ex: 9)"
										value={newCooperativaCode}
										onChange={(e) => setNewCooperativaCode(e.target.value)}
										onKeyDown={(e) =>
											e.key === "Enter" && (e.preventDefault(), handleAddCooperativaMapping())
										}
									/>
									<Button
										type="button"
										variant="outline"
										onClick={handleAddCooperativaMapping}
									>
										Adicionar
									</Button>
								</div>
								{Object.entries(cooperativaMap).length > 0 && (
									<div className="mt-2 space-y-2 rounded-lg border p-2">
										{Object.entries(cooperativaMap).map(([code]) => (
											<div
												key={code}
												className="flex items-center gap-2"
											>
												<span className="min-w-[80px] font-mono text-sm">
													{code} →
												</span>
												<Select
													value={cooperativaMap[code] || "__none__"}
													onValueChange={(v) =>
														handleCooperativaCostCenterChange(
															code,
															v === "__none__" ? "" : v,
														)
													}
												>
													<SelectTrigger className="flex-1">
														<SelectValue placeholder="Centro de custo" />
													</SelectTrigger>
													<SelectContent>
														<SelectItem value="__none__">Nenhum</SelectItem>
														{costCenterOptions.map((opt) => (
															<SelectItem key={opt.value} value={opt.value}>
																{opt.label}
															</SelectItem>
														))}
													</SelectContent>
												</Select>
												<Button
													type="button"
													variant="ghost"
													size="icon"
													className="text-destructive"
													onClick={() => handleRemoveCooperativaMapping(code)}
												>
													<RiDeleteBinLine className="size-4" />
												</Button>
											</div>
										))}
									</div>
								)}
							</div>

							<div className="flex items-center gap-2">
								<Switch
									id="isActive"
									checked={form.isActive}
									onCheckedChange={(v) =>
										setForm((p) => ({ ...p, isActive: v }))
									}
								/>
								<Label htmlFor="isActive">Ativo</Label>
							</div>
						</div>
						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => setDialogOpen(false)}
							>
								Cancelar
							</Button>
							<Button type="submit">Salvar</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			<AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Remover integração</AlertDialogTitle>
						<AlertDialogDescription>
							Tem certeza que deseja remover a integração {toDelete?.provider}?
							O token será invalidado.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancelar</AlertDialogCancel>
						<AlertDialogAction
							onClick={handleDelete}
							className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
						>
							Remover
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
