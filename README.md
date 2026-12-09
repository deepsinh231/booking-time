# Navratri Booking — Temple Garba Ticketing & Access Control

A full-stack web application built with **Next.js (App Router), TypeScript, Tailwind CSS, Prisma, and PostgreSQL** for multi-day temple Garba festival ticketing, counter POS, physical pass binding, and multi-gate QR check-ins.

---

## Implemented Features & Design Decisions

- **Public Devotee Booking (`/`):** Multi-date festival selector (with automatic past-date locking), single-day & all-days Adult/Child passes, Family Pass (2 Adults + 2 Children) with 1-click `$6/day` savings suggestion, Kids Under-5 free headcount tracking, **Standalone Dandiya-Only orders**, 18+ payer confirmation, exact 10-digit mobile validation, and simulated Card/UPI checkout.
- **Digital Pass, PDF, Email & WhatsApp (`/booking/[code]`):** Cryptographically random `GRB-XXXXXXXX` codes & `qrToken`, itemized breakdown, collapsible **Date-Wise Headcount**, A5 PDF download (`jspdf` + `qrcode`), background-queued HTML email delivery (`after()` + `nodemailer`) with **one-time email limit** (`emailSentAt`), and WhatsApp contact-picker share.
- **Multi-Gate QR Scanner (`/gate`):** Live camera QR scanning (`html5-qrcode`) + 2-second debounced partial search with 10-per-page pagination, **date-specific headcount**, **partial per-person check-in** (remaining group members can check in later), Dandiya handover lock, and Serializable `prisma.$transaction` duplicate/revoked QR protection.
- **Admin Portal (`/admin`, `/admin/pos`, `/admin/physical`, `/admin/staff`):** Live 5s SWR dashboard with 2s debounced search & 10-per-page pagination (`keepPreviousData`), CSV export, dynamic festival dates & pricing controls, Walk-In Counter POS (Cash/UPI + print receipt), Physical Pass binding & digital QR revocation, and multi-gate/staff CRUD.
- **Privacy & Theme:** Phone numbers masked to first 2 digits across all APIs/PDFs/emails, automatic Light & Dark Navratri Night theme (`prefers-color-scheme`), custom Diya SVG favicon, and mobile-friendly PWA install banner with `localStorage` dismiss persistence.

---

## Prerequisites

- **Node.js** (v20+ recommended)
- **pnpm** (`corepack enable` or `npm install -g pnpm`)
- **PostgreSQL** (Local PostgreSQL or Cloud PostgreSQL such as Neon / Supabase)

---

## Step-by-Step Setup & Installation

### 1. Clone the Repository

```bash
git clone https://github.com/deepsinh231/navratri-booking.git
cd navratri-booking
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Configure Environment Variables

Create a `.env` file from `.env.example`:

- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env
  ```
- **macOS / Linux / Git Bash:**
  ```bash
  cp .env.example .env
  ```

Update `.env` with your credentials:

- **Local PostgreSQL (`DATABASE_URL`):**
  ```env
  DATABASE_URL="postgresql://YOUR_DB_USER:YOUR_DB_PASSWORD@127.0.0.1:5432/garba_db"
  ```
- **Cloud PostgreSQL (Neon / Supabase):**
  ```env
  DATABASE_URL="postgresql://YOUR_DB_USER:YOUR_DB_PASSWORD@YOUR_HOST:5432/garba_db?sslmode=require"
  ```

Also set `JWT_SECRET`, `INITIAL_ADMIN_*`, `SMTP_*`, and `NEXT_PUBLIC_APP_URL` inside `.env`.

> **Important (Create Database First):** Make sure `garba_db` exists in PostgreSQL and is owned by your `.env` database user **before** running Prisma commands (especially on **PostgreSQL 15+**, where non-owners do not have `CREATE` permission on the `public` schema by default).
>
> Open **pgAdmin 4**, **SQL Shell (psql)**, or connect via `psql` as the `postgres` superuser:
> - **macOS / Linux / Windows (if `psql` is in PATH):**
>   ```bash
>   psql -h 127.0.0.1 -p 5432 -U postgres
>   ```
> - **Windows PowerShell (if `psql` is not in PATH — replace `<VERSION>` with your PostgreSQL version, e.g., `16`, `17`, `18`, or `19`):**
>   ```powershell
>   & "C:\Program Files\PostgreSQL\<VERSION>\bin\psql.exe" -h 127.0.0.1 -p 5432 -U postgres
>   # Example for PostgreSQL 19:
>   & "C:\Program Files\PostgreSQL\19\bin\psql.exe" -h 127.0.0.1 -p 5432 -U postgres
>   ```
>   Or auto-detect any installed PostgreSQL version in PowerShell:
>   ```powershell
>   $psql = (Get-ChildItem "C:\Program Files\PostgreSQL" -Filter "psql.exe" -Recurse | Select-Object -First 1).FullName
>   & $psql -h 127.0.0.1 -p 5432 -U postgres
>   ```
>
> Then run inside `psql` (or pgAdmin Query Tool):
> ```sql
> -- If creating a new user:
> CREATE USER your_db_user WITH PASSWORD 'your_password';
> CREATE DATABASE garba_db OWNER your_db_user;
>
> -- Optional: allow the user to auto-create DBs / Prisma migrate shadow DBs:
> ALTER USER your_db_user CREATEDB;
> ```
> *(If using an existing user, run `CREATE DATABASE garba_db OWNER your_existing_user;` as `postgres`.)*

