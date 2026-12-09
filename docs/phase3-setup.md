# Phase 3: enquiries, quotations and the team dashboard

This guide covers how the enquiry system works and how to set it up, test it and take it live.

## How it fits together

| Part | Where it lives | What it does |
| --- | --- | --- |
| Website content | Sanity (unchanged) | Services, portfolio, articles, contact details |
| Enquiries, customers, quotations, notes, follow-ups, history | Supabase Postgres | Operational records. Only the website's server can read or write them |
| Attachments | Supabase Storage, private bucket `enquiry-attachments` | Admins download them through 60-second signed links |
| Admin sign-in | Supabase Auth checks the password; the site sets its own signed, HTTP-only cookie for 12 hours | Only the single `ADMIN_EMAIL` can sign in |
| Email | Resend | Team alerts now; customer emails once a domain is verified |
| WhatsApp | Click-to-chat links (`wa.me`) only | No unofficial automation |

**Security model.** Every table has row-level security switched on and **no policies**. All permissions are revoked from the `anon` and `authenticated` roles. Even with the publishable key, the public can't read or change anything. The website's server uses the secret key, and only inside server code (`src/lib/server/*`, which starts with `import "server-only"`). Every dashboard page, download route and server action checks the admin session first.

## 1. Supabase project (done once)

