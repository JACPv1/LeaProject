"""Knowledge base for the assistant: the docs of the demo-payments API in this repo.

Keeping the KB tied to the real system under test means the evals check facts you can verify.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class Doc:
    id: str
    title: str
    text: str


DOCS: list[Doc] = [
    Doc(
        "auth",
        "Authentication",
        "The API uses the OAuth2 client credentials grant. POST /oauth/token with grant_type "
        "client_credentials, a client_id and a client_secret. The response contains a Bearer "
        "access_token that expires after 900 seconds by default. Send it in the Authorization header.",
    ),
    Doc(
        "create-payment",
        "Creating a payment",
        "POST /payments with an amount in minor units (cents), a currency and a card number. "
        "Supported currencies are USD, EUR and GBP. The amount must be an integer, minimum 1 and maximum 1000000. "
        "A successful card creates a payment in the authorized status. A declined card creates a payment "
        "in the failed status with failureReason card_declined.",
    ),
    Doc(
        "lifecycle",
        "Payment lifecycle",
        "A payment moves from authorized to captured when you POST /payments/{id}/capture. Only "
        "authorized payments can be captured. Capturing twice returns 409 invalid_transition. "
        "Refunds are allowed only for captured or partially_refunded payments.",
    ),
    Doc(
        "refunds",
        "Refunds",
        "POST /payments/{id}/refund refunds the full remaining amount, or a partial amount if you send "
        "an amount. A partial refund sets the status to partially_refunded. When the refunded total "
        "equals the payment amount the status becomes refunded. Refunding more than the remaining "
        "amount returns 422 refund_exceeds_captured.",
    ),
    Doc(
        "idempotency",
        "Idempotency",
        "Send an Idempotency-Key header on POST /payments to retry safely. A retry with the same key "
        "and body returns the original payment with status 200 and the header idempotent-replayed: true. "
        "Reusing a key with a different body returns 422 idempotency_mismatch.",
    ),
    Doc(
        "webhooks",
        "Webhooks",
        "Every state change emits a webhook event such as payment.authorized, payment.captured, "
        "payment.partially_refunded, payment.refunded or payment.failed. Each event has a unique id and "
        "a snapshot of the payment. Rejected transitions emit no event.",
    ),
]

DOCS_BY_ID = {d.id: d for d in DOCS}