### 4. Generate Prisma Client, Push Schema & Seed Database

```bash
pnpm exec prisma generate
pnpm exec prisma db push
pnpm exec prisma db seed
```

### 5. Run the Development Server

```bash
pnpm dev
```

Open [http://localhost:6541](http://localhost:6541) in your browser.

---

## All Project Commands

### Application Commands

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Start Next.js development server (`http://localhost:6541`) |
| `pnpm build` | Build the application for production |
| `pnpm start` | Run the production server (after `pnpm build`) |
| `pnpm lint` | Run ESLint code quality checks |

### Prisma & Database Commands

| Command | Description |
| :--- | :--- |
| `pnpm exec prisma validate` | Validate `prisma/schema.prisma` and `.env` |
| `pnpm exec prisma generate` | Generate `@prisma/client` from schema |
| `pnpm exec prisma db push` | Push Prisma schema changes to PostgreSQL |
| `pnpm exec prisma db seed` | Seed initial Super Admin and default Gate (`prisma/seed.ts`) |
| `pnpm exec prisma studio` | Open Prisma Studio GUI in browser to view/edit DB tables |

---

## Troubleshooting

### 1. `ERROR: permission denied to create database` / `Database "garba_db" does not exist`
- **Why it happens:** `garba_db` does not exist yet in PostgreSQL, so `prisma db push` tries to create it automatically, but your database user in `.env` does not have the `CREATEDB` privilege (this happens on all PostgreSQL versions when using a non-superuser role).
- **Fix:** Connect as the `postgres` superuser (in **pgAdmin 4** or `psql`) and create the database with your user as owner:
  ```sql
  CREATE DATABASE garba_db OWNER your_db_user;
  ```
  Then re-run:
  ```bash
  pnpm exec prisma db push
  pnpm exec prisma db seed
  ```

### 2. `ERROR: permission denied for schema public` (PostgreSQL 15+)
- **Why it happens:** Starting with PostgreSQL 15 (including 15, 16, 17, 18, 19), regular users no longer have `CREATE` permission on the `public` schema unless they own the database or are granted schema privileges.
- **Fix:** As `postgres` superuser, make your user the owner of `garba_db` (or grant schema permissions inside `garba_db`):
  ```sql
  ALTER DATABASE garba_db OWNER TO your_db_user;
  ```

### 3. `The server does not support SSL connections`
- **Why it happens:** `?sslmode=require` is set in `DATABASE_URL` while connecting to a local PostgreSQL server that has SSL disabled.
- **Fix:** Remove `?sslmode=require` from `DATABASE_URL` in `.env` for local PostgreSQL (keep `?sslmode=require` only for cloud databases like Neon or Supabase).

### 4. `psql : The term 'psql' is not recognized...` (Windows)
- **Why it happens:** PostgreSQL's `bin` folder is not added to the Windows `PATH` environment variable.
- **Fix (PowerShell):** Run `psql.exe` using its full path according to your installed PostgreSQL version (e.g., `16`, `17`, `18`, or `19`):
  ```powershell
  & "C:\Program Files\PostgreSQL\<VERSION>\bin\psql.exe" -h 127.0.0.1 -p 5432 -U postgres
  # Example for PostgreSQL 19:
  & "C:\Program Files\PostgreSQL\19\bin\psql.exe" -h 127.0.0.1 -p 5432 -U postgres
  ```
  Or auto-detect any installed version in PowerShell:
  ```powershell
  $psql = (Get-ChildItem "C:\Program Files\PostgreSQL" -Filter "psql.exe" -Recurse | Select-Object -First 1).FullName
  & $psql -h 127.0.0.1 -p 5432 -U postgres
  ```
  *(Alternatively, open **SQL Shell (psql)** or **pgAdmin 4** from the Windows Start Menu, or add `C:\Program Files\PostgreSQL\<VERSION>\bin` to your Windows `PATH`.)*
