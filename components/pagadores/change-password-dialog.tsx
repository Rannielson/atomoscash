"use client";

import { RiEyeLine, RiEyeOffLine, RiLoader4Line } from "@remixicon/react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { changeCompanyUserPassword } from "@/lib/actions/company-users";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ChangePasswordDialogProps {
	targetUserId: string;
	targetUserName: string;
	trigger?: React.ReactNode;
	onSuccess?: () => void;
}

export function ChangePasswordDialog({
	targetUserId,
	targetUserName,
	trigger,
	onSuccess,
}: ChangePasswordDialogProps) {
	const [open, setOpen] = useState(false);
	const [newPassword, setNewPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const [showNew, setShowNew] = useState(false);
	const [showConfirm, setShowConfirm] = useState(false);

	const reset = useCallback(() => {
		setNewPassword("");
		setConfirmPassword("");
		setSubmitting(false);
	}, []);

	const handleOpenChange = useCallback(
		(next: boolean) => {
			setOpen(next);
			if (!next) reset();
		},
		[reset],
	);

	const handleSubmit = useCallback(
		async (e: React.FormEvent<HTMLFormElement>) => {
			e.preventDefault();
			if (newPassword.length < 6) {
				toast.error("A senha deve ter no mínimo 6 caracteres");
				return;
			}
			if (newPassword !== confirmPassword) {
				toast.error("As senhas não coincidem");
				return;
			}
			setSubmitting(true);
			try {
				const result = await changeCompanyUserPassword(targetUserId, {
					newPassword,
					confirmPassword,
				});
				if (result.success) {
					toast.success("Senha alterada com sucesso");
					handleOpenChange(false);
					onSuccess?.();
				} else {
					toast.error(result.error);
				}
			} catch {
				toast.error("Erro ao alterar senha");
			} finally {
				setSubmitting(false);
			}
		},
		[targetUserId, newPassword, confirmPassword, handleOpenChange, onSuccess],
	);

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			{trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
			<DialogContent className="max-w-md">
				<DialogHeader>
					<DialogTitle>Alterar senha</DialogTitle>
					<DialogDescription>
						Defina uma nova senha para {targetUserName}. Ela terá pelo menos 6
						caracteres.
					</DialogDescription>
				</DialogHeader>

				<form className="flex flex-col gap-4" onSubmit={handleSubmit}>
					<div className="space-y-2">
						<Label htmlFor="newPassword">Nova senha</Label>
						<div className="relative">
							<Input
								id="newPassword"
								type={showNew ? "text" : "password"}
								value={newPassword}
								onChange={(e) => setNewPassword(e.target.value)}
								disabled={submitting}
								placeholder="Mínimo 6 caracteres"
								minLength={6}
								required
							/>
							<button
								type="button"
								onClick={() => setShowNew(!showNew)}
								className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
								aria-label={showNew ? "Ocultar senha" : "Mostrar senha"}
							>
								{showNew ? (
									<RiEyeOffLine size={18} />
								) : (
									<RiEyeLine size={18} />
								)}
							</button>
						</div>
					</div>
					<div className="space-y-2">
						<Label htmlFor="confirmPassword">Confirmar senha</Label>
						<div className="relative">
							<Input
								id="confirmPassword"
								type={showConfirm ? "text" : "password"}
								value={confirmPassword}
								onChange={(e) => setConfirmPassword(e.target.value)}
								disabled={submitting}
								placeholder="Repita a senha"
								required
							/>
							<button
								type="button"
								onClick={() => setShowConfirm(!showConfirm)}
								className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
								aria-label={
									showConfirm ? "Ocultar senha" : "Mostrar senha"
								}
							>
								{showConfirm ? (
									<RiEyeOffLine size={18} />
								) : (
									<RiEyeLine size={18} />
								)}
							</button>
						</div>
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
						<Button type="submit" disabled={submitting}>
							{submitting ? (
								<RiLoader4Line className="size-4 animate-spin" />
							) : (
								"Alterar senha"
							)}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
