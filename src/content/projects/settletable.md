---
title: SettleTable
tagline: Self-hosted dining expense and settlement app
date: Oct 2026
order: 2
stack: [Python, SQLite, RapidOCR (ONNX Runtime), JavaScript, Docker, Cloudflare Tunnel]
repo: https://github.com/KAIYI7/settle-table
summary: Splits a restaurant bill to the exact cent across shared items, taxes, service charges and discounts, with receipt OCR and shared editing.
cover: /projects/settletable/portion-allocation.jpg
coverAlt: SettleTable item allocation screen where each dish on the bill is assigned to diners by portion.
coverLabel: Item allocation
coverCaption: Each item on the receipt is assigned to diners by portion until it is fully allocated.
gallery:
  - src: /projects/settletable/payer-reconciliation.jpg
    alt: Table of what each diner consumed and paid to the restaurant, with net balances summing to RM 0.00.
    label: Payer reconciliation
    caption: What each diner consumed against what they paid the restaurant. Net balances sum to RM 0.00.
  - src: /projects/settletable/peer-settlement.jpg
    alt: Outstanding balances table and a form to record a reimbursement between two diners.
    label: Peer settlement
    caption: A suggested repayment, the balances still outstanding, and the form for recording a reimbursement between diners.
  - src: /projects/settletable/receipt-review.jpg
    alt: SettleTable receipt section with a scanned receipt photo, the local OCR scanner, and a staged candidate marked ready for review with the merchant name and 99.5% confidence.
    label: Receipt OCR review
    caption: A scanned receipt staged as a candidate, with the merchant and OCR confidence, waiting for review before its items are applied.
  - src: /projects/settletable/diner-phone.jpg
    alt: SettleTable on a phone, where diner Sam sets portions of nasi ikan and teh, both marked fully allocated.
    label: Diner view on a phone
    caption: A diner sets their portion of each item from their own phone. Both items shown are fully allocated.
---

SettleTable is a self-hosted app for splitting a restaurant bill among a group. The hard part is getting everyone's share to add up to the receipt total exactly, once shared dishes, tax, service charge and discounts are involved.

## What I built

- **Exact-cent allocation.** Amounts are held in integer MYR sen and shares as rational numbers. Largest-remainder apportionment distributes the leftover sen, so shared items, taxes, service charges and discounts reconcile to the receipt total.
- **Collaboration on SQLite.** Several people can edit the same bill. Transactional revision checks guard against conflicting updates, and access is by invitation.
- **Receipt OCR with human review.** Receipts are read with RapidOCR, and a person reviews the result before it is used.
- **Real-world pilot.** I verified cross-device updates during a real group meal.

## How I tested it

- Unit tests split a receipt with a discount, SST, a service charge and a rounding line, and check that the shares add up to the receipt total to the sen and come out the same whatever order the inputs arrive in. Other tests cover each split mode and reject a split that does not add up.
- Concurrency tests have two people claim the same dish at the same moment, each on their own SQLite connection in a separate thread. One claim is accepted, the other is rejected as a revision conflict, and the dish is never over-claimed. Claims on two different dishes both go through.
- A GitHub Actions workflow runs the Python tests, browser tests that drive separate organiser and diner sessions in headless Chrome, and a Docker build with a smoke check, on every push to `main`.

## Design decisions

- **Integer sen and exact fractions rather than floating-point amounts,** because floating-point rounding lets a split drift away from the receipt total by fractions of a sen.
- **A revision check on each dish rather than saving the whole bill as one record.** If the last writer of the whole bill wins, another diner's claim can be silently lost. With a revision per dish, edits to different dishes both go through, and two edits to the same dish surface as a conflict.
- **Rejecting a receipt that does not add up rather than adding a balancing line.** A mismatch means the receipt has not been read correctly yet, and a balancing line would turn that error into an amount diners pay without seeing why. Rounding is accepted only when it is printed on the receipt.
- **One app instance on SQLite rather than a separate database server.** SQLite in WAL mode serialises writes, which keeps the totals consistent without a database server to run. The cost is that the app cannot be scaled beyond one instance.

## Where to look in the code

- [`settletable/calculation.py`](https://github.com/KAIYI7/settle-table/blob/main/settletable/calculation.py): `_apportion` is the largest-remainder split, with a fixed tie-break so the same bill always splits the same way.
- [`settletable/authority.py`](https://github.com/KAIYI7/settle-table/blob/main/settletable/authority.py): SQLite transactions (`BEGIN IMMEDIATE`) and the revision checks on each edit.
- [`tests/test_calculation.py`](https://github.com/KAIYI7/settle-table/blob/main/tests/test_calculation.py): rounding and reconciliation tests.
- [`tests/test_authority_adversarial.py`](https://github.com/KAIYI7/settle-table/blob/main/tests/test_authority_adversarial.py): concurrent-claim and conflict tests.
- [`.github/workflows/python-tests.yml`](https://github.com/KAIYI7/settle-table/blob/main/.github/workflows/python-tests.yml): what CI runs.
