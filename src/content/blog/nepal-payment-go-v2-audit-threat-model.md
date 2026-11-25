---
title: 'I Audited My Own Payment SDK. It Accepted Forged Callbacks.'
slug: 'nepal-payment-go-v2-audit-threat-model'
description: 'I audited nepal-payment-go and found that v1 accepted forged callbacks. The v2 fixes, the threat model, what I tested live, and the design that came next.'
date: '2026-11-25'
published: true
tags: ['go', 'payments', 'nepal', 'security', 'sdk', 'open-source']
series: 'system-design'
project: 'nepal-payment-go'
---

In January I wrote about [nepal-payment-go](/blog/building-nepal-payment-sdk-go), my Go SDK for eSewa, Khalti, ConnectIPS and FonePay. This month I did a full audit of that code. [PR #1](https://github.com/VoidArchive/nepal-payment-go/pull/1) lists what the audit found. Some of the problems let a person fake a successful payment.

I fixed the problems. The fixes changed the API, so the SDK is now v2. Then I asked a larger question: what does a Nepali developer need after the SDK?

## What the SDK is

The SDK puts the four gateways behind one `Provider` interface. The interface has two calls, `InitiatePayment` and `VerifyPayment`. The library code imports only the Go standard library. All amounts are in paisa, so Rs 100 is `10000`.

The v2 call that verifies a payment is the same for each gateway.

```go
result, err := provider.VerifyPayment(ctx, &core.VerifyRequest{
    EncodedParams:   callbackParams,  // Query params from callback
    OriginalOrderID: "ORDER-123",     // Callback for a different order is rejected
    ExpectedAmount:  10000,           // In paisa; 0 skips the check
})

if err != nil {
    if errors.Is(err, core.ErrAmountMismatch) {
        // Handle amount tampering
    }
    if errors.Is(err, core.ErrSignatureMismatch) {
        // Handle signature failure
    }
    return
}

if result.Success {
    fmt.Printf("Payment complete! TxnID: %s", result.TransactionID)
}
```

## The threat model

The attacker in this model is the customer. The customer wants my server to mark an order as paid, and the customer does not want to pay. I found four ways to try that.

### Forged callbacks

A forged callback is one that the attacker wrote and the gateway never sent.

The eSewa callback is Base64 JSON. It has an HMAC-SHA256 signature and a `signed_field_names` list. The list tells the receiver which fields the signature covers. v1 used the list that came in the callback, so the attacker chose which fields were signed. The checkout form that my server sends to the browser has a signature too. A customer could copy that signature, send it back with `status: COMPLETE`, and `VerifyPayment` returned success.

v2 accepts only one fixed list: `transaction_code,status,total_amount,transaction_uuid,product_code,signed_field_names`. A callback with a different list fails. v2 also checks that the product code is mine.

FonePay was worse. The FonePay callback has a signature field called `DV`. v1 did the signature check only when `DV` was there. A callback with no `DV` passed, so `?PRN=x&P=true` was a paid order.

v2 requires `DV`. It is an HMAC-SHA512 over nine fields: PRN, PID, PS, RC, UID, BC, INI, P_AMT and R_AMT. v2 also checks the merchant code, and it reads success only from the signed `PS` field.

I ran the two forgeries against v1 and they worked. I ran them against v2 and v2 rejected them. I also took a real failed FonePay callback and changed `PS` to `true`. v2 rejected that too.

In ConnectIPS, v1 had a shortcut that trusted a `STATUS` value from the redirect. I deleted the shortcut. The token format was also wrong when I compared it with the NCHL specification. v2 signs an ordered field list with RSA-SHA256, as the NCHL documents tell you to.

### Replay

A real callback can also be an attack. The attacker pays for a cheap order and keeps the callback. Then the attacker sends that callback for an expensive order. The signature is correct, because the gateway made it.

v2 compares the order ID in the callback with the order that I expect (`OriginalOrderID`). It compares the amount with the amount that I expect (`ExpectedAmount`). The two values must come from my order record.

The Khalti redirect has my order ID in it, but the redirect is not signed, and the lookup reply has no order ID. So the first check cannot work there. v2.1.0 added `ProviderRef` for this. Khalti gives each payment an ID called `pidx`. I keep the `pidx` that `InitiatePayment` returned for the order. The SDK rejects a callback that has a different `pidx`.

The last replay case is the same callback twice, or a callback and a status check at the same moment. The `payments` package changes a status only once. The store does a compare-and-swap: it writes the new status only if the stored status did not change. So the order completes exactly once.

### The callback and the server-side lookup

The redirect goes through the customer's browser, so the customer controls it. How much proof I get depends on the gateway.

- The Khalti redirect has no signature at all. The SDK ignores its status and asks the Khalti lookup API with the `pidx`.
- ConnectIPS sends back only the transaction ID. The SDK calls the NCHL validation API.
- eSewa and FonePay sign the callback, so the SDK checks the signature. eSewa also has a status API, and the SDK uses it as a fallback.

The other half of this problem is the customer who pays and then closes the tab. No callback arrives, and my server thinks that nobody paid. v2.1.0 added `CheckStatus` for eSewa, Khalti and ConnectIPS. The `payments` package runs it in the background. The delay between checks starts at 1 minute and grows to 1 hour.

FonePay has no such lookup for web payments. A pending FonePay payment expires after 30 minutes.

eSewa has two statuses that are not final, `PENDING` and `AMBIGUOUS`. v2 never treats them as paid.

### Secrets

Secrets come from config or from environment variables. The file `.env.example` lists them.

The larger change is in ConnectIPS. The bank gives you a `.pfx` certificate file with a password. v1 read the PFX file, so the application had to hold the password. I removed PFX support and the password field. v2 takes a PEM key only, and the README shows the one command that converts the file:

```bash
openssl pkcs12 -in CREDITOR.pfx -nocerts -nodes -out creditor.pem
```

Then you run `chmod 600 creditor.pem`. The SDK has less code now and the application has no password. The change also removed the only dependency that was not in the standard library.

The demo also no longer uses `template.HTML` with values that come from a gateway.

## What I tested, and what I did not test

- eSewa: I made a real payment in the sandbox. The `COMPLETE` callback verifies. The new status check and the new payment ID also ran against the sandbox.
- FonePay: two real failed sandbox callbacks verify with the nine-field signature. A successful payment is not tested, because the sandbox bank pages returned 404.
- Khalti: I tested it in the sandbox on v1 only. The v2 paths are tested against local test servers.
- ConnectIPS: it never ran live. You need a registered business and a bank relationship to get credentials, and I have neither. I marked it experimental.

If you have ConnectIPS UAT credentials, [issue #3](https://github.com/VoidArchive/nepal-payment-go/issues/3) tells you how to help. One test payment will answer most of my questions.

One test sends callbacks and status checks at the same time and expects exactly one `changed`. CI runs `golangci-lint`, then the tests with the Go race detector. Go Report Card was retired, so the badge in the README is now the CI badge.

## The switch to v2

The fixes broke the API in four places:

- Amounts are in paisa for each gateway. v1 used rupees for eSewa and FonePay.
- I removed dead types and errors that had no use.
- I removed the PFX config from ConnectIPS.
- Verification needs the values that you expect. ConnectIPS gives an error if `ExpectedAmount` is 0.

I had to learn one Go rule here. A v2 tag needs `/v2` at the end of the module path:

```bash
go get github.com/voidarchive/nepal-payment-go/v2
```

The Go proxy also keeps a tag forever. A bad tag cannot be fixed, so I waited for the merge before I made the tag.

v2.0.0 is the hardening. v2.1.0 only adds: the `payments` package, `StatusChecker`, `ProviderRef` and a mock gateway. Nothing from v2.0.0 changed. The README has an upgrade guide from v1.

## The design after the SDK

I started from one question: what does a Nepali developer need to build a payment system? I did the research and put it in the repo as [payment-system-scope.md](https://github.com/VoidArchive/nepal-payment-go/blob/main/docs/research/payment-system-scope.md).

Almost every library that I found stops at "call the gateway". For web checkout, the four gateways in my SDK give you browser redirects only. The research found no server-to-server webhook in their documents. So the missing part is state: payment records, an order that completes exactly once, and a search for the payments that nobody came back for.

I made three decisions from that.

First, the SDK stays stateless and uses only the standard library. A `payments` layer sits on top of it. It has a small state machine (`pending`, `paid`, `failed`, `expired`, `refunded`), a `Store` interface and an in-memory store. It also has a test suite that each store must pass.

```go
// 1. Create the payment. Send the customer to p.Checkout.
p, err := svc.Create(ctx, payments.CreateParams{
    OrderID:  "ORDER-123",
    Provider: "esewa",
    Amount:   10000, // In paisa (NPR 100)
})

// 2. In your callback handler, give the query parameters to the service.
p, changed, err := svc.HandleCallback(ctx, id, callbackParams)
if changed && p.Status == payments.StatusPaid {
    // Complete the order. This block runs one time for each payment.
}

// 3. On a timer (for example, each minute), examine the payments that are not final.
changedPayments, err := svc.CheckDue(ctx)
```

Second, the HTTP server is a different repo, [nepal-checkout](https://github.com/VoidArchive/nepal-checkout). My first real users are two .NET projects at my company, and .NET cannot import Go. I am still building the server. It is not released. The plan is a self-hosted server for one merchant, with one API key, SQLite and one `checkout_url`. It will send signed webhooks, so the application gets what the gateways do not give it.

Third, I start with eSewa and Khalti, because their credentials are the easiest to get. There is also a mock gateway with three buttons: "Pay", "Fail" and "Pay, then close the tab". With it, you can build a checkout and you do not need a merchant account.

```go
import "github.com/voidarchive/nepal-payment-go/v2/providers/mock"

mockProvider, _ := mock.New(mock.Config{BaseURL: "http://localhost:8080/mockpay"})
http.Handle("/mockpay/", http.StripPrefix("/mockpay", mockProvider.Handler()))
```

I chose not to build some things yet: refunds, QR, more gateways, Postgres and multi-merchant support. Refunds are the easiest to explain: only Khalti has a refund API.

I know about one limit. A customer can start with one gateway, switch to a different gateway, and pay both. Then the order has two paid payments, and your application must refund one of them.

The code is on GitHub: [github.com/VoidArchive/nepal-payment-go](https://github.com/VoidArchive/nepal-payment-go).
