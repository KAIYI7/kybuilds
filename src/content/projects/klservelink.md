---
title: KLServeLink
tagline: Full-stack service marketplace (final-year project)
date: Apr 2026
order: 3
stack: [Flutter, Dart, TypeScript, Firebase, Python, FastAPI, Google Cloud Run]
repo: https://github.com/KAIYI7/klservelink
summary: A two-sided service marketplace with server-authoritative booking, dynamic pricing and a batch analytics service.
cover:
  - /projects/klservelink/recommendations.jpg
  - /projects/klservelink/booking.jpg
  - /projects/klservelink/dynamic-pricing.jpg
coverAlt: Three KLServeLink phone screens showing recommended services, a successful booking request and the dynamic pricing editor.
coverLabel: Customer and provider screens
coverCaption: "Left to right: recommended services, a booking request sent to the provider, and the provider's dynamic pricing caps."
gallery:
  - src: /projects/klservelink/recommendation-reasons.jpg
    alt: KLServeLink recommended services, each with a list of reasons such as services the customer booked or viewed before.
    label: Recommendation reasons
    caption: Each recommended service lists why it is shown, based on the customer's past bookings and views.
  - src: /projects/klservelink/provider-insights.jpg
    alt: KLServeLink provider insights screen with forecast high-opportunity hours for the next seven days and a revenue trend chart.
    label: Provider insights
    caption: Forecast high-opportunity hours for the next seven days, and the provider's revenue from completed jobs over eight months.
---

KLServeLink is a marketplace app connecting customers with service providers. Both roles use the same Flutter app.

## What I built

- **Server-authoritative booking and pricing.** Booking and dynamic pricing run in TypeScript Cloud Functions, not on the client. Firestore transactions and 5-minute slot locks mitigate overlapping bookings.
- **Batch analytics service.** A containerized Python/FastAPI service produces hybrid k-NN recommendations, Prophet-based demand forecasts and review sentiment analysis, and writes the results to Firestore.
- **Dual-role Flutter app.** The app integrates Firebase Authentication, real-time messaging, location-aware discovery with Google Maps, and analytics for providers.

## How I tested it

- I tested the app against documented manual test cases covering search, dynamic pricing, demand prediction, reviews, booking and messaging (including the slot locks), maps, and sign-in and roles.

## Design decisions

- **Prices calculated in Cloud Functions rather than trusting the price the app sends,** so a modified client cannot change what a booking costs.
- **One lock document per 5-minute slot, created inside a Firestore transaction, rather than checking for overlaps and then writing.** If any slot in the booking already has a lock, the transaction fails and the whole booking is rejected. Cancelled or declined bookings delete their slot locks.
- **A separate Cloud Run batch service rather than running the models in Cloud Functions or the app,** because the forecasting and recommendation libraries need a lot of memory and native build tools, which would mean slow cold starts.

## Where to look in the code

- [`functions/src/index.ts`](https://github.com/KAIYI7/klservelink/blob/master/functions/src/index.ts): `createBookingVerified`, the booking function with the slot-lock transaction.
- [`functions/src/pricing.ts`](https://github.com/KAIYI7/klservelink/blob/master/functions/src/pricing.ts): the server-side pricing rules and caps.
- [`klservelink_ai_batch/app/recommend.py`](https://github.com/KAIYI7/klservelink/blob/master/klservelink_ai_batch/app/recommend.py): the k-NN recommendations.
- [`klservelink_ai_batch/app/forecast.py`](https://github.com/KAIYI7/klservelink/blob/master/klservelink_ai_batch/app/forecast.py): the Prophet demand forecast.
- [`klservelink_ai_batch/app/main.py`](https://github.com/KAIYI7/klservelink/blob/master/klservelink_ai_batch/app/main.py): the FastAPI endpoints the scheduler calls.
