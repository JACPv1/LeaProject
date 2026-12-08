// Shared browser helpers for the demo UI. Token lives in sessionStorage so tests can
// authenticate via the API and inject it (no UI login per test).
const TOKEN_KEY = "dp_token";

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export async function signIn(clientId, clientSecret) {
  const res = await fetch("/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ grant_type: "client_credentials", client_id: clientId, client_secret: clientSecret }),
  });
  if (!res.ok) throw new Error("Invalid client credentials");
  const body = await res.json();
  sessionStorage.setItem(TOKEN_KEY, body.access_token);
}

export function signOut() {
  sessionStorage.removeItem(TOKEN_KEY);
}

export async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: { "content-type": "application/json", authorization: `Bearer ${getToken()}`, ...(options.headers || {}) },
  });
  const body = res.status === 204 ? null : await res.json();
  if (!res.ok) throw new Error(body?.error?.message || `HTTP ${res.status}`);
  return body;
}

export function formatMoney(amount, currency) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount / 100);
}

export function wireAuth(onReady) {
  const signInSection = document.getElementById("sign-in");
  const app = document.getElementById("app");
  const render = () => {
    const signedIn = Boolean(getToken());
    signInSection.hidden = signedIn;
    app.hidden = !signedIn;
    if (signedIn) onReady();
  };
  document.getElementById("sign-in-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const error = document.getElementById("sign-in-error");
    error.textContent = "";
    try {
      await signIn(document.getElementById("client-id").value, document.getElementById("client-secret").value);
      render();
    } catch (err) {
      error.textContent = err.message;
    }
  });
  document.getElementById("sign-out")?.addEventListener("click", () => {
    signOut();
    render();
  });
  render();
}
