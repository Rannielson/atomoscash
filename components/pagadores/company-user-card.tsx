"use client";

import { RiEyeLine, RiKeyLine, RiUserSettingsLine, RiVerifiedBadgeFill } from "@remixicon/react";
import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ChangePasswordDialog } from "./change-password-dialog";
import { ChangeRoleDialog } from "./change-role-dialog";
import {
	COMPANY_USER_ROLE,
	COMPANY_USER_ROLE_LABEL,
	type CompanyUserRole,
} from "@/lib/auth/constants";
import { getAvatarSrc } from "@/lib/pagadores/utils";

export type CompanyUserCardData = {
	userId: string;
	fullName: string;
	email: string;
	role: string;
	isActive: boolean;
	pagadorId: string | null;
	avatarUrl: string | null;
};

interface CompanyUserCardProps {
	user: CompanyUserCardData;
	onRoleChange?: () => void;
}

export function CompanyUserCard({ user, onRoleChange }: CompanyUserCardProps) {
	const avatarSrc = useMemo(
		() => getAvatarSrc(user.avatarUrl),
		[user.avatarUrl],
	);

	const isAdmin = user.role === COMPANY_USER_ROLE.ADMINISTRATOR;

	return (
		<Card className="overflow-hidden px-6">
			<div className="relative flex flex-col items-start">
				<div className="relative mb-3 flex size-16 items-center justify-center overflow-hidden rounded-full border-background bg-background shadow-lg">
					<Image
						src={avatarSrc}
						alt={`Avatar de ${user.fullName}`}
						width={80}
						height={80}
						className="h-full w-full object-cover"
					/>
				</div>

				<div className="flex items-center gap-1.5">
					<h3 className="text-base font-semibold text-foreground">
						{user.fullName}
					</h3>
					{isAdmin ? (
						<RiVerifiedBadgeFill className="size-4 text-blue-500" aria-hidden />
					) : null}
				</div>

				<p className="mt-1 text-xs text-muted-foreground">
					{user.email || "Sem email cadastrado"}
				</p>

				<div className="mt-2 flex flex-wrap gap-1.5">
					<Badge
						variant={user.isActive ? "success" : "outline"}
						className="text-xs"
					>
						{user.isActive ? "Ativo" : "Inativo"}
					</Badge>
					<Badge variant="outline" className="text-xs">
						{COMPANY_USER_ROLE_LABEL[user.role as CompanyUserRole] ?? user.role}
					</Badge>
				</div>
			</div>

			<div className="flex flex-wrap items-start justify-start gap-3 text-sm font-medium">
				{user.pagadorId ? (
					<Link
						href={`/pagadores/${user.pagadorId}`}
						className="text-primary flex items-center gap-1 font-medium transition-opacity hover:opacity-80"
					>
						<RiEyeLine className="size-4" aria-hidden />
						detalhes
					</Link>
				) : null}
				<ChangePasswordDialog
					targetUserId={user.userId}
					targetUserName={user.fullName}
					trigger={
						<button
							type="button"
							className="text-primary flex items-center gap-1 font-medium transition-opacity hover:opacity-80"
						>
							<RiKeyLine className="size-4" aria-hidden />
							alterar senha
						</button>
					}
				/>
				<ChangeRoleDialog
					targetUserId={user.userId}
					targetUserName={user.fullName}
					currentRole={user.role}
					trigger={
						<button
							type="button"
							className="text-primary flex items-center gap-1 font-medium transition-opacity hover:opacity-80"
						>
							<RiUserSettingsLine className="size-4" aria-hidden />
							alterar papel
						</button>
					}
					onSuccess={onRoleChange}
				/>
			</div>
		</Card>
	);
}
