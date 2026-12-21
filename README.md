# Ekow Prince Ministries

A public ministry website and private administrator portal, built with Next.js and PostgreSQL (Neon).

## Local setup

1. Install Node.js 22.9 or newer and run `npm install`.
2. Create a Neon PostgreSQL database and copy its connection string.
3. Copy `.env.example` to `.env.local`. Set `DATABASE_URL`, a random `SESSION_SECRET` of at least 32 characters, `ADMIN_EMAIL`, and an `ADMIN_PASSWORD` of at least 12 characters. Generate a secret with `openssl rand -base64 48`.
4. Run `npm run db:init` to create the tables and the first administrator. Re-running it does not reset an existing administrator's password.
5. Remove `ADMIN_PASSWORD` from the environment file after the administrator is created. The account password is stored as a bcrypt hash in the database.
6. Run `npm run db:seed-media` to store the website logo and photos in Neon. Repeat this command whenever the WebP files in `assets/site-media` are updated. For an existing database created before profile photos were added, also run `npm run db:migrate-profile-photos`. For databases created before children’s details were added, run `npm run db:migrate-children`.
7. Run `npm run dev` and open http://localhost:3000. Sign in at http://localhost:3000/admin/login.

The database initialization command reads `.env` and `.env.local` using Node's `--env-file-if-exists` option. Never commit environment files or share their values.

For Vercel runtime, configure `DATABASE_URL` and `SESSION_SECRET` as server-side environment variables. Do not use the `NEXT_PUBLIC_` prefix. `ADMIN_EMAIL` and `ADMIN_PASSWORD` are only used by the local initialization command and are not needed for deployed login. Remove them from Vercel if present, and redeploy for environment changes to take effect.

Existing databases need `npm run db:migrate-beneficiary-details` for occupation and denomination. Existing databases also need `npm run db:migrate-outreach` before deploying the events, public statistics, and emergency-priority features. The public statistics count registered, non-archived beneficiaries; gender is required for new and edited records. Existing records without a valid gender can be found using the 'Needs gender update' filter and should be updated by an administrator. Only published upcoming events appear publicly. Emergency flags and internal notes stay in the admin portal. All current administrator accounts have the same permissions to manage events.

## mNotify SMS settings

For an existing database, run `npm run db:migrate-mnotify` once. Generate a dedicated server-only encryption key using `openssl rand -base64 32` and set it as `SETTINGS_ENCRYPTION_KEY` in `.env.local` and in Vercel. Use the **same key** for each deployment using the same database; keep it private, back it up securely, and do not change or delete it while credentials encrypted with it are in use. Redeploy after adding the Vercel environment variable. Do not use a `NEXT_PUBLIC_` prefix.

Sign in to the admin portal and open **Settings** to enter an mNotify-approved sender ID and API key. The API key is encrypted before it is stored in PostgreSQL and is never returned to the browser after saving. Leave the API key field blank when changing only the sender ID. **Test saved settings** checks the sender ID status with mNotify; it does not send an SMS. Run `npm run db:migrate-sms` for existing databases. To send a message, open a beneficiary profile and use **Send an SMS**. An mNotify acceptance means the message was submitted; it does not confirm delivery. If the result is unknown, check the mNotify dashboard before attempting again. All current admin users can change these settings because the app currently has a single admin role.

## What is included

- Responsive public landing page with ministry information, ways to help, and clearly marked contact and mobile money placeholders. No payments are processed.
- Admin login; create, edit, search and view beneficiary records; age calculated from date of birth; emergency contact information; children’s counts and names; optional occupation and denomination; assistance history; optional private profile photos up to 4 MB; private JPG, PNG, WebP and PDF attachments up to 5 MB; and Excel and PDF exports.
- Attachments are stored in PostgreSQL and downloaded only through an authenticated endpoint. Some record and export actions are logged.

## Before handling real beneficiary data

This initial build requires further security and operational work before production use: configure HTTPS and trusted deployment origins, add login rate limiting and account recovery, set up backups and monitoring, confirm privacy/consent procedures, and test access controls and restore procedures. Configure a managed upload/storage strategy if file volume exceeds the Neon database's capacity. Only a single administrator role is implemented; user management and other roles are not yet included. Event management, emergency case management, public forms, and a full audit log are future work.

Replace the placeholder contact details, mobile money number, and account name after they are approved. Public site images are served from the `site_media` database table; the deployment must use the same database or have its own media loaded with `npm run db:seed-media`.

# EKOW-PRINCE-MINISTRY
