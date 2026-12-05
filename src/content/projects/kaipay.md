---
title: KaiPay
tagline: Event-driven simulated payment platform
date: Nov 2026
order: 1
stack: [Java, Spring Boot, PostgreSQL, Apache Kafka, Docker, React]
repo: https://github.com/KAIYI7/KaiPay
summary: A simulated payment platform built around a transactional outbox, crash-recoverable authorization and double-entry accounting.
cover: /projects/kaipay/payment-flow-compact.svg
coverWide: /projects/kaipay/payment-flow.svg
coverAlt: "Diagram of the KaiPay payment flow. The API writes a payment, or a capture or refund with its double-entry ledger journal, together with an outbox row in one PostgreSQL transaction. An outbox publisher claims due rows and publishes them to Kafka. The authorization consumer commits the result with a deduplication marker, and failed deliveries go to retry and dead-letter topics."
coverLabel: Payment flow
coverCaption: A payment, capture or refund and its outbox row commit in one PostgreSQL transaction, and a separate publisher then sends the event to Kafka.
gallery:
  - src: /projects/kaipay/dashboard.jpg
    alt: KaiPay merchant dashboard showing simulated balance, gross volume, fees, refunds and a list of recent payments with their statuses.
    label: Merchant dashboard
    caption: Simulated balance, gross volume, fees and refunds in MYR, above the merchant's recent payments and their statuses.
  - src: /projects/kaipay/outbox-stream.jpg
    alt: Outbox stream view listing payment events with their type, status, retry count and publish time.
    label: Outbox stream
    caption: Payment events published from PostgreSQL to Kafka, with each event's status, retry count and publish time.
  - src: /projects/kaipay/double-entry-ledger.jpg
    alt: Journal detail for a payment refund with three ledger lines whose debits and credits both total RM 40.00.
    label: Refund journal
    caption: Three ledger lines for one refund. Debits and credits both total RM 40.00.
  - src: /projects/kaipay/payment-details.jpg
    alt: KaiPay payment details page showing the payment's steps from created to captured, a partially refunded status, its idempotency key and optimistic lock version, and one RM 40.00 refund.
    label: Payment details
    caption: "A partially refunded payment: the steps it went through from created to captured, its idempotency key and lock version, and one RM 40.00 refund against RM 120.00."
  - src: /projects/kaipay/dead-letter-topic.jpg
    alt: KaiPay DLT Explorer listing one dead-lettered record with its payment ID, original topic and partition, offset and timestamp.
    label: Dead-letter topic
    caption: A delivery that ended on the dead-letter topic, with its original topic, partition and offset. The view has no replay action.
---

KaiPay is a simulated payment platform. It does not move real money. I built it to work through the problems that make payment backends hard: keeping the database and the message broker consistent, recovering from a crash mid-payment, and never refunding more than was captured.

## What I built

- **Transactional outbox.** Payment records and their event intents are written to PostgreSQL in one transaction. A publisher then sends the events to Apache Kafka with retries, giving at-least-once asynchronous delivery.
- **Crash-recoverable authorization.** Authorization moves through three committed database stages, and simulator outcomes are stored durably. Kafka retry topics and consumer deduplication let processing resume without repeating a decision that is already final.
- **Double-entry accounting.** Captures and refunds in MYR are recorded as journal entries in integer sen and validated to balance. Pessimistic row locking prevents over-refunding in the concurrent scenarios I tested.

## How I tested it

- Integration tests send concurrent partial refunds for one captured payment and check that the total refunded never goes above the captured amount, that the payment ends up fully refunded, and that every journal still balances.
- Consumer tests deliver the same Kafka record again after it has already been processed, as happens when a consumer stops before committing its offset. They check that the simulated bank is asked only once and the payment state does not change. A second test delivers the same event from two threads at once.
- The integration tests run against real PostgreSQL 16 and Kafka containers started by Testcontainers, not in-memory substitutes.
- A [GitHub Actions workflow](https://github.com/KAIYI7/KaiPay/actions/workflows/ci.yml) runs the backend tests, including the Testcontainers integration tests, and the frontend build and tests on every push and pull request to `master`.

## Design decisions

- **A transactional outbox rather than publishing to Kafka from the request.** Publishing before the database commit can send an event for a payment that is then rolled back, and publishing after it leaves a crash window with no record that an event was due. The cost is that an event can be published twice, so consumers must handle duplicates.
- **Retry topics rather than retrying on the main topic,** so later payments are not held up behind a failed one while it waits out its backoff. The cost is ordering: a retried event can be overtaken.
- **Journals and ledger entries in integer sen rather than a stored balance column,** so every capture and refund keeps its history and no amount is stored as a floating-point value.

## Where to look in the code

- [`OutboxEventPublisher.java`](https://github.com/KAIYI7/KaiPay/blob/master/backend/src/main/java/com/lky/kaipay/outbox/service/OutboxEventPublisher.java): publishes outbox rows to Kafka, with retry scheduling.
- [`PaymentEventOutboxRepository.java`](https://github.com/KAIYI7/KaiPay/blob/master/backend/src/main/java/com/lky/kaipay/outbox/repository/PaymentEventOutboxRepository.java): the `FOR UPDATE SKIP LOCKED` query that claims due rows.
- [`AuthorizationRecoveryService.java`](https://github.com/KAIYI7/KaiPay/blob/master/backend/src/main/java/com/lky/kaipay/payment/service/AuthorizationRecoveryService.java): the committed authorization stages and replay checks.
- [`RefundService.java`](https://github.com/KAIYI7/KaiPay/blob/master/backend/src/main/java/com/lky/kaipay/refund/service/RefundService.java): locks the payment, then checks the remaining refundable amount.
- [`LedgerFinancialInvariantsIntegrationTest.java`](https://github.com/KAIYI7/KaiPay/blob/master/backend/src/test/java/com/lky/kaipay/ledger/service/LedgerFinancialInvariantsIntegrationTest.java): balanced-journal and concurrent-refund tests.
