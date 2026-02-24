"use client";

import Image from "next/image";
import {
	useCallback,
	useEffect,
	useMemo,
	useState,
} from "react";
import { toast } from "sonner";
import { RiLoader4Line } from "@remixicon/react";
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
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useControlledState } from "@/hooks/use-controlled-state";
import { useFormState } from "@/hooks/use-form-state";
import {
	COMPANY_USER_ROLE_LABEL,
	type CompanyUserRole,
} from "@/lib/auth/constants";
import {
	createCompanyUser,
	type CreateCompanyUserInput,
} from "@/lib/actions/company-users";
import { useCepLookup } from "@/lib/address";
import {
	DEFAULT_PAGADOR_AVATAR,
} from "@/lib/pagadores/constants";
import { getAvatarSrc } from "@/lib/pagadores/utils";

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
	avatarUrl: undefined,
};

interface CompanyUserDialogProps {
	trigger?: React.ReactNode;
	avatarOptions: string[];
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	onSuccess?: () => void;
}

export function CompanyUserDialog({
	trigger,
	avatarOptions,
	open,
	onOpenChange,
	onSuccess,
}: CompanyUserDialogProps) {
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [createdPassword, setCreatedPassword] = useState<string | null>(null);

	const [dialogOpen, setDialogOpen] = useControlledState(
		open,
		false,
		onOpenChange,
	);

	const initialState = useMemo(
		() => ({
			...emptyForm,
			avatarUrl: avatarOptions[0] ?? DEFAULT_PAGADOR_AVATAR,
		}),
		[avatarOptions],
	);

	const { formState, updateField, setFormState } =
		useFormState<CreateCompanyUserInput & { avatarUrl?: string }>(initialState);

	const {
		address,
		loading: cepLoading,
		error: cepError,
		lookup: lookupCep,
		reset: resetCep,
	} = useCepLookup();

	const availableAvatars = useMemo(() => {
		const set = new Set<string>();
		avatarOptions.forEach((avatar) => set.add(avatar));
		set.add(initialState.avatarUrl ?? DEFAULT_PAGADOR_AVATAR);
		set.add(DEFAULT_PAGADOR_AVATAR);
		return Array.from(set).sort((a, b) =>
			a.localeCompare(b, "pt-BR", { sensitivity: "base" }),
		);
	}, [avatarOptions, initialState.avatarUrl]);

	useEffect(() => {
		if (address) {
			setFormState((p) => ({
				...p,
				street: address.street || p.street,
				neighborhood: address.neighborhood || p.neighborhood,
				city: address.city || p.city,
				state: address.state || p.state,
			}));
		}
	}, [address, setFormState]);

	useEffect(() => {
		if (dialogOpen) {
			setFormState(initialState);
			setErrorMessage(null);
			setCreatedPassword(null);
			resetCep();
		}
	}, [dialogOpen, initialState, setFormState, resetCep]);

	const handleCepBlur = useCallback(() => {
		if (formState.zipCode.replace(/\D/g, "").length === 8) {
			lookupCep(formState.zipCode);
		}
	}, [formState.zipCode, lookupCep]);

	const handleSubmit = useCallback(
		async (e: React.FormEvent<HTMLFormElement>) => {
			e.preventDefault();
			setErrorMessage(null);
			setSubmitting(true);

			try {
				const { avatarUrl, ...rest } = formState;
				const payload: CreateCompanyUserInput = {
					...rest,
					avatarUrl: avatarUrl ?? undefined,
				};

				const result = await createCompanyUser(payload);

				if (result.success) {
					setCreatedPassword(result.tempPassword ?? null);
					await onSuccess?.();
					toast.success(
						result.tempPassword
							? "Usuário criado! Senha temporária exibida abaixo."
							: "Usuário adicionado à empresa",
					);
					if (!result.tempPassword) {
						setDialogOpen(false);
					}
				} else {
					setErrorMessage(result.error);
					toast.error(result.error);
				}
			} catch {
				toast.error("Erro ao criar usuário");
			} finally {
				setSubmitting(false);
			}
		},
		[formState, onSuccess, setDialogOpen],
	);

	return (
		<Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
			{trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
			<DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl px-6 py-5 sm:px-8 sm:py-6">
				<DialogHeader>
					<DialogTitle>Novo usuário</DialogTitle>
					<DialogDescription>
						Selecione um avatar e preencha os dados para criar um novo usuário no sistema.
					</DialogDescription>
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
					<form className="flex flex-col gap-6" onSubmit={handleSubmit}>
						{/* Avatar picker - estilo PagadorDialog */}
						<fieldset className="flex flex-col gap-2">
							<Label>Avatar</Label>
							<div className="flex flex-wrap gap-3">
								{availableAvatars.map((avatar) => {
									const isSelected = avatar === (formState.avatarUrl ?? initialState.avatarUrl);
									return (
										<button
											type="button"
											key={avatar}
											onClick={() => updateField("avatarUrl", avatar)}
											className="group relative flex items-center justify-center rounded-full p-0.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 data-[selected=true]:ring-2 data-[selected=true]:ring-primary"
											data-selected={isSelected}
											aria-pressed={isSelected}
										>
											<Image
												src={getAvatarSrc(avatar)}
												alt={`Avatar ${avatar}`}
												width={40}
												height={40}
												className="size-12 rounded-full object-cover hover:scale-110 transition-transform duration-200"
											/>
										</button>
									);
								})}
							</div>
						</fieldset>

						{/* Dados básicos */}
						<fieldset className="flex flex-col gap-3">
							<div className="grid gap-4 sm:grid-cols-2">
								<div className="sm:col-span-2">
									<Label htmlFor="fullName">Nome completo</Label>
									<Input
										id="fullName"
										value={formState.fullName}
										onChange={(e) => updateField("fullName", e.target.value)}
										required
										placeholder="Ex.: João Silva"
									/>
								</div>
								<div>
									<Label htmlFor="email">E-mail</Label>
									<Input
										id="email"
										type="email"
										value={formState.email}
										onChange={(e) => updateField("email", e.target.value)}
										required
										placeholder="Ex.: joao@email.com"
									/>
								</div>
								<div>
									<Label htmlFor="phone">Telefone</Label>
									<Input
										id="phone"
										value={formState.phone ?? ""}
										onChange={(e) => updateField("phone", e.target.value)}
										placeholder="Ex.: (11) 99999-9999"
									/>
								</div>
								<div>
									<Label htmlFor="cpf">CPF</Label>
									<Input
										id="cpf"
										value={formState.cpf}
										onChange={(e) =>
											updateField("cpf", formatCpf(e.target.value))
										}
										required
										maxLength={14}
									/>
								</div>
								<div>
									<Label htmlFor="rg">RG</Label>
									<Input
										id="rg"
										value={formState.rg ?? ""}
										onChange={(e) => updateField("rg", e.target.value)}
									/>
								</div>
								<div>
									<Label htmlFor="role">Perfil</Label>
									<Select
										value={formState.role}
										onValueChange={(v) => updateField("role", v as CompanyUserRole)}
									>
										<SelectTrigger id="role" className="w-full">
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
								<div className="flex items-center gap-2 sm:col-span-2">
									<Switch
										id="isActive"
										checked={formState.isActive ?? true}
										onCheckedChange={(v) => updateField("isActive", v)}
									/>
									<Label htmlFor="isActive">Ativo</Label>
								</div>
							</div>
						</fieldset>

						{/* Endereço */}
						<fieldset className="flex flex-col gap-3 border-t pt-4">
							<h4 className="mb-2 font-medium">Endereço</h4>
							<div className="grid gap-4 sm:grid-cols-2">
								<div>
									<Label htmlFor="zipCode">CEP</Label>
									<Input
										id="zipCode"
										value={formState.zipCode}
										onChange={(e) =>
											updateField("zipCode", formatCep(e.target.value))
										}
										onBlur={handleCepBlur}
										required
										placeholder="00000-000"
									/>
									{cepLoading && (
										<p className="mt-1 text-xs text-muted-foreground">Buscando...</p>
									)}
									{cepError && (
										<p className="mt-1 text-xs text-destructive">{cepError}</p>
									)}
								</div>
								<div>
									<Label htmlFor="street">Logradouro</Label>
									<Input
										id="street"
										value={formState.street}
										onChange={(e) => updateField("street", e.target.value)}
										required
									/>
								</div>
								<div>
									<Label htmlFor="number">Número</Label>
									<Input
										id="number"
										value={formState.number}
										onChange={(e) => updateField("number", e.target.value)}
										required
									/>
								</div>
								<div>
									<Label htmlFor="complement">Complemento</Label>
									<Input
										id="complement"
										value={formState.complement ?? ""}
										onChange={(e) => updateField("complement", e.target.value)}
									/>
								</div>
								<div>
									<Label htmlFor="neighborhood">Bairro</Label>
									<Input
										id="neighborhood"
										value={formState.neighborhood}
										onChange={(e) => updateField("neighborhood", e.target.value)}
										required
									/>
								</div>
								<div>
									<Label htmlFor="city">Cidade</Label>
									<Input
										id="city"
										value={formState.city}
										onChange={(e) => updateField("city", e.target.value)}
										required
									/>
								</div>
								<div>
									<Label htmlFor="state">UF</Label>
									<Input
										id="state"
										value={formState.state}
										onChange={(e) =>
											updateField("state", e.target.value.toUpperCase().slice(0, 2))
										}
										required
										maxLength={2}
										placeholder="SP"
									/>
								</div>
							</div>
						</fieldset>

						{errorMessage ? (
							<p className="text-sm text-destructive">{errorMessage}</p>
						) : null}

						<DialogFooter className="gap-3">
							<Button
								type="button"
								variant="outline"
								onClick={() => setDialogOpen(false)}
								disabled={submitting}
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
						</DialogFooter>
					</form>
				)}

				{createdPassword && (
					<DialogFooter>
						<Button type="button" onClick={() => setDialogOpen(false)}>
							Fechar
						</Button>
					</DialogFooter>
				)}
			</DialogContent>
		</Dialog>
	);
}
