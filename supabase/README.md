# Database (Supabase project "MS Invoices", ref datubwtqzrjsclciebpn)

Tables: `invoices`, `invoice_items`, `app_users` (email allowlist).
Row-level security: only signed-in users whose email is in `app_users` can read or change invoices.
`save_invoice(p jsonb)` saves an invoice and replaces its line items in one transaction.
`ping()` is hit daily by `netlify/functions/keepalive.mjs` so the free project isn't paused.

## Give someone access
1. Supabase → Authentication → Users → **Add user → Create new user** (tick *Auto confirm*).
2. SQL editor: `insert into app_users (email) values ('name@example.com');`

Remove access: `delete from app_users where email = 'name@example.com';`
