# C# API tests (xUnit + RestSharp)

```bash
npm run start:app &                        # from the repo root
dotnet test csharp-api-tests/PaymentsApi.Tests
dotnet test csharp-api-tests/PaymentsApi.Tests --filter Category=Smoke
BASE_URL=http://localhost:4000 dotnet test csharp-api-tests/PaymentsApi.Tests
```

- `Client/PaymentsClient.cs`: RestSharp wrapper. Raw methods return `RestResponse` for negative tests; typed helpers assert success.
- `Tests/ApiTestBase.cs`: `IAsyncLifetime` gives each test its own tenant, so tests run in parallel safely.
- Traits: `Smoke`, `BugCatcher`, `Security`. Run `BUG_MODE=double-capture,refund-overflow` on the app to see `BugCatcher` tests fail.
