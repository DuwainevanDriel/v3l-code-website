# ADR 0003: Nodemailer over SMTP for the contact form

## Context

The contact form used Resend via `EMAIL_API_KEY`. The owner does not want a third-party email API and will send through their own mailbox.

## Decision

Use `nodemailer` with SMTP (default `smtp.gmail.com:465`). Credentials come from `SMTP_USER` and `SMTP_PASS` (a Google App Password). The `EmailProvider` interface is unchanged, so the form logic and tests are unaffected.

## Alternatives

Resend (rejected by owner); Vercel/AWS SES (extra service, cost).

## Consequences

Gmail SMTP limits (about 500 messages/day) are fine for a contact form. The App Password is a secret and must live only in Vercel env vars. The mailbox sender is fixed to the authenticated Gmail address.
