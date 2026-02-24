"use client";

import { RiAddCircleLine } from "@remixicon/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { CompanyUserCard, type CompanyUserCardData } from "./company-user-card";
import { CompanyUserDialog } from "./company-user-dialog";
import { Button } from "@/components/ui/button";
import { getCompanyUsers } from "@/lib/actions/company-users";

interface CompanyUsersPageProps {
	avatarOptions: string[];
}

export function CompanyUsersPage({ avatarOptions }: CompanyUsersPageProps) {
	const [users, setUsers] = useState<CompanyUserCardData[]>([]);
	const [loading, setLoading] = useState(true);

	const loadUsers = useCallback(async () => {
		setLoading(true);
		try {
			const data = await getCompanyUsers();
			setUsers(
				data.map((r) => ({
					userId: r.userId,
					fullName: r.fullName,
					email: r.email,
					role: r.role,
					isActive: r.isActive,
					pagadorId: r.pagadorId,
					avatarUrl: r.avatarUrl,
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

	const orderedUsers = [...users].sort((a, b) => {
		// Admin primeiro
		const aAdmin = a.role === "administrator";
		const bAdmin = b.role === "administrator";
		if (aAdmin && !bAdmin) return -1;
		if (!aAdmin && bAdmin) return 1;
		return a.fullName.localeCompare(b.fullName, "pt-BR", {
			sensitivity: "base",
		});
	});

	return (
		<div className="flex flex-col gap-6 w-full">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<CompanyUserDialog
					avatarOptions={avatarOptions}
					trigger={
						<Button>
							<RiAddCircleLine className="size-4" />
							Novo usuário
						</Button>
					}
					onSuccess={loadUsers}
				/>
			</div>

			{loading ? (
				<div className="flex min-h-[320px] items-center justify-center rounded-lg border border-dashed bg-muted/30">
					<p className="text-sm text-muted-foreground">Carregando...</p>
				</div>
			) : orderedUsers.length === 0 ? (
				<div className="flex min-h-[320px] items-center justify-center rounded-lg border border-dashed bg-muted/30">
					<div className="max-w-sm text-center text-sm text-muted-foreground">
						Cadastre o primeiro usuário para organizar acessos e cobranças.
					</div>
				</div>
			) : (
				<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
					{orderedUsers.map((u) => (
						<CompanyUserCard key={u.userId} user={u} onRoleChange={loadUsers} />
					))}
				</div>
			)}
		</div>
	);
}
