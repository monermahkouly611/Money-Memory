# Waiting work

## Backend (API)
- [ ] Add a `GET /orders/:id/status` endpoint for the order tracking page
- [ ] Payments webhook: retry when the database is busy instead of returning 500
- [ ] Add stock check before an order is created (two customers bought the last vase)

## Frontend (storefront)
- [ ] Order tracking page that uses the new status endpoint
- [ ] Checkout form: show the field error under the field, not at the top
- [ ] Product page images load slowly on mobile (lazy load + smaller sizes)

## Marketing site
- [ ] Holiday landing page with the December offer
- [ ] Newsletter form: confirm sign-up by e-mail (double opt-in)
- [ ] Fix typo on the About page ("hand-made" vs "handmade", be consistent)
