import type { LancamentoFormState } from "@/lib/lancamentos/form-helpers";
import type { LancamentoItem, SelectOption } from "../../types";

export type FormState = LancamentoFormState;

export interface LancamentoDialogProps {
	mode: "create" | "update";
	trigger?: React.ReactNode;
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	pagadorOptions: SelectOption[];
	splitPagadorOptions: SelectOption[];
	defaultPagadorId?: string | null;
	contaOptions: SelectOption[];
	cartaoOptions: SelectOption[];
	chartOfAccountOptions: SelectOption[];
	chartOfAccountsTree?: import("@/lib/api/chart-of-accounts").ChartOfAccountTreeItem[];
	costCenterOptions?: SelectOption[];
	estabelecimentos: string[];
	lancamento?: LancamentoItem;
	defaultPeriod?: string;
	defaultCartaoId?: string | null;
	defaultPaymentMethod?: string | null;
	defaultPurchaseDate?: string | null;
	defaultName?: string | null;
	defaultAmount?: string | null;
	lockCartaoSelection?: boolean;
	lockPaymentMethod?: boolean;
	isImporting?: boolean;
	defaultTransactionType?: "Despesa" | "Receita";
	/** Force showing transaction type select even when defaultTransactionType is set */
	forceShowTransactionType?: boolean;
	/** Tenant/company ID para busca Hinova (obrigatório para sinistros) */
	tenantId?: string | null;
	/** Mapeamento codigo_cooperativa -> costCenterId (Integração ERP) */
	cooperativaCostCenterMap?: Record<string, string>;
	/** Called after successful create/update. Receives the action result. */
	onSuccess?: () => void;
	onBulkEditRequest?: (data: {
		id: string;
		name: string;
		chartOfAccountId: string | undefined;
		note: string;
		pagadorId: string | undefined;
		contaId: string | undefined;
		cartaoId: string | undefined;
		amount: number;
		dueDate: string | null;
		boletoPaymentDate: string | null;
	}) => void;
}

export interface BaseFieldSectionProps {
	formState: FormState;
	onFieldChange: <Key extends keyof FormState>(
		key: Key,
		value: FormState[Key],
	) => void;
}

export interface BasicFieldsSectionProps extends BaseFieldSectionProps {
	estabelecimentos: string[];
	isExpenseWizard?: boolean;
	expensePaymentStatus?: "paid" | "provisioned";
}

export interface ChartOfAccountSectionProps extends BaseFieldSectionProps {
	chartOfAccountOptions: SelectOption[];
	chartOfAccountsTree?: import("@/lib/api/chart-of-accounts").ChartOfAccountTreeItem[];
	isUpdateMode: boolean;
	hideTransactionType?: boolean;
}

export interface CostCenterSectionProps extends BaseFieldSectionProps {
	costCenterOptions: SelectOption[];
}

export interface PlacaSinistroSectionProps extends BaseFieldSectionProps {
	tenantId?: string | null;
	cooperativaCostCenterMap?: Record<string, string>;
}

export interface SplitAndSettlementSectionProps extends BaseFieldSectionProps {
	showSettledToggle: boolean;
}

export interface PagadorSectionProps extends BaseFieldSectionProps {
	pagadorOptions: SelectOption[];
	secondaryPagadorOptions: SelectOption[];
	totalAmount: number;
	/** Wizard despesa: exibe "Usuário Lançamento" em vez de "Pagador" */
	isExpenseWizard?: boolean;
}

export interface PaymentMethodSectionProps extends BaseFieldSectionProps {
	contaOptions: SelectOption[];
	cartaoOptions: SelectOption[];
	isUpdateMode: boolean;
	disablePaymentMethod: boolean;
	disableCartaoSelect: boolean;
}

export interface BoletoFieldsSectionProps extends BaseFieldSectionProps {
	showPaymentDate: boolean;
}

export interface ConditionSectionProps extends BaseFieldSectionProps {
	showInstallments: boolean;
	showRecurrence: boolean;
}

export type NoteSectionProps = BaseFieldSectionProps;
