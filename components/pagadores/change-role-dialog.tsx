"use client";

import { RiLoader4Line } from "@remixicon/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { updateCompanyUserRole } from "@/lib/actions/company-users";
import {
	COMPANY_USER_ROLE_LABEL,
	type CompanyUserRole,
} from "@/lib/auth/constants";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

interface ChangeRoleDialogProps {
	targetUserId: string;
	targetUserName: string;
	currentRole: string;
	trigger?: React.ReactNode;
	onSuccess?: () => void;
}

export function ChangeRoleDialog({
	targetUserId,
	targetUserName,
	currentRole,
	trigger,
	onSuccess,
}: ChangeRoleDialogProps) {
	const [open, setOpen] = useState(false);
	const [role, setRole] = useState(currentRole);
	const [submitting, setSubmitting] = useState(false);

	useEffect(() => {
		if (open) setRole(currentRole);
	}, [open, currentRole]);

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (role === currentRole) {
			setOpen(false);
			return;
		}
		setSubmitting(true);
		try {
			const result = await updateCompanyUserRole(targetUserId, {
				role: role as CompanyUserRole,
			});
			if (result.success) {
				toast.success("Papel alterado com sucesso");
				setOpen(false);
				onSuccess?.();
			} else {
				toast.error(result.error);
			}
		} catch {
			toast.error("Erro ao alterar papel");
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			{trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
			<DialogContent className="max-w-md">
				<DialogHeader>
					<DialogTitle>Alterar papel</DialogTitle>
					<DialogDescription>
						Defina o papel de {targetUserName} na empresa.
					</DialogDescription>
				</DialogHeader>

				<form className="flex flex-col gap-4" onSubmit={handleSubmit}>
					<div className="space-y-2">
						<Select value={role} onValueChange={setRole} disabled={submitting}>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{(Object.keys(COMPANY_USER_ROLE_LABEL) as CompanyUserRole[]).map(
									(k) => (
										<SelectItem key={k} value={k}>
											{COMPANY_USER_ROLE_LABEL[k]}
										</SelectItem>
									),
								)}
							</SelectContent>
						</Select>
					</div>

					<DialogFooter className="gap-2 sm:gap-0">
						<Button
							type="button"
							variant="outline"
							onClick={() => setOpen(false)}
							disabled={submitting}
						>
							Cancelar
						</Button>
						<Button type="submit" disabled={submitting || role === currentRole}>
							{submitting ? (
								<RiLoader4Line className="size-4 animate-spin" />
							) : (
								"Alterar papel"
							)}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
