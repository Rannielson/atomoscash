# Financeiro API (.NET 9)

Backend da aplicação ERP Financeiro SaaS.

## Estrutura

- **Financeiro.Domain** - Entidades (Tenant, ErpIntegration) e interfaces
- **Financeiro.Application** - Serviços (TenantService, ErpIntegrationService)
- **Financeiro.Infrastructure** - Repositórios em memória, HinovaErpClient
- **Financeiro.API** - Controllers REST

## Executar

```bash
cd backend
dotnet run --project src/Financeiro.API
```

A API sobe em `http://localhost:5050` (porta 5050 para evitar conflito com AirPlay no macOS).

## Endpoints

### Super Admin (tenants)
- `GET /api/super-admin/tenants` - Listar contas
- `GET /api/super-admin/tenants/{id}` - Detalhes
- `POST /api/super-admin/tenants` - Criar
- `PUT /api/super-admin/tenants/{id}` - Atualizar

### Integrações ERP
- `GET /api/tenants/{tenantId}/erp-integrations` - Listar
- `POST /api/tenants/{tenantId}/erp-integrations` - Criar
- `PUT /api/tenants/{tenantId}/erp-integrations/{id}` - Atualizar
- `DELETE /api/tenants/{tenantId}/erp-integrations/{id}` - Remover

## Configuração Frontend

Defina `NEXT_PUBLIC_API_URL=http://localhost:5050` no `.env` do frontend para apontar para esta API.
