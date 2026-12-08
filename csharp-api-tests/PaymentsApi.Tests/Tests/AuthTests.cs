using System.Net;
using PaymentsApi.Tests.Client;

namespace PaymentsApi.Tests.Tests;

[Trait("Category", "Smoke")]
public class AuthTests
{
    [Fact]
    public async Task ValidCredentials_ReturnBearerToken()
    {
        using var api = new PaymentsClient();
        var response = await api.RequestTokenAsync(api.ClientId, PaymentsClient.ClientSecret);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Bearer", response.Data!.TokenType);
        Assert.Matches("^[a-f0-9]{48}$", response.Data.AccessToken);
        Assert.True(response.Data.ExpiresIn > 0);
    }

    [Fact]
    public async Task WrongSecret_Returns401InvalidClient()
    {
        using var api = new PaymentsClient();
        var response = await api.RequestTokenAsync(api.ClientId, "wrong");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("invalid_client", PaymentsClient.ErrorOf(response)!.Error.Code);
    }

    [Fact]
    public async Task UnsupportedGrant_Returns400()
    {
        using var api = new PaymentsClient();
        var response = await api.RequestTokenAsync(api.ClientId, PaymentsClient.ClientSecret, grantType: "password");
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task NoToken_PaymentsReturns401()
    {
        using var api = new PaymentsClient(); // never authenticated
        var response = await api.GetRawAsync("pay_anything");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
