---
# DEVELOPMENT ONLY. status: draft → never built into production pages and refused by the
# store API in production. It exists so the cart → checkout → license → delivery flow can be
# run end to end with the mock payment provider. Safe to delete.
name: Test Tool (draft)
status: draft
type: utility
visual: hud
order: 999
tagline: Not a real product. Used to test the checkout locally.
summary: Draft test product for running the mock checkout end to end. It is never published.
version: 0.0.1
symbols: [Any]
behaviour:
  - when: Nothing
    then: This is a test entry.
pricing:
  currency: USD
  plans:
    - id: single
      name: Single account
      price: 1
      liveAccounts: 1
      demoAccounts: unlimited
      accountChangesPerYear: 2
      includes: [Test only]
    - id: term
      name: 1-year, 2 accounts
      price: 2
      termDays: 365
      liveAccounts: 2
      demoAccounts: 2
      updatesDays: 365
      includes: [Test only]
      highlight: true
changelog:
  - version: 0.0.1
    date: 2026-12-15
    notes: [Test release.]
---

Draft test product.
