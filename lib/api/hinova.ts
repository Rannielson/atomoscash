/**
 * Cliente API para buscar veículos na Hinova (via proxy do backend .NET)
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5050";

export type HinovaVeiculoItem = {
	codigo_veiculo?: string;
	codigo_depreciacao?: string;
	placa?: string;
	chassi?: string;
	codigo_fipe?: string;
	valor_fipe?: string;
	valor_fixo?: string;
	valor_adesao?: string;
	participacao?: string;
	ano_fabricacao?: string;
	ano_modelo?: string;
	modelo?: string;
	marca?: string;
	nome?: string;
	cpf?: string;
	cidade?: string;
	estado?: string;
	codigo_voluntario?: string;
	nome_voluntario?: string;
	codigo_cooperativa?: string;
	data_contrato?: string;
	descricao_situacao?: string;
	[key: string]: unknown;
};

export async function buscarVeiculoHinova(
	tenantId: string,
	placaOuChassi: string,
	buscarPor?: "codigo" | "placa" | "chassi",
): Promise<HinovaVeiculoItem[]> {
	const params = new URLSearchParams({ placaOuChassi: placaOuChassi.trim() });
	if (buscarPor) params.set("buscarPor", buscarPor);

	const res = await fetch(
		`${API_BASE}/api/tenants/${tenantId}/hinova/veiculo/buscar?${params}`,
		{ headers: { Accept: "application/json" } },
	);

	if (!res.ok) {
		const err = await res.json().catch(() => ({ error: res.statusText }));
		throw new Error((err as { error?: string }).error ?? "Erro ao buscar veículo");
	}

	const data = (await res.json()) as HinovaVeiculoItem[];
	return Array.isArray(data) ? data : [];
}
