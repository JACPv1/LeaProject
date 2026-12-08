using System.Net;
using PaymentsApi.Tests.Client;
using static PaymentsApi.Tests.Client.PaymentBuilder;

namespace PaymentsApi.Tests.Tests;

public class IdempotencyAndIsolationTests : ApiTestBase
{
    [Fact]
    public async Task RetryWithSameKey_ReturnsOriginalPayment()
    {
        var key = Guid.NewGuid().ToString();
        var first = await Api.CreateRawAsync(APayment(), key);
        var retry = await Api.CreateRawAsync(APayment(), key);

        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        Assert.Equal(HttpStatusCode.OK, retry.StatusCode);
        Assert.Equal("true", PaymentsClient.Header(retry, "idempotent-replayed"));
        Assert.Equal(first.Data!.Id, retry.Data!.Id);
        Assert.Single(await Api.ListAsync());
    }

    [Fact]
    public async Task ConcurrentRequestsWithSameKey_CreateOnePayment()
    {
        var key = Guid.NewGuid().ToString();
        var responses = await Task.WhenAll(Enumerable.Range(0, 5).Select(_ => Api.CreateRawAsync(APayment(), key)));
        Assert.Single(responses.Select(r => r.Data!.Id).Distinct());
    }

    [Fact]
    public async Task SameKeyDifferentBody_Returns422()
    {
        var key = Guid.NewGuid().ToString();
        await Api.CreateRawAsync(APayment(amount: 100), key);
        var response = await Api.CreateRawAsync(APayment(amount: 200), key);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
    }

    [Fact]
    [Trait("Category", "Security")]
    public async Task OtherTenant_CannotReadOrCaptureMyPayment()
    {
        var mine = await Api.SeedAsync("authorized");
        using var intruder = new PaymentsClient();
        await intruder.AuthenticateAsync();

        Assert.Equal(HttpStatusCode.NotFound, (await intruder.GetRawAsync(mine.Id)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await intruder.CaptureRawAsync(mine.Id)).StatusCode);
        Assert.Empty(await intruder.ListAsync());
        Assert.Equal("authorized", (await Api.GetAsync(mine.Id)).Status);
    }
}
