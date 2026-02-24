/**
 * Dados mockados para Super Admin (tenants)
 */

import type { Tenant } from "@/lib/api/tenants";

export const mockTenants: Tenant[] = [
	{
		id: "tenant-001",
		name: "Associação Proteção Veicular ABC",
		slug: "apv-abc",
		isActive: true,
		createdAt: "2025-01-15T10:00:00Z",
		updatedAt: "2025-02-01T14:30:00Z",
	},
	{
		id: "tenant-002",
		name: "Clube Automotivo XYZ",
		slug: "clube-xyz",
		isActive: true,
		createdAt: "2025-02-01T08:00:00Z",
	},
];
