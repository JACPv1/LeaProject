using System.Net;
using PaymentsApi.Tests.Client;

namespace PaymentsApi.Tests.Tests;

public class ValidationTests : ApiTestBase
{
    public static TheoryData<string, object> InvalidBodies => new()
    {
        { "amount 0", new { amount = 0, currency = "USD", card = new { number = Cards.Approved } } },
        { "negative amount", new { amount = -1, currency = "USD", card = new { number = Cards.Approved } } },
        { "above max", new { amount = 1_000_001, currency = "USD", card = new { number = Cards.Approved } } },
        { "fractional", new { amount = 10.5, currency = "USD", card = new { number = Cards.Approved } } },
        { "amount as string", new { amount = "100", currency = "USD", card = new { number = Cards.Approved } } },
        { "unsupported currency", new { amount = 100, currency = "JPY", card = new { number = Cards.Approved } } },
        { "short card", new { amount = 100, currency = "USD", card = new { number = "4242" } } },
        { "missing card", new { amount = 100, currency = "USD" } },
    };

    [Theory]
    [MemberData(nameof(InvalidBodies))]
    public async Task InvalidBody_Returns400ValidationError(string scenario, object body)
    {
        var response = await Api.CreateRawAsync(body);
        Assert.True(response.StatusCode == HttpStatusCode.BadRequest, $"{scenario}: got {response.StatusCode}");
        Assert.Equal("validation_error", PaymentsClient.ErrorOf(response)!.Error.Code);
    }

    [Theory]
    [InlineData(1)]
    [InlineData(1_000_000)]
    public async Task BoundaryAmounts_AreAccepted(int amount)
    {
        var p = await Api.CreateAsync(PaymentBuilder.APayment(amount: amount));
        Assert.Equal(amount, p.Amount);
    }
}
