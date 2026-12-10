# Phase 4B: customer sign-in and invitations

Customers get invitation-only portal accounts (email + password) at `/portal`.
The administrator creates each invitation on the customer's page in the
dashboard and sends the link on WhatsApp. No email is needed.

## How it works

1. **Admin → Customers → a customer → Portal access → Create invitation.**
   The server asks Supabase Auth to generate an invitation for the customer's
   email *without sending any email*, records a digest of the link's secret in
   `portal_links`, and shows the link once with **Copy link** and **Share on
   WhatsApp**.
2. The customer opens `/portal/accept?i=…&t=…`. Opening the page only checks
   the link (WhatsApp's link preview cannot use it up).
3. The customer types a password (10+ characters, letters and numbers). Only
   then is the link verified with Supabase, the password saved, the link
   marked used, the account activated and the customer signed in.
4. Later visits: `/portal/login` with email and password.
5. **Resend invitation** creates a new link and cancels the old one.
   **Send password reset link** does the same for active accounts.
   **Disable access** signs the customer out everywhere, cancels links and
   bans the user in Supabase Auth. **Re-enable access** reverses it.
6. **Forgot password** (`/portal/forgot`) does not email the customer (no
   domain yet). It adds a follow-up for the team and emails the team; the
   team then sends a reset link on WhatsApp.

Links expire after 24 hours (`LINK_HOURS` in `src/lib/portal.ts`), and work once.

### Sessions

The website issues its own signed cookie `cs_portal` (12 hours, HTTP-only,
limited to `/portal`), separate from the admin cookie `cs_admin`. Every portal
request re-checks `portal_accounts`: status must be `active` and the cookie's
`session_version` must match. Sign-out, password reset and disabling raise
`session_version`, which ends every session of that account at once.

Supabase's own customer sessions are revoked straight after each password
check; customers' Supabase tokens have no database access (no grants, RLS on,
no policies).

## S1 fix: public enquiries no longer overwrite customer profiles

`submit_enquiry` (migration 0004) leaves an existing customer's record
untouched. What was submitted is kept on the enquiry (`customer_name`,
`customer_phone`, `customer_country`, `customer_preferred_channel`,
`business_name`). The enquiry is flagged (`needs_review`) when the details
differ from the profile or the customer has a portal account. The enquiry page
then shows **Needs review** with both versions side by side, and the admin
chooses **Update customer profile with these details** or **Keep profile, mark
reviewed**. `/admin/enquiries?view=review` lists flagged enquiries.

## Test environment (do not test on production)

1. Supabase → New project in the *Citrix Solutions* organisation: name
   `citrix-test`, region West EU (Ireland), Free plan.
2. SQL Editor: run `supabase/migrations/0001` … `0005` in order, then label
   this as a test database:
   `update app_settings set reference_prefix = 'TEST-' where id = 1;`
   Enquiry references then read `TEST-CS-…` and quotations `TEST-QT-…`.
3. Authentication → Sign In / Providers: **Allow new users to sign up: off**;
   Email provider on; Confirm email on.
   Email provider settings: **Email OTP expiration: 86400** seconds (24 hours);
   **Minimum password length: 10**; **Password requirements: letters and digits**.
4. Authentication → URL Configuration: Site URL
   `https://citrix-git-phase4b-citrix1.vercel.app`; Redirect URLs:
   `https://citrix-git-phase4b-citrix1.vercel.app/portal/**`,
   `http://localhost:3000/portal/**`.
5. Authentication → Users → Add user: the administrator's email with a test
   password, auto-confirmed.
6. Vercel → Settings → Environment Variables, **Preview only**: `SUPABASE_URL`,
   `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` from the test project, and
   `ADMIN_EMAIL`. Production values stay untouched.
7. Database tests: SQL Editor on the **test** project, run
   `supabase/tests/phase4b_db_tests.sql`. Every line must say `PASS`; it rolls
   back everything it creates.

Emails sent by any deployment other than the live site (previews, local
development) have `[TEST]` at the start of the subject.

## Production (only after approval)

Order matters: the new code reads the new columns and tables.

1. Production Supabase SQL Editor: run `0004_portal_accounts.sql` (adds tables,
   columns and functions; changes no rows), then `0005_test_labels.sql` (adds
   an empty label setting; live references stay `CS-…`). Do **not** run the
   `reference_prefix = 'TEST-'` update on production.
2. Production Supabase Auth: Site URL `https://citrix-eight.vercel.app`;
   Redirect URL `https://citrix-eight.vercel.app/portal/**`; Email OTP
   expiration 86400; minimum password length 10 with letters and digits.
   Sign-ups stay off.
3. Merge the pull request (deploys the code).
4. Optional: until the portal is announced, leave customers uninvited.
