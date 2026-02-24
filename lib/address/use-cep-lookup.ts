"use client";

import { useCallback, useState } from "react";
import { fetchAddressByCep } from "./cep-lookup";
import type { AddressFromCep } from "./cep-lookup";

type UseCepLookupResult = {
	address: AddressFromCep | null;
	loading: boolean;
	error: string | null;
	lookup: (cep: string) => Promise<AddressFromCep | null>;
	reset: () => void;
};

/**
 * Hook para busca de CEP via ViaCEP
 * Usado em formulários de empresa e usuário
 */
export function useCepLookup(): UseCepLookupResult {
	const [address, setAddress] = useState<AddressFromCep | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const lookup = useCallback(async (cep: string) => {
		setError(null);
		setAddress(null);

		const cleaned = cep.replace(/\D/g, "");
		if (cleaned.length !== 8) {
			setError("CEP deve ter 8 dígitos");
			return null;
		}

		setLoading(true);
		try {
			const result = await fetchAddressByCep(cep);
			if (result) {
				setAddress(result);
				return result;
			}
			setError("CEP não encontrado");
			return null;
		} catch {
			setError("Erro ao buscar CEP");
			return null;
		} finally {
			setLoading(false);
		}
	}, []);

	const reset = useCallback(() => {
		setAddress(null);
		setError(null);
	}, []);

	return { address, loading, error, lookup, reset };
}
