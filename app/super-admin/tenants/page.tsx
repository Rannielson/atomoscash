"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { RiAddLine, RiPencilLine } from "@remixicon/react";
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
	createTenant,
	getTenants,
	updateTenant,
	type CreateTenantInput,
	type Tenant,
} from "@/lib/api/tenants";
import { USE_MOCK_DATA } from "@/lib/mock/constants";
import { mockTenants } from "@/lib/mock/super-admin-data";

function slugify(value: string) {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");
}

export default function SuperAdminTenantsPage() {
	const [tenants, setTenants] = useState<Tenant[]>([]);
	const [loading, setLoading] = useState(true);
	const [dialogOpen, setDialogOpen] = useState(false);
	const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
	const [form, setForm] = useState<CreateTenantInput>({
		name: "",
		slug: "",
		isActive: true,
	});

	const loadTenants = useCallback(async () => {
		setLoading(true);
		try {
			if (USE_MOCK_DATA) {
				setTenants(mockTenants);
			} else {
				const data = await getTenants();
				setTenants(data);
			}
		} catch (e) {
			toast.error("Erro ao carregar contas");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		loadTenants();
	}, [loadTenants]);

	const handleOpenCreate = () => {
		setEditingTenant(null);
		setForm({ name: "", slug: "", isActive: true });
		setDialogOpen(true);
	};

	const handleOpenEdit = (tenant: Tenant) => {
		setEditingTenant(tenant);
		setForm({
			name: tenant.name,
			slug: tenant.slug,
			isActive: tenant.isActive,
		});
		setDialogOpen(true);
	};

	const handleNameChange = (name: string) => {
		setForm((p) => ({
			...p,
			name,
			slug: editingTenant ? p.slug : slugify(name),
		}));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			if (USE_MOCK_DATA) {
				if (editingTenant) {
					setTenants((prev) =>
						prev.map((t) =>
							t.id === editingTenant.id
								? { ...t, ...form, updatedAt: new Date().toISOString() }
								: t,
						),
					);
					toast.success("Conta atualizada (modo demonstração)");
				} else {
					const newTenant: Tenant = {
						id: `tenant-${Date.now()}`,
						name: form.name,
						slug: form.slug,
						isActive: form.isActive ?? true,
						createdAt: new Date().toISOString(),
					};
					setTenants((prev) => [...prev, newTenant]);
					toast.success("Conta criada (modo demonstração)");
				}
			} else {
				if (editingTenant) {
					await updateTenant(editingTenant.id, form);
					toast.success("Conta atualizada");
				} else {
					await createTenant(form);
					toast.success("Conta criada");
				}
				loadTenants();
			}
			setDialogOpen(false);
		} catch (e) {
			toast.error(editingTenant ? "Erro ao atualizar" : "Erro ao criar");
		}
	};

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-2xl font-bold">Contas (Tenants)</h1>
				<p className="text-muted-foreground">
					Gerencie as contas do sistema
				</p>
			</div>

			<Card>
				<CardHeader className="flex flex-row items-center justify-between">
					<div>
						<CardTitle>Lista de contas</CardTitle>
						<CardDescription>
							Crie e edite contas (inquilinos) do SaaS
						</CardDescription>
					</div>
					<Button onClick={handleOpenCreate}>
						<RiAddLine className="size-4 mr-2" />
						Nova conta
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
									<TableHead>Slug</TableHead>
									<TableHead>Status</TableHead>
									<TableHead className="w-[80px]">Ações</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{tenants.map((t) => (
									<TableRow key={t.id}>
										<TableCell className="font-medium">{t.name}</TableCell>
										<TableCell className="text-muted-foreground">
											{t.slug}
										</TableCell>
										<TableCell>
											<Badge
												variant={t.isActive ? "default" : "secondary"}
											>
												{t.isActive ? "Ativo" : "Inativo"}
											</Badge>
										</TableCell>
										<TableCell>
											<Button
												variant="ghost"
												size="icon"
												onClick={() => handleOpenEdit(t)}
											>
												<RiPencilLine className="size-4" />
											</Button>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
				<DialogContent>
					<form onSubmit={handleSubmit}>
						<DialogHeader>
							<DialogTitle>
								{editingTenant ? "Editar conta" : "Nova conta"}
							</DialogTitle>
						</DialogHeader>
						<div className="grid gap-4 py-4">
							<div className="grid gap-2">
								<Label htmlFor="name">Nome</Label>
								<Input
									id="name"
									value={form.name}
									onChange={(e) => handleNameChange(e.target.value)}
									placeholder="Nome da conta"
									required
								/>
							</div>
							<div className="grid gap-2">
								<Label htmlFor="slug">Slug</Label>
								<Input
									id="slug"
									value={form.slug}
									onChange={(e) =>
										setForm((p) => ({ ...p, slug: e.target.value }))
									}
									placeholder="slug-unico"
									required
								/>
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
		</div>
	);
}
