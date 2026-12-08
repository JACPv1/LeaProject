using System.Net;
using RestSharp;

namespace PaymentsApi.Tests.Client;

/// <summary>
/// RestSharp wrapper around the demo-payments API.
/// Raw methods return RestResponse for negative tests; typed helpers assert success for setup.
/// </summary>
public sealed class PaymentsClient : IDisposable
{
    public static readonly string BaseUrl = Environment.GetEnvironmentVariable("BASE_URL") ?? "http://localhost:3000";
    public static readonly string ClientSecret = Environment.GetEnvironmentVariable("CLIENT_SECRET") ?? "demo-secret";

    private readonly RestClient _client = new(new RestClientOptions(BaseUrl) { ThrowOnAnyError = false });
    private string? _token;

    public string ClientId { get; }

    public PaymentsClient(string? clientId = null)
    {
        ClientId = clientId ?? $"cs-{Guid.NewGuid():N}";
    }

    public async Task<RestResponse<TokenResponse>> RequestTokenAsync(string clientId, string secret, string grantType = "client_credentials")
    {
        var request = new RestRequest("/oauth/token", Method.Post)
            .AddJsonBody(new Dictionary<string, string>
            {
                ["grant_type"] = grantType,
                ["client_id"] = clientId,
                ["client_secret"] = secret,
            });
        return await _client.ExecuteAsync<TokenResponse>(request);
    }

    public async Task AuthenticateAsync()
    {
        var response = await RequestTokenAsync(ClientId, ClientSecret);
        EnsureStatus(response, HttpStatusCode.OK);
        _token = response.Data!.AccessToken;
    }

    private RestRequest Authorized(string resource, Method method)
    {
        var request = new RestRequest(resource, method);
        if (_token is not null) request.AddHeader("Authorization", $"Bearer {_token}");
        return request;
    }

    // ---- raw ----
    public Task<RestResponse<Payment>> CreateRawAsync(object body, string? idempotencyKey = null)
    {
        var request = Authorized("/payments", Method.Post).AddJsonBody(body);
        if (idempotencyKey is not null) request.AddHeader("Idempotency-Key", idempotencyKey);
        return _client.ExecuteAsync<Payment>(request);
    }

    public Task<RestResponse<Payment>> GetRawAsync(string id) =>
        _client.ExecuteAsync<Payment>(Authorized($"/payments/{id}", Method.Get));

    public Task<RestResponse<Payment>> CaptureRawAsync(string id) =>
        _client.ExecuteAsync<Payment>(Authorized($"/payments/{id}/capture", Method.Post));

    public Task<RestResponse<Payment>> RefundRawAsync(string id, int? amount = null)
    {
        var request = Authorized($"/payments/{id}/refund", Method.Post);
        request.AddJsonBody(amount is null ? new Dictionary<string, int>() : new Dictionary<string, int> { ["amount"] = amount.Value });
        return _client.ExecuteAsync<Payment>(request);
    }

    // ---- typed helpers ----
    public async Task<Payment> CreateAsync(CreatePaymentRequest body) =>
        EnsureStatus(await CreateRawAsync(body), HttpStatusCode.Created);

    public async Task<Payment> GetAsync(string id) => EnsureStatus(await GetRawAsync(id), HttpStatusCode.OK);

    public async Task<Payment> CaptureAsync(string id) => EnsureStatus(await CaptureRawAsync(id), HttpStatusCode.OK);

    public async Task<Payment> RefundAsync(string id, int? amount = null) =>
        EnsureStatus(await RefundRawAsync(id, amount), HttpStatusCode.OK);

    public async Task<List<Payment>> ListAsync(string? status = null)
    {
        var request = Authorized("/payments", Method.Get);
        if (status is not null) request.AddQueryParameter("status", status);
        return EnsureStatus(await _client.ExecuteAsync<PaymentList>(request), HttpStatusCode.OK).Data;
    }

    // ---- test hooks ----
    public async Task<Payment> SeedAsync(string state, int amount = 5000)
    {
        var request = Authorized("/test/seed", Method.Post).AddJsonBody(new { state, amount });
        return EnsureStatus(await _client.ExecuteAsync<Payment>(request), HttpStatusCode.Created);
    }

    public async Task<List<WebhookEvent>> WebhooksAsync(string paymentId)
    {
        var request = Authorized("/test/webhooks", Method.Get).AddQueryParameter("paymentId", paymentId);
        return EnsureStatus(await _client.ExecuteAsync<WebhookList>(request), HttpStatusCode.OK).Data;
    }

    public static T EnsureStatus<T>(RestResponse<T> response, HttpStatusCode expected)
    {
        // Put the body in the failure message: "expected Created, got Conflict {...}".
        Assert.True(response.StatusCode == expected,
            $"{response.Request.Method} {response.ResponseUri}: expected {expected}, got {response.StatusCode} {response.Content}");
        return response.Data!;
    }

    public static ApiError? ErrorOf(RestResponse response) =>
        response.Content is null
            ? null
            : System.Text.Json.JsonSerializer.Deserialize<ApiError>(response.Content, new System.Text.Json.JsonSerializerOptions(System.Text.Json.JsonSerializerDefaults.Web));

    public static string? Header(RestResponse response, string name) =>
        response.Headers?.FirstOrDefault(h => string.Equals(h.Name, name, StringComparison.OrdinalIgnoreCase))?.Value?.ToString();

    public void Dispose() => _client.Dispose();
}
