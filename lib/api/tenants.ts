/**
 * Cliente API para gestão de tenants (Super Admin)
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5050";

export type Tenant = {
	id: string;
	name: string;
	slug: string;
	isActive: boolean;
	createdAt: string;
	updatedAt?: string;
	settings?: string;
};

export type CreateTenantInput = {
	name: string;
	slug: string;
	isActive?: boolean;
	settings?: string;
};

export type UpdateTenantInput = CreateTenantInput;

async function fetchApi<T>(
	endpoint: string,
	options?: RequestInit,
): Promise<T> {
	const res = await fetch(`${API_BASE}${endpoint}`, {
		...options,
		headers: {
			"Content-Type": "application/json",
			...options?.headers,
		},
	});
	if (!res.ok) throw new Error(await res.text());
	return res.json();
}

export async function getTenants(): Promise<Tenant[]> {
	return fetchApi<Tenant[]>("/api/super-admin/tenants");
}

export async function getTenant(id: string): Promise<Tenant> {
	return fetchApi<Tenant>(`/api/super-admin/tenants/${id}`);
}

export async function createTenant(input: CreateTenantInput): Promise<Tenant> {
	return fetchApi<Tenant>("/api/super-admin/tenants", {
		method: "POST",
		body: JSON.stringify({
			...input,
			isActive: input.isActive ?? true,
		}),
	});
}

export async function updateTenant(
	id: string,
	input: UpdateTenantInput,
): Promise<Tenant> {
	return fetchApi<Tenant>(`/api/super-admin/tenants/${id}`, {
		method: "PUT",
		body: JSON.stringify(input),
	});
}
