# Public voluntary contributions

Home and Pricing open the original My Social Impact / Milkmaid Stripe
embedded checkout. The public adapter accepts only GBP voluntary support
from £1 to £1,000. It has separate same-origin POST-only endpoints, no profile
input, no access to product billing, and no payment-provider or account change.
The same server-derived idempotency key is reused for a retry, and callers
cannot supply their own downstream payload or Stripe status reference without
the browser's short-lived, session-specific HttpOnly cookie.

Before promoting the code, apply migration
`migrations/015_voluntary_contribution_limit.sql` with the existing
research-console migration role in its existing Neon database. First test it
in an isolated database/branch. The existing production `CONSOLE_DATABASE_URL`,
`CRON_SECRET` and `SORP_BACKEND_ORIGIN` stay server-side. The browser-cookie HMAC
and rate-limit HMAC use a contribution-specific namespace on the server
secret. No logins, customer records, credentials or card fields are copied
into this feature's database table. The table stores short-lived keyed,
rotating rate-limit counters. Database failure blocks checkout rather than
silently disabling limits. All live provider calls are disabled in Preview.

After deployment, open Home and Pricing in a signed-out browser. With no
payment credentials entered, confirm a £5 contribution shows the inline
Stripe form and not account registration. Do not click Stripe's final pay
button. Check that the old authenticated billing routes are still protected.

The default `sorp2026.vercel.app` hostname redirects the two contribution
entry pages to `https://sorp2026.org`; existing canonical redirects for other
custom domain aliases are unchanged. Only the canonical origin can POST.
