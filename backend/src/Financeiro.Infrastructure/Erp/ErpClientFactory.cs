using Financeiro.Domain.Entities;
using Financeiro.Domain.Interfaces;

namespace Financeiro.Infrastructure.Erp;

public class ErpClientFactory
{
    public static IErpClient Create(ErpIntegration integration)
    {
        return integration.Provider switch
        {
            ErpProvider.Hinova => new HinovaErpClient(integration.BaseUrl, integration.BearerToken),
            _ => throw new NotSupportedException($"ERP provider {integration.Provider} not supported")
        };
    }
}
