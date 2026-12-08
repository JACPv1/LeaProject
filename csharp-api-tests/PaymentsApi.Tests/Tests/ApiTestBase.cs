using PaymentsApi.Tests.Client;

namespace PaymentsApi.Tests.Tests;

/// <summary>
/// xUnit creates a new class instance per test, so each test gets its own tenant (client id):
/// tests can run in parallel without seeing each other's data.
/// </summary>
public abstract class ApiTestBase : IAsyncLifetime
{
    protected PaymentsClient Api { get; } = new();

    public Task InitializeAsync() => Api.AuthenticateAsync();

    public Task DisposeAsync()
    {
        Api.Dispose();
        return Task.CompletedTask;
    }
}
