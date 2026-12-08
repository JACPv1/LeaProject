# ADR 003: Seeded bugs to prove the suite works

**Status:** accepted

## Context
A green suite proves nothing if it would also be green on a broken build.

## Decision
The app has switchable bugs (`BUG_MODE=refund-overflow,double-capture`). Tests that guard against them are tagged
`@bug-catcher` (Playwright) and `Category=BugCatcher` (xUnit). CI runs them against the buggy build and **fails if they pass**.

## Consequences
A lightweight, targeted form of mutation testing. Adding a new business rule means adding a seeded bug for it too.
