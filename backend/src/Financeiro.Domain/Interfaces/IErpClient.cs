namespace Financeiro.Domain.Interfaces;

public interface IErpClient
{
    Task<T?> GetAsync<T>(string endpoint, CancellationToken ct = default) where T : class;
}
