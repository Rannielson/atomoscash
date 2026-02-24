"use client";

import { RiGroupLine, RiUserLine } from "@remixicon/react";
import { CompanyUsersPage } from "./company-users-page";
import { PagadoresPage } from "./pagadores-page";
import type { Pagador } from "./types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface PagadoresUnifiedPageProps {
	pagadores: Pagador[];
	avatarOptions: string[];
	showManageUsers: boolean;
}

export function PagadoresUnifiedPage({
	pagadores,
	avatarOptions,
	showManageUsers,
}: PagadoresUnifiedPageProps) {
	// Demais usuários: só veem pagadores
	if (!showManageUsers) {
		return (
			<PagadoresPage pagadores={pagadores} avatarOptions={avatarOptions} />
		);
	}

	// Admins: veem ambas as abas (Pagadores + Usuários do sistema)
	return (
		<Tabs defaultValue="pagadores" className="w-full">
			<TabsList>
				<TabsTrigger value="pagadores" className="gap-2">
					<RiGroupLine className="size-4" />
					Pagadores
				</TabsTrigger>
				<TabsTrigger value="usuarios" className="gap-2">
					<RiUserLine className="size-4" />
					Usuários do sistema
				</TabsTrigger>
			</TabsList>
			<TabsContent value="pagadores" className="mt-6">
				<PagadoresPage pagadores={pagadores} avatarOptions={avatarOptions} />
			</TabsContent>
			<TabsContent value="usuarios" className="mt-6">
				<CompanyUsersPage avatarOptions={avatarOptions} />
			</TabsContent>
		</Tabs>
	);
}