1. In the Supabase project, go to **Authentication → Sign In / Providers** and turn **off** "Allow new users to sign up".
2. Go to **Authentication → Users → Add user → Create new user**. Enter the admin email, a strong password and tick **Auto Confirm User**.
3. Run the database setup: open **SQL Editor → New query**, paste the whole of `supabase/migrations/0001_enquiry_system.sql`, and click **Run**. It should finish with "Success. No rows returned".
   - It's safe to run again: it only creates things that are missing.
   - If Supabase shows "Potential issues detected", choose **Run and enable RLS**. The file does switch row-level security on, but in a loop the checker can't read.
   - Projects set up before 8 December 2026 also need `supabase/migrations/0002_service_role_grants.sql`, which gives the website's server access to the tables. Newer Supabase projects don't grant that automatically. The main file now includes it. Projects set up before 9 December 2026 should also run `supabase/migrations/0003_function_search_path.sql` (clears the security advisor's "Function Search Path Mutable" warnings).
   - It creates the tables, the reference counters (CS-2026-00001, QT-2026-0001), the database functions and the private storage bucket.
4. Check it worked:
   - **Table Editor** should list `customers`, `enquiries`, `quotations` and the other tables, each marked RLS enabled.
   - **Storage** should show a private bucket called `enquiry-attachments`.

## 2. Environment variables

Add these to `.env.local` for local testing, and in **Vercel → Settings → Environment Variables** (Production) when going live.

| Name | Value |
| --- | --- |
| `SUPABASE_URL` | Project URL, e.g. `https://xxxx.supabase.co` |
| `SUPABASE_ANON_KEY` | **Publishable** key (`sb_publishable_…`) from Project Settings → API Keys |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** key (`sb_secret_…`). Full access to customer data: never share it or commit it |
| `ADMIN_EMAIL` | The email from step 1.2 |
| `RESEND_API_KEY` | Already set from the old quote form |
| `QUOTE_TO_EMAIL` | Where new-enquiry alerts go (comma-separated for several) |
| `QUOTE_FROM_EMAIL` | Leave **empty** until a domain is verified |
| `SEND_CUSTOMER_EMAILS` | `false` until a domain is verified |

None of these start with `NEXT_PUBLIC_`, so none of them are ever sent to visitors' browsers.

After changing variables on Vercel, **redeploy** for them to take effect: Deployments → ⋯ → Redeploy.

## 3. Email (Resend)

**Now (no domain).** Alerts are sent from Resend's test sender `onboarding@resend.dev`. Resend only delivers test-sender mail to the email address that owns the Resend account, so `QUOTE_TO_EMAIL` must be that address. Customers get their reference on screen and a WhatsApp button, but no email.

**Once you have a domain** (e.g. `citrixsolutions.co.ug`):
1. In Resend, go to **Domains → Add domain** and enter the domain.
2. Add the DNS records Resend shows (SPF/TXT, DKIM and MX) at your domain registrar. Wait until Resend shows **Verified**.
3. Set `QUOTE_FROM_EMAIL=Citrix Solutions <quotes@yourdomain>` and `SEND_CUSTOMER_EMAILS=true` on Vercel, then redeploy.
4. Customers then receive a confirmation with their reference. When you issue a quotation you can tick "Email the PDF to the customer".

Test customer emails with your own address first, never a real customer's.

## 4. Using the dashboard

Sign in at `/admin` (or `/admin/login`).

- **Overview**: live counts, latest enquiries and follow-ups due.
- **Enquiries**: search by reference, name, email or business, and filter by service, status, priority and date.
  - Each enquiry has its answers, attachments, status and priority (every change is recorded in History), private notes, follow-ups, quotations and a WhatsApp button.
- **Customers**: created automatically. A returning customer is matched by email, and their latest contact details are kept.
- **Quotations**: open an enquiry → **Create quotation**.
  - Choose UGX (whole shillings) or USD (cents). Amounts are never converted.
  - Add lines, an optional discount (percentage or fixed amount), notes and terms. No VAT is added.
  - **Create draft** to save. A draft can be edited, previewed as a PDF or deleted.
  - **Issue** locks the quotation and moves the enquiry to "Quotation Sent". Then send the PDF: download it and use the WhatsApp button, or tick the email option once customer emails are on.
  - Record the customer's answer with **Mark accepted** or **Mark rejected**. Accepting moves the enquiry to "Approved".
- **Follow-ups**: reminders grouped as overdue, today and upcoming.
- **Reports**: counts by service, status and month, completion rate, and new and returning customers. Quotation values are shown separately per currency.
- **Settings**: default terms and conditions, and how many days a quotation is valid by default (30).

The contact details printed on quotations (address, phone, email) come from **Site Settings in Sanity Studio**. Change them there.

## 5. Limits

- Attachments: up to 3 files, 4 MB in total, PDF, JPG, PNG, WebP or Word (.docx). File types are checked by their content, not just the name.
  - The 4 MB cap comes from Vercel's request size limit. For larger files, customers can send them on WhatsApp after submitting.
- Spam protection:
  - a hidden honeypot field
  - a minimum time to fill the form
  - 5 enquiries per hour per connection
  - 5 sign-in attempts per 15 minutes per connection
  - the same form can't be submitted twice.
- Free Supabase projects **pause after a week with no database activity** and have **no automatic backups**.
  - A daily Vercel cron job (`/api/keep-alive`, set in `vercel.json`) makes one tiny database read every morning to keep the project awake. It's free on Vercel Hobby. Optionally add a `CRON_SECRET` variable on Vercel so only Vercel's scheduler can call it.
  - If the project ever pauses anyway, the data is kept: open the Supabase dashboard and click **Resume project**.
  - Backups: on the 1st of each month a cron job (`/api/backup`) emails a full backup (JSON plus CSV files) to `QUOTE_TO_EMAIL`. It only runs when a `CRON_SECRET` variable is set on Vercel (any long random text); Vercel sends that secret with each scheduled call so nobody else can trigger it. You can also download a backup any time from **Settings → Backups** in the dashboard.

## 6. Going live checklist

1. Run the migration on the production Supabase project (step 1) and create the admin user.
2. Add the environment variables on Vercel (step 2), then redeploy.
3. Upgrade **Supabase to Pro** (about US$25/month). This gives daily backups and no pausing.
4. Upgrade **Vercel to Pro** (about US$20/month). This is needed for a business site, since Hobby is for non-commercial use.
5. Submit one test enquiry with your own details, then check that:
   - it appears in the dashboard
   - the alert email arrives
   - the attachment downloads
   - a quotation PDF looks right.
6. Remove all test data before real customers arrive. Run `supabase/cleanup-test-data.sql` in the SQL Editor; it also restarts the numbering at CS-…-00001 and QT-…-0001. Then delete the `enquiries` folder under **Storage → enquiry-attachments**. Only do this before launch, because it deletes **everything**.

## Troubleshooting

| What you see | What to do |
| --- | --- |
| Form says "We couldn't submit your enquiry right now" | Supabase variables are missing or wrong, or the project is paused. Check Vercel variables and the Supabase dashboard |
| "Sign-in isn't set up on this server yet" | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` or `ADMIN_EMAIL` is missing |
| "Email or password is incorrect" with the right password | The user wasn't auto-confirmed, or `ADMIN_EMAIL` doesn't exactly match the Supabase user's email |
| No alert emails | Check `RESEND_API_KEY` and `QUOTE_TO_EMAIL`. Without a domain, alerts only reach the Resend account owner's address. Enquiries are still saved |
| "Too many attempts" | Wait 15 minutes (sign-in) or an hour (enquiries) |
