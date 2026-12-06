# Database (Supabase project "MS Invoices", ref datubwtqzrjsclciebpn)

Tables: `invoices`, `invoice_items`, `app_users` (email allowlist).
Row-level security: only signed-in users whose email is in `app_users` can read or change invoices.
`save_invoice(p jsonb)` saves an invoice and replaces its line items in one transaction.
`ping()` is hit daily by `netlify/functions/keepalive.mjs` so the free project isn't paused.

## Sign-in
Google only (Supabase → Authentication → Sign In / Providers → Google). Anyone can complete Google sign-in,
but only emails in `app_users` see any data.

## Give someone access
In the app: **👥 Access** (admins only). People who sign in with Google appear under *Waiting for approval*;
approve or dismiss them, change roles, or approve an email in advance.
Roles: `admin` (invoices + Access page) and `member` (invoices only).

SQL fallback: `select approve_user('name@example.com', 'member');` only works when signed in as an admin, so from the
SQL editor use `insert into app_users (email, role) values ('name@example.com', 'member');`
