/**
 * Cliente API para integrações ERP
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5050";

export type CooperativaCostCenterMap = Record<string, string>; // codigo_cooperativa -> costCenterId

export type ErpIntegration = {
	id: string;
	tenantId: string;
	provider: string;
	baseUrl: string;
	isActive: boolean;
	lastSyncAt?: string;
	createdAt: string;
	settings?: string;
};

export function parseCooperativaMap(settings?: string | null): CooperativaCostCenterMap {
	if (!settings) return {};
	try {
		const parsed = JSON.parse(settings) as { cooperativaCostCenterMap?: CooperativaCostCenterMap };
		return parsed?.cooperativaCostCenterMap ?? {};
	} catch {
		return {};
	}
}

export function stringifyCooperativaMap(map: CooperativaCostCenterMap): string {
	return JSON.stringify({ cooperativaCostCenterMap: map });
}

export type CreateErpIntegrationInput = {
	provider: string;
	baseUrl: string;
	bearerToken: string;
	isActive?: boolean;
	settings?: string;
};

export type UpdateErpIntegrationInput = {
	baseUrl: string;
	bearerToken: string;
	isActive: boolean;
	settings?: string;
};

function tenantPath(tenantId: string) {
	return `${API_BASE}/api/tenants/${tenantId}/erp-integrations`;
}

async function fetchApi<T>(
	endpoint: string,
	options?: RequestInit,
): Promise<T> {
	const res = await fetch(endpoint, {
		...options,
		headers: {
			"Content-Type": "application/json",
			...((options?.headers as Record<string, string>) ?? {}),
		},
	});
	if (!res.ok) throw new Error(await res.text());
	if (res.status === 204) return undefined as T;
	return res.json();
}

export async function getErpIntegrations(tenantId: string): Promise<ErpIntegration[]> {
	return fetchApi<ErpIntegration[]>(tenantPath(tenantId));
}

export async function getErpIntegration(
	tenantId: string,
	id: string,
): Promise<ErpIntegration> {
	return fetchApi<ErpIntegration>(`${tenantPath(tenantId)}/${id}`);
}

export async function createErpIntegration(
	tenantId: string,
	input: CreateErpIntegrationInput,
): Promise<ErpIntegration> {
	return fetchApi<ErpIntegration>(tenantPath(tenantId), {
		method: "POST",
		body: JSON.stringify({
			...input,
			isActive: input.isActive ?? true,
		}),
	});
}

export async function updateErpIntegration(
	tenantId: string,
	id: string,
	input: UpdateErpIntegrationInput,
): Promise<ErpIntegration> {
	return fetchApi<ErpIntegration>(`${tenantPath(tenantId)}/${id}`, {
		method: "PUT",
		body: JSON.stringify(input),
	});
}

export async function deleteErpIntegration(
	tenantId: string,
	id: string,
): Promise<void> {
	await fetchApi<void>(`${tenantPath(tenantId)}/${id}`, {
		method: "DELETE",
	});
}
