/**
 * ViaCEP API response type
 */
export type ViaCepResponse = {
	cep: string;
	logradouro: string;
	complemento: string;
	bairro: string;
	localidade: string;
	uf: string;
	erro?: boolean;
};

export type AddressFromCep = {
	street: string;
	neighborhood: string;
	city: string;
	state: string;
};

/**
 * Busca endereço pelo CEP via ViaCEP
 * @param cep - CEP no formato "12345678" ou "12345-678"
 * @returns Dados do endereço ou null se não encontrado
 */
export async function fetchAddressByCep(
	cep: string,
): Promise<AddressFromCep | null> {
	const cleaned = cep.replace(/\D/g, "");
	if (cleaned.length !== 8) return null;

	try {
		const res = await fetch(
			`https://viacep.com.br/ws/${cleaned}/json/`,
			{ cache: "no-store" },
		);
		if (!res.ok) return null;

		const data = (await res.json()) as ViaCepResponse;
		if (data.erro) return null;

		return {
			street: data.logradouro ?? "",
			neighborhood: data.bairro ?? "",
			city: data.localidade ?? "",
			state: data.uf ?? "",
		};
	} catch {
		return null;
	}
}
