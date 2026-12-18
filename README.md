# Ekow Prince Ministries

A public ministry website and private administrator portal, built with Next.js and PostgreSQL (Neon).

## Local setup

1. Install Node.js 22.9 or newer and run `npm install`.
2. Create a Neon PostgreSQL database and copy its connection string.
3. Copy `.env.example` to `.env.local`. Set `DATABASE_URL`, a random `SESSION_SECRET` of at least 32 characters, `ADMIN_EMAIL`, and an `ADMIN_PASSWORD` of at least 12 characters. Generate a secret with `openssl rand -base64 48`.
4. Run `npm run db:init` to create the tables and the first administrator. Re-running it does not reset an existing administrator's password.
5. Run `npm run dev` and open http://localhost:3000. Sign in at http://localhost:3000/admin/login.

The database initialization command reads `.env.local` directly using Node's `--env-file-if-exists` option (available in current Node versions). Never commit `.env.local` or share its values.

## What is included

- Responsive public landing page with ministry information, ways to help, and clearly marked contact and mobile money placeholders. No payments are processed.
- Admin login; create, edit, search and view beneficiary records; age calculated from date of birth; emergency contact information; assistance history; private JPG, PNG, WebP and PDF attachments up to 5 MB; and Excel and PDF exports.
- Attachments are stored in PostgreSQL and downloaded only through an authenticated endpoint. Some record and export actions are logged.

## Before handling real beneficiary data

This initial build requires further security and operational work before production use: configure HTTPS and trusted deployment origins, add login rate limiting and account recovery, set up backups and monitoring, confirm privacy/consent procedures, and test access controls and restore procedures. Configure a managed upload/storage strategy if file volume exceeds the Neon database's capacity. Only a single administrator role is implemented; user management and other roles are not yet included. Event management, emergency case management, public forms, and a full audit log are future work.

Replace the placeholder contact details, mobile money number, account name, branding, and imagery after they are approved. The site currently uses remotely hosted illustrative stock imagery, so obtain appropriately licensed and approved imagery before launch.

# EKOW-PRINCE-MINISTRY
