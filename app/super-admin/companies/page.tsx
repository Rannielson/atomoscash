"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { RiAddLine, RiLoader4Line, RiMoreLine, RiPencilLine, RiDeleteBinLine, RiKeyLine } from "@remixicon/react";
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
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useCepLookup } from "@/lib/address";
import {
	COMPANY_STATUS,
	COMPANY_STATUS_LABEL,
	type CompanyStatus,
} from "@/lib/auth/constants";
import {
	createCompanyWithAdmin,
	getCompanies,
	updateCompany,
	deleteCompany,
	getCompanyAdmin,
	resetCompanyAdminPassword,
	type CreateCompanyInput,
	type UpdateCompanyInput,
} from "@/lib/actions/companies";
import type { Company } from "@/db/schema";

function formatCnpj(value: string) {
	const v = value.replace(/\D/g, "");
	return v
		.replace(/(\d{2})(\d)/, "$1.$2")
		.replace(/(\d{3})(\d)/, "$1.$2")
		.replace(/(\d{3})(\d)/, "$1/$2")
		.replace(/(\d{4})(\d)/, "$1-$2")
		.slice(0, 18);
}

function formatCpf(value: string) {
	const v = value.replace(/\D/g, "");
	return v
		.replace(/(\d{3})(\d)/, "$1.$2")
		.replace(/(\d{3})(\d)/, "$1.$2")
		.replace(/(\d{3})(\d)/, "$1-$2")
		.slice(0, 14);
}

function formatCep(value: string) {
	return value.replace(/\D/g, "").replace(/(\d{5})(\d)/, "$1-$2").slice(0, 9);
}

const emptyForm: CreateCompanyInput = {
	corporateName: "",
	cnpj: "",
	street: "",
	number: "",
	complement: "",
	neighborhood: "",
	city: "",
	state: "",
	zipCode: "",
	email: "",
	phone: "",
	status: "active",
	legalRepresentativeName: "",
	legalRepresentativeCpf: "",
	adminEmail: "",
	adminName: "",
};

function displayCnpj(cnpj: string) {
	const digits = cnpj.replace(/\D/g, "");
	if (digits.length === 14) {
		return digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
	}
	return cnpj;
}

