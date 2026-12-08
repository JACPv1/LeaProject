using System.Text.Json.Serialization;

namespace PaymentsApi.Tests.Client;

public record Card(string Number);

public record CreatePaymentRequest(int Amount, string Currency, Card Card, string? Description = null);

public record Payment(
    string Id,
    string ClientId,
    int Amount,
    string Currency,
    string Description,
    string Status,
    int RefundedAmount,
    string CardLast4,
    string? FailureReason);

public record PaymentList(List<Payment> Data);

public record ApiErrorBody(string Code, string Message);

public record ApiError(ApiErrorBody Error);

public record TokenResponse(
    [property: JsonPropertyName("access_token")] string AccessToken,
    [property: JsonPropertyName("token_type")] string TokenType,
    [property: JsonPropertyName("expires_in")] int ExpiresIn);

public record WebhookEvent(string Id, string Type, string PaymentId, Payment Data);

public record WebhookList(List<WebhookEvent> Data);

public static class Cards
{
    public const string Approved = "4242424242424242";
    public const string Declined = "4000000000000002";
}

/// <summary>Test data builder: defaults for everything, override only what the test is about.</summary>
public static class PaymentBuilder
{
    public static CreatePaymentRequest APayment(int amount = 2500, string currency = "USD", string card = Cards.Approved) =>
        new(amount, currency, new Card(card), "C# API test payment");
}
