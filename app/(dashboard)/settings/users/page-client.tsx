"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { RiAddLine, RiLoader4Line } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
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
	COMPANY_USER_ROLE,
	COMPANY_USER_ROLE_LABEL,
	type CompanyUserRole,
} from "@/lib/auth/constants";
import {
	createCompanyUser,
	getCompanyUsers,
	type CreateCompanyUserInput,
} from "@/lib/actions/company-users";
import { useCepLookup } from "@/lib/address";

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

const emptyForm: CreateCompanyUserInput = {
	fullName: "",
	cpf: "",
	rg: "",
	street: "",
	number: "",
	complement: "",
	neighborhood: "",
	city: "",
	state: "",
	zipCode: "",
	phone: "",
	email: "",
	role: "view_and_registration",
	isActive: true,
};

type UserRow = {
	userId: string;
	role: string;
	isActive: boolean;
	fullName: string;
	email: string;
};

export function CompanyUsersPageClient() {
	const [users, setUsers] = useState<UserRow[]>([]);
	const [loading, setLoading] = useState(true);
	const [dialogOpen, setDialogOpen] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [form, setForm] = useState<CreateCompanyUserInput>(emptyForm);
	const [createdPassword, setCreatedPassword] = useState<string | null>(null);

	const {
		address,
		loading: cepLoading,
		error: cepError,
		lookup: lookupCep,
		reset: resetCep,
	} = useCepLookup();

	const loadUsers = useCallback(async () => {
		setLoading(true);
		try {
			const data = await getCompanyUsers();
			setUsers(
				data.map((r) => ({
					userId: r.userId,
					role: r.role,
					isActive: r.isActive,
					fullName: r.fullName,
					email: r.email ?? "",
				})),
			);
		} catch {
			toast.error("Erro ao carregar usuários");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		loadUsers();
	}, [loadUsers]);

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
			const result = await createCompanyUser(form);
			if (result.success) {
				setCreatedPassword(result.tempPassword ?? null);
				await loadUsers();
				toast.success(
					result.tempPassword
						? "Usuário criado! Senha temporária exibida abaixo."
						: "Usuário adicionado à empresa",
				);
			} else {
				toast.error(result.error ?? "Erro ao criar usuário");
			}
		} catch {
			toast.error("Erro ao criar usuário");
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<>
			<Card>
				<CardHeader className="flex flex-row items-center justify-between">
					<CardTitle>Usuários</CardTitle>
					<Button onClick={handleOpenCreate}>
						<RiAddLine className="size-4 mr-2" />
						Novo usuário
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
									<TableHead>Nome</TableHead>
									<TableHead>E-mail</TableHead>
									<TableHead>Perfil</TableHead>
									<TableHead>Status</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{users.map((u) => (
									<TableRow key={u.userId}>
										<TableCell className="font-medium">{u.fullName}</TableCell>
										<TableCell className="text-muted-foreground">
											{u.email}
										</TableCell>
										<TableCell>
											{COMPANY_USER_ROLE_LABEL[u.role as CompanyUserRole] ?? u.role}
										</TableCell>
										<TableCell>
											<Badge variant={u.isActive ? "default" : "secondary"}>
												{u.isActive ? "Ativo" : "Inativo"}
											</Badge>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
				<DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl">
					<form onSubmit={handleSubmit}>
						<DialogHeader>
							<DialogTitle>Novo usuário</DialogTitle>
							{createdPassword && (
								<div className="rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
									<p className="font-medium text-amber-700 dark:text-amber-400">
										Senha temporária (guarde e passe ao usuário):
									</p>
									<p className="mt-1 font-mono text-lg">{createdPassword}</p>
								</div>
							)}
						</DialogHeader>
						{!createdPassword && (
							<div className="grid gap-6 py-4">
								<div className="grid gap-4 sm:grid-cols-2">
									<div className="sm:col-span-2">
										<Label htmlFor="fullName">Nome completo</Label>
										<Input
											id="fullName"
											value={form.fullName}
											onChange={(e) =>
												setForm((p) => ({ ...p, fullName: e.target.value }))
											}
											required
										/>
									</div>
									<div>
										<Label htmlFor="cpf">CPF</Label>
										<Input
											id="cpf"
											value={form.cpf}
											onChange={(e) =>
												setForm((p) => ({ ...p, cpf: formatCpf(e.target.value) }))
											}
											required
											maxLength={14}
										/>
									</div>
									<div>
										<Label htmlFor="rg">RG</Label>
										<Input
											id="rg"
											value={form.rg ?? ""}
											onChange={(e) =>
												setForm((p) => ({ ...p, rg: e.target.value }))
											}
										/>
									</div>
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
									<div>
										<Label htmlFor="role">Perfil</Label>
										<select
											id="role"
											className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm"
											value={form.role}
											onChange={(e) =>
												setForm((p) => ({
													...p,
													role: e.target.value as CompanyUserRole,
												}))
											}
										>
											{(Object.keys(COMPANY_USER_ROLE_LABEL) as CompanyUserRole[]).map(
												(k) => (
													<option key={k} value={k}>
														{COMPANY_USER_ROLE_LABEL[k]}
													</option>
												),
											)}
										</select>
									</div>
									<div className="flex items-center gap-2 sm:col-span-2">
										<Switch
											id="isActive"
											checked={form.isActive ?? true}
											onCheckedChange={(v) =>
												setForm((p) => ({ ...p, isActive: v }))
											}
										/>
										<Label htmlFor="isActive">Ativo</Label>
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
													setForm((p) => ({
														...p,
														zipCode: formatCep(e.target.value),
													}))
												}
												onBlur={handleCepBlur}
												required
											/>
											{cepLoading && (
												<p className="mt-1 text-xs text-muted-foreground">
													Buscando...
												</p>
											)}
											{cepError && (
												<p className="mt-1 text-xs text-destructive">
													{cepError}
												</p>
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
													setForm((p) => ({
														...p,
														neighborhood: e.target.value,
													}))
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
													setForm((p) => ({
														...p,
														state: e.target.value.toUpperCase().slice(0, 2),
													}))
												}
												required
												maxLength={2}
											/>
										</div>
									</div>
								</div>
							</div>
						)}

						<DialogFooter className="mt-4">
							{createdPassword ? (
								<Button type="button" onClick={() => setDialogOpen(false)}>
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
											"Criar usuário"
										)}
									</Button>
								</>
							)}
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
		</>
	);
}
