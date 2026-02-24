/**
 * Dados mockados para integrações ERP
 */

import type { ErpIntegration } from "@/lib/api/erp-integrations";

export const mockErpIntegrations: ErpIntegration[] = [
	{
		id: "erp-001",
		tenantId: "tenant-001",
		provider: "Hinova",
		baseUrl: "https://api.hinova.example.com/v1",
		isActive: true,
		lastSyncAt: "2025-02-19T12:00:00Z",
		createdAt: "2025-02-01T10:00:00Z",
	},
];