export default function SuperAdminCompaniesPage() {
	const [companies, setCompanies] = useState<Company[]>([]);
	const [loading, setLoading] = useState(true);
	const [dialogOpen, setDialogOpen] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [form, setForm] = useState<CreateCompanyInput>(emptyForm);
	const [createdPassword, setCreatedPassword] = useState<string | null>(null);

	// Edit
	const [editCompanyId, setEditCompanyId] = useState<string | null>(null);
	const [editForm, setEditForm] = useState<UpdateCompanyInput | null>(null);

	// Delete
	const [deleteCompanyId, setDeleteCompanyId] = useState<string | null>(null);
	const [deleting, setDeleting] = useState(false);

	// Reset password
	const [resetCompanyId, setResetCompanyId] = useState<string | null>(null);
	const [resetPassword, setResetPassword] = useState("");
	const [resetAdminInfo, setResetAdminInfo] = useState<{ name: string; email: string } | null>(null);
	const [resetting, setResetting] = useState(false);

	const { address, loading: cepLoading, error: cepError, lookup: lookupCep, reset: resetCep } = useCepLookup();

	const loadCompanies = useCallback(async () => {
		setLoading(true);
		try {
			const data = await getCompanies();
			setCompanies(data);
		} catch {
			toast.error("Erro ao carregar empresas");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		loadCompanies();
	}, [loadCompanies]);

	useEffect(() => {
		if (address) {
			setForm((p) => ({
				...p,
				street: address.street || p.street,
				neighborhood: address.neighborhood || p.neighborhood,
				city: address.city || p.city,
				state: address.state || p.state,
			}));
		}
	}, [address]);

	const handleOpenCreate = () => {
		setForm(emptyForm);
		setCreatedPassword(null);
		resetCep();
		setDialogOpen(true);
	};

	const handleCepBlur = () => {
		if (form.zipCode.replace(/\D/g, "").length === 8) {
			lookupCep(form.zipCode);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setSubmitting(true);
		try {
			const result = await createCompanyWithAdmin(form);
			if (result.success) {
				setCreatedPassword(result.adminPassword ?? null);
				await loadCompanies();
				if (result.adminPassword) {
					toast.success("Empresa criada! Senha do admin exibida abaixo.");
				} else {
					toast.success("Empresa criada");
				}
			} else {
				toast.error(result.error ?? "Erro ao criar empresa");
			}
		} catch {
			toast.error("Erro ao criar empresa");
		} finally {
			setSubmitting(false);
		}
	};

	const handleClose = () => {
		if (createdPassword) {
			setCreatedPassword(null);
		}
		setDialogOpen(false);
	};

	// Edit
	const handleOpenEdit = useCallback(async (c: Company) => {
		setEditCompanyId(c.id);
		const admin = await getCompanyAdmin(c.id);
		setEditForm({
			corporateName: c.corporateName,
			cnpj: displayCnpj(c.cnpj),
			street: c.street,
			number: c.number,
			complement: c.complement ?? undefined,
			neighborhood: c.neighborhood,
			city: c.city,
			state: c.state,
			zipCode: c.zipCode.replace(/(\d{5})(\d)/, "$1-$2"),
			email: c.email,
			phone: c.phone ?? undefined,
			status: c.status,
			legalRepresentativeName: c.legalRepresentativeName,
			legalRepresentativeCpf: c.legalRepresentativeCpf.replace(
				/^(\d{3})(\d{3})(\d{3})(\d{2})$/,
				"$1.$2.$3-$4",
			),
			adminEmail: admin?.email ?? "",
			adminName: admin?.name ?? "",
		});
	}, []);

	const handleEditSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!editCompanyId || !editForm) return;
		setSubmitting(true);
		try {
			const result = await updateCompany(editCompanyId, editForm);
			if (result.success) {
				toast.success("Empresa atualizada");
				setEditCompanyId(null);
				setEditForm(null);
				await loadCompanies();
			} else {
				toast.error(result.error ?? "Erro ao atualizar");
			}
		} catch {
			toast.error("Erro ao atualizar empresa");
		} finally {
			setSubmitting(false);
		}
	};

	// Delete
	const handleDelete = async () => {
		if (!deleteCompanyId) return;
		setDeleting(true);
		try {
			const result = await deleteCompany(deleteCompanyId);
			if (result.success) {
				toast.success("Empresa excluída");
				setDeleteCompanyId(null);
				await loadCompanies();
			} else {
				toast.error(result.error ?? "Erro ao excluir");
			}
		} catch {
			toast.error("Erro ao excluir empresa");
		} finally {
			setDeleting(false);
		}
	};

	// Reset password
	const handleOpenReset = useCallback(async (companyId: string) => {
		setResetCompanyId(companyId);
		setResetPassword("");
		const admin = await getCompanyAdmin(companyId);
		setResetAdminInfo(admin ? { name: admin.name, email: admin.email } : null);
	}, []);

	const handleResetSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!resetCompanyId || !resetPassword || resetPassword.length < 6) return;
		setResetting(true);
		try {
			const result = await resetCompanyAdminPassword(resetCompanyId, resetPassword);
			if (result.success) {
				toast.success("Senha redefinida");
				setResetCompanyId(null);
				setResetPassword("");
				setResetAdminInfo(null);
			} else {
				toast.error(result.error ?? "Erro ao redefinir senha");
			}
		} catch {
			toast.error("Erro ao redefinir senha");
		} finally {
			setResetting(false);
		}
	};

	const statusLabel = (s: string) =>
		COMPANY_STATUS_LABEL[s as CompanyStatus] ?? s;

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-2xl font-bold">Empresas</h1>
				<p className="text-muted-foreground">
					Crie empresas e administradores com senha automática
				</p>
			</div>

			<Card>
				<CardHeader className="flex flex-row items-center justify-between">
					<div>
						<CardTitle>Lista de empresas</CardTitle>
						<CardDescription>
							Crie novas empresas e seus administradores
						</CardDescription>
					</div>
					<Button onClick={handleOpenCreate}>
						<RiAddLine className="size-4 mr-2" />
						Nova empresa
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
									<TableHead>Razão Social</TableHead>
									<TableHead>CNPJ</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Cidade</TableHead>
									<TableHead className="w-[70px]" />
								</TableRow>
							</TableHeader>
							<TableBody>
								{companies.map((c) => (
									<TableRow key={c.id}>
										<TableCell className="font-medium">
											{c.corporateName}
										</TableCell>
										<TableCell className="text-muted-foreground font-mono text-sm">
											{displayCnpj(c.cnpj)}
										</TableCell>
										<TableCell>
											<Badge
												variant={
													c.status === COMPANY_STATUS.ACTIVE
														? "default"
														: "secondary"
												}
											>
												{statusLabel(c.status)}
											</Badge>
										</TableCell>
										<TableCell className="text-muted-foreground">
											{c.city} - {c.state}
										</TableCell>
										<TableCell>
											<DropdownMenu>
												<DropdownMenuTrigger asChild>
													<Button variant="ghost" size="icon" className="h-8 w-8">
														<RiMoreLine className="size-4" />
													</Button>
												</DropdownMenuTrigger>
												<DropdownMenuContent align="end">
													<DropdownMenuItem onClick={() => handleOpenEdit(c)}>
														<RiPencilLine className="size-4 mr-2" />
														Editar
													</DropdownMenuItem>
													<DropdownMenuItem onClick={() => handleOpenReset(c.id)}>
														<RiKeyLine className="size-4 mr-2" />
														Redefinir senha do admin
													</DropdownMenuItem>
													<DropdownMenuItem
														className="text-destructive focus:text-destructive"
														onClick={() => setDeleteCompanyId(c.id)}
													>
														<RiDeleteBinLine className="size-4 mr-2" />
														Excluir
													</DropdownMenuItem>
												</DropdownMenuContent>
											</DropdownMenu>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<Dialog open={dialogOpen} onOpenChange={(open) => !open && handleClose()}>
				<DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl">
					<form onSubmit={handleSubmit}>
						<DialogHeader>
							<DialogTitle>Nova empresa</DialogTitle>
							{createdPassword && (
								<div className="rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
									<p className="font-medium text-amber-700 dark:text-amber-400">
										Senha do administrador (guarde):
									</p>
									<p className="mt-1 font-mono text-lg">{createdPassword}</p>
								</div>
							)}
						</DialogHeader>
						{!createdPassword && (
							<div className="grid gap-6 py-4">
								<div className="grid gap-4 sm:grid-cols-2">
									<div className="sm:col-span-2">
										<Label htmlFor="corporateName">Razão Social</Label>
										<Input
											id="corporateName"
											value={form.corporateName}
											onChange={(e) =>
												setForm((p) => ({ ...p, corporateName: e.target.value }))
											}
											required
											placeholder="Empresa Ltda"
										/>
									</div>
									<div>
										<Label htmlFor="cnpj">CNPJ</Label>
										<Input
											id="cnpj"
											value={form.cnpj}
											onChange={(e) =>
												setForm((p) => ({ ...p, cnpj: formatCnpj(e.target.value) }))
											}
											required
											placeholder="00.000.000/0001-00"
											maxLength={18}
										/>
									</div>
									<div>
										<Label htmlFor="status">Status</Label>
										<select
											id="status"
											className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm"
											value={form.status}
											onChange={(e) =>
												setForm((p) => ({
													...p,
													status: e.target.value as CompanyStatus,
												}))
											}
										>
											{(Object.keys(COMPANY_STATUS_LABEL) as CompanyStatus[]).map(
												(k) => (
													<option key={k} value={k}>
														{COMPANY_STATUS_LABEL[k]}
													</option>
												),
											)}
										</select>
									</div>
								</div>

								<div className="border-t pt-4">
									<h4 className="mb-3 font-medium">Endereço</h4>
									<div className="grid gap-4 sm:grid-cols-2">
										<div>
											<Label htmlFor="zipCode">CEP</Label>
											<Input
												id="zipCode"
												value={form.zipCode}
												onChange={(e) =>
													setForm((p) => ({ ...p, zipCode: formatCep(e.target.value) }))
												}
												onBlur={handleCepBlur}
												required
												placeholder="12345-678"
											/>
											{cepLoading && (
												<p className="mt-1 text-xs text-muted-foreground">
													Buscando...
												</p>
											)}
											{cepError && (
												<p className="mt-1 text-xs text-destructive">{cepError}</p>
											)}
										</div>
										<div>
											<Label htmlFor="street">Logradouro</Label>
											<Input
												id="street"
												value={form.street}
												onChange={(e) =>
													setForm((p) => ({ ...p, street: e.target.value }))
												}
												required
											/>
										</div>
										<div>
											<Label htmlFor="number">Número</Label>
											<Input
												id="number"
												value={form.number}
												onChange={(e) =>
													setForm((p) => ({ ...p, number: e.target.value }))
												}
												required
											/>
										</div>
										<div>
											<Label htmlFor="complement">Complemento</Label>
											<Input
												id="complement"
												value={form.complement ?? ""}
												onChange={(e) =>
													setForm((p) => ({ ...p, complement: e.target.value }))
												}
											/>
										</div>
										<div>
											<Label htmlFor="neighborhood">Bairro</Label>
											<Input
												id="neighborhood"
												value={form.neighborhood}
												onChange={(e) =>
													setForm((p) => ({ ...p, neighborhood: e.target.value }))
												}
												required
											/>
										</div>
										<div>
											<Label htmlFor="city">Cidade</Label>
											<Input
												id="city"
												value={form.city}
												onChange={(e) =>
													setForm((p) => ({ ...p, city: e.target.value }))
												}
												required
											/>
										</div>
										<div>
											<Label htmlFor="state">UF</Label>
											<Input
												id="state"
												value={form.state}
												onChange={(e) =>
													setForm((p) => ({ ...p, state: e.target.value.toUpperCase().slice(0, 2) }))
												}
												required
												maxLength={2}
											/>
										</div>
									</div>
								</div>

								<div className="border-t pt-4">
									<h4 className="mb-3 font-medium">Contato da empresa</h4>
									<div className="grid gap-4 sm:grid-cols-2">
										<div>
											<Label htmlFor="email">E-mail</Label>
											<Input
												id="email"
												type="email"
												value={form.email}
												onChange={(e) =>
													setForm((p) => ({ ...p, email: e.target.value }))
												}
												required
											/>
										</div>
										<div>
											<Label htmlFor="phone">Telefone</Label>
											<Input
												id="phone"
												value={form.phone ?? ""}
												onChange={(e) =>
													setForm((p) => ({ ...p, phone: e.target.value }))
												}
											/>
										</div>
									</div>
								</div>

								<div className="border-t pt-4">
									<h4 className="mb-3 font-medium">Representante legal</h4>
									<div className="grid gap-4 sm:grid-cols-2">
										<div>
											<Label htmlFor="legalRepresentativeName">Nome</Label>
											<Input
												id="legalRepresentativeName"
												value={form.legalRepresentativeName}
												onChange={(e) =>
													setForm((p) => ({
														...p,
														legalRepresentativeName: e.target.value,
													}))
												}
												required
											/>
										</div>
										<div>
											<Label htmlFor="legalRepresentativeCpf">CPF</Label>
											<Input
												id="legalRepresentativeCpf"
												value={form.legalRepresentativeCpf}
												onChange={(e) =>
													setForm((p) => ({
														...p,
														legalRepresentativeCpf: formatCpf(e.target.value),
													}))
												}
												required
												maxLength={14}
											/>
										</div>
									</div>
								</div>

								<div className="border-t pt-4">
									<h4 className="mb-3 font-medium">Administrador da empresa</h4>
									<p className="mb-3 text-sm text-muted-foreground">
										Será criado com senha automática (exibida ao concluir)
									</p>
									<div className="grid gap-4 sm:grid-cols-2">
										<div>
											<Label htmlFor="adminName">Nome</Label>
											<Input
												id="adminName"
												value={form.adminName}
												onChange={(e) =>
													setForm((p) => ({ ...p, adminName: e.target.value }))
												}
												required
											/>
										</div>
										<div>
											<Label htmlFor="adminEmail">E-mail</Label>
											<Input
												id="adminEmail"
												type="email"
												value={form.adminEmail}
												onChange={(e) =>
													setForm((p) => ({ ...p, adminEmail: e.target.value }))
												}
												required
											/>
										</div>
									</div>
								</div>
							</div>
						)}

						<DialogFooter className="mt-4">
							{createdPassword ? (
								<Button type="button" onClick={handleClose}>
									Fechar
								</Button>
							) : (
								<>
									<Button
										type="button"
										variant="outline"
										onClick={() => setDialogOpen(false)}
									>
										Cancelar
									</Button>
									<Button type="submit" disabled={submitting}>
										{submitting ? (
											<RiLoader4Line className="size-4 animate-spin" />
										) : (
											"Criar empresa"
										)}
									</Button>
								</>
							)}
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			{/* Edit dialog */}
			<Dialog
				open={!!editCompanyId}
				onOpenChange={(open) => !open && (setEditCompanyId(null), setEditForm(null))}
			>
				<DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl">
					<form onSubmit={handleEditSubmit}>
						<DialogHeader>
							<DialogTitle>Editar empresa</DialogTitle>
						</DialogHeader>
						{editForm && (
							<div className="grid gap-6 py-4">
								<div className="grid gap-4 sm:grid-cols-2">
									<div className="sm:col-span-2">
										<Label htmlFor="edit-corporateName">Razão Social</Label>
										<Input
											id="edit-corporateName"
											value={editForm.corporateName ?? ""}
											onChange={(e) =>
												setEditForm((p) => p && { ...p, corporateName: e.target.value })
											}
											required
										/>
									</div>
									<div>
										<Label htmlFor="edit-cnpj">CNPJ</Label>
										<Input
											id="edit-cnpj"
											value={editForm.cnpj ?? ""}
											onChange={(e) =>
												setEditForm((p) => p && { ...p, cnpj: formatCnpj(e.target.value) })
											}
											required
											maxLength={18}
										/>
									</div>
									<div>
										<Label htmlFor="edit-status">Status</Label>
										<select
											id="edit-status"
											className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm"
											value={editForm.status ?? "active"}
											onChange={(e) =>
												setEditForm((p) =>
													p ? { ...p, status: e.target.value as CompanyStatus } : null,
												)
											}
										>
											{(Object.keys(COMPANY_STATUS_LABEL) as CompanyStatus[]).map(
												(k) => (
													<option key={k} value={k}>
														{COMPANY_STATUS_LABEL[k]}
													</option>
												),
											)}
										</select>
									</div>
								</div>
								<div className="border-t pt-4">
									<h4 className="mb-3 font-medium">Endereço</h4>
									<div className="grid gap-4 sm:grid-cols-2">
										<div>
											<Label htmlFor="edit-zipCode">CEP</Label>
											<Input
												id="edit-zipCode"
												value={editForm.zipCode ?? ""}
												onChange={(e) =>
													setEditForm((p) =>
														p ? { ...p, zipCode: formatCep(e.target.value) } : null,
													)
												}
												required
											/>
										</div>
										<div>
											<Label htmlFor="edit-street">Logradouro</Label>
											<Input
												id="edit-street"
												value={editForm.street ?? ""}
												onChange={(e) =>
													setEditForm((p) => p && { ...p, street: e.target.value })
												}
												required
											/>
										</div>
										<div>
											<Label htmlFor="edit-number">Número</Label>
											<Input
												id="edit-number"
												value={editForm.number ?? ""}
												onChange={(e) =>
													setEditForm((p) => p && { ...p, number: e.target.value })
												}
												required
											/>
										</div>
										<div>
											<Label htmlFor="edit-complement">Complemento</Label>
											<Input
												id="edit-complement"
												value={editForm.complement ?? ""}
												onChange={(e) =>
													setEditForm((p) => p && { ...p, complement: e.target.value })
												}
											/>
										</div>
										<div>
											<Label htmlFor="edit-neighborhood">Bairro</Label>
											<Input
												id="edit-neighborhood"
												value={editForm.neighborhood ?? ""}
												onChange={(e) =>
													setEditForm((p) => p && { ...p, neighborhood: e.target.value })
												}
												required
											/>
										</div>
										<div>
											<Label htmlFor="edit-city">Cidade</Label>
											<Input
												id="edit-city"
												value={editForm.city ?? ""}
												onChange={(e) =>
													setEditForm((p) => p && { ...p, city: e.target.value })
												}
												required
											/>
										</div>
										<div>
											<Label htmlFor="edit-state">UF</Label>
											<Input
												id="edit-state"
												value={editForm.state ?? ""}
												onChange={(e) =>
													setEditForm((p) =>
														p
															? { ...p, state: e.target.value.toUpperCase().slice(0, 2) }
															: null,
													)
												}
												required
												maxLength={2}
											/>
										</div>
									</div>
								</div>
								<div className="border-t pt-4">
									<h4 className="mb-3 font-medium">Contato e representante</h4>
									<div className="grid gap-4 sm:grid-cols-2">
										<div>
											<Label htmlFor="edit-email">E-mail da empresa</Label>
											<Input
												id="edit-email"
												type="email"
												value={editForm.email ?? ""}
												onChange={(e) =>
													setEditForm((p) => p && { ...p, email: e.target.value })
												}
												required
											/>
										</div>
										<div>
											<Label htmlFor="edit-phone">Telefone</Label>
											<Input
												id="edit-phone"
												value={editForm.phone ?? ""}
												onChange={(e) =>
													setEditForm((p) => p && { ...p, phone: e.target.value })
												}
											/>
										</div>
										<div>
											<Label htmlFor="edit-legalRep">Representante legal</Label>
											<Input
												id="edit-legalRep"
												value={editForm.legalRepresentativeName ?? ""}
												onChange={(e) =>
													setEditForm((p) => ({
														...p!,
														legalRepresentativeName: e.target.value,
													}))
												}
												required
											/>
										</div>
										<div>
											<Label htmlFor="edit-legalCpf">CPF do representante</Label>
											<Input
												id="edit-legalCpf"
												value={editForm.legalRepresentativeCpf ?? ""}
												onChange={(e) =>
													setEditForm((p) =>
														p
															? {
																	...p,
																	legalRepresentativeCpf: formatCpf(e.target.value),
																}
															: null,
													)
												}
												required
												maxLength={14}
											/>
										</div>
									</div>
								</div>
								<div className="border-t pt-4">
									<h4 className="mb-3 font-medium">Administrador da empresa</h4>
									<p className="mb-3 text-sm text-muted-foreground">
										E-mail e nome usados para fazer login no sistema
									</p>
									<div className="grid gap-4 sm:grid-cols-2">
										<div>
											<Label htmlFor="edit-adminEmail">E-mail de acesso</Label>
											<Input
												id="edit-adminEmail"
												type="email"
												value={editForm.adminEmail ?? ""}
												onChange={(e) =>
													setEditForm((p) => p && { ...p, adminEmail: e.target.value })
												}
												required
												placeholder="admin@empresa.com"
											/>
										</div>
										<div>
											<Label htmlFor="edit-adminName">Nome do administrador</Label>
											<Input
												id="edit-adminName"
												value={editForm.adminName ?? ""}
												onChange={(e) =>
													setEditForm((p) => p && { ...p, adminName: e.target.value })
												}
												required
											/>
										</div>
									</div>
								</div>
							</div>
						)}
						<DialogFooter className="mt-4">
							<Button
								type="button"
								variant="outline"
								onClick={() => (setEditCompanyId(null), setEditForm(null))}
							>
								Cancelar
							</Button>
							<Button type="submit" disabled={submitting}>
								{submitting ? <RiLoader4Line className="size-4 animate-spin" /> : "Salvar"}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			{/* Delete confirmation */}
			<AlertDialog
				open={!!deleteCompanyId}
				onOpenChange={(open) => !open && setDeleteCompanyId(null)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Excluir empresa?</AlertDialogTitle>
						<AlertDialogDescription>
							Esta ação não pode ser desfeita. Todos os dados da empresa serão
							removidos.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
						<Button
							type="button"
							variant="destructive"
							onClick={handleDelete}
							disabled={deleting}
						>
							{deleting ? <RiLoader4Line className="size-4 animate-spin" /> : "Excluir"}
						</Button>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

			{/* Reset password */}
			<Dialog
				open={!!resetCompanyId}
				onOpenChange={(open) =>
					!open && (setResetCompanyId(null), setResetPassword(""), setResetAdminInfo(null))
				}
			>
				<DialogContent>
					<form onSubmit={handleResetSubmit}>
						<DialogHeader>
							<DialogTitle>Redefinir senha do administrador</DialogTitle>
							{resetAdminInfo && (
								<p className="text-sm text-muted-foreground">
									{resetAdminInfo.name} ({resetAdminInfo.email})
								</p>
							)}
						</DialogHeader>
						<div className="grid gap-4 py-4">
							<div>
								<Label htmlFor="newPassword">Nova senha (mín. 6 caracteres)</Label>
								<Input
									id="newPassword"
									type="password"
									value={resetPassword}
									onChange={(e) => setResetPassword(e.target.value)}
									minLength={6}
									required
									placeholder="••••••••"
								/>
							</div>
						</div>
						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() =>
									(setResetCompanyId(null), setResetPassword(""), setResetAdminInfo(null))
								}
							>
								Cancelar
							</Button>
							<Button type="submit" disabled={resetting || resetPassword.length < 6}>
								{resetting ? (
									<RiLoader4Line className="size-4 animate-spin" />
								) : (
									"Redefinir senha"
								)}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}
