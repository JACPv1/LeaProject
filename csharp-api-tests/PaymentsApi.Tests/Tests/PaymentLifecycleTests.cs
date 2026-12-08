using System.Net;
using PaymentsApi.Tests.Client;
using static PaymentsApi.Tests.Client.PaymentBuilder;

namespace PaymentsApi.Tests.Tests;

public class PaymentLifecycleTests : ApiTestBase
{
    [Fact]
    [Trait("Category", "Smoke")]
    public async Task AuthorizeCaptureRefund_HappyPath()
    {
        var created = await Api.CreateAsync(APayment(amount: 4200));
        Assert.Equal("authorized", created.Status);
        Assert.Equal("4242", created.CardLast4);

        Assert.Equal("captured", (await Api.CaptureAsync(created.Id)).Status);

        var refunded = await Api.RefundAsync(created.Id);
        Assert.Equal("refunded", refunded.Status);
        Assert.Equal(4200, refunded.RefundedAmount);

        var fetched = await Api.GetAsync(created.Id);
        Assert.Equal(refunded, fetched); // records compare by value: read-after-write consistency
    }

    [Fact]
    public async Task PartialRefunds_AccumulateUntilFullyRefunded()
    {
        var p = await Api.SeedAsync("captured", 1000);
        var partial = await Api.RefundAsync(p.Id, 300);
        Assert.Equal(("partially_refunded", 300), (partial.Status, partial.RefundedAmount));

        var full = await Api.RefundAsync(p.Id, 700);
        Assert.Equal(("refunded", 1000), (full.Status, full.RefundedAmount));
    }

    [Fact]
    public async Task DeclinedCard_CreatesFailedPayment()
    {
        var p = await Api.CreateAsync(APayment(card: Cards.Declined));
        Assert.Equal("failed", p.Status);
        Assert.Equal("card_declined", p.FailureReason);
    }

    [Theory]
    [Trait("Category", "BugCatcher")]
    [InlineData("failed", "capture")]
    [InlineData("captured", "capture")]
    [InlineData("refunded", "capture")]
    [InlineData("authorized", "refund")]
    [InlineData("failed", "refund")]
    [InlineData("refunded", "refund")]
    public async Task InvalidTransition_Returns409AndKeepsState(string from, string action)
    {
        var p = await Api.SeedAsync(from);
        var response = action == "capture" ? await Api.CaptureRawAsync(p.Id) : await Api.RefundRawAsync(p.Id);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("invalid_transition", PaymentsClient.ErrorOf(response)!.Error.Code);
        Assert.Equal(from, (await Api.GetAsync(p.Id)).Status);
    }

    [Fact]
    [Trait("Category", "BugCatcher")]
    public async Task RefundAboveRemaining_Returns422()
    {
        var p = await Api.SeedAsync("captured", 1000);
        var response = await Api.RefundRawAsync(p.Id, 1001);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.Equal(0, (await Api.GetAsync(p.Id)).RefundedAmount);
    }

    [Fact]
    public async Task Webhooks_AreEmittedInOrder()
    {
        var p = await Api.CreateAsync(APayment(amount: 1000));
        await Api.CaptureAsync(p.Id);
        await Api.RefundAsync(p.Id);

        var types = (await Api.WebhooksAsync(p.Id)).Select(e => e.Type);
        Assert.Equal(new[] { "payment.authorized", "payment.captured", "payment.refunded" }, types);
    }
}
