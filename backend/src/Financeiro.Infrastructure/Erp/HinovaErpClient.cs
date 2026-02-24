using System.Net.Http.Headers;
using System.Text.Json;
using Financeiro.Domain.Interfaces;

namespace Financeiro.Infrastructure.Erp;

public class HinovaErpClient : IErpClient
{
    private readonly HttpClient _httpClient;
    private readonly string _baseUrl;
    private readonly string _bearerToken;

    public HinovaErpClient(string baseUrl, string bearerToken)
    {
        _baseUrl = baseUrl.TrimEnd('/');
        _bearerToken = bearerToken;
        _httpClient = new HttpClient();
        _httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _bearerToken);
    }

    public async Task<T?> GetAsync<T>(string endpoint, CancellationToken ct = default) where T : class
    {
        var url = endpoint.StartsWith("http") ? endpoint : $"{_baseUrl}/{endpoint.TrimStart('/')}";
        var response = await _httpClient.GetAsync(url, ct);
        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadAsStringAsync(ct);
        return JsonSerializer.Deserialize<T>(json);
    }
}
