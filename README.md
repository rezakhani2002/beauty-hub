# 🌸 BeautyHub

> پلتفرم SaaS چند-مستاجری برای مدیریت هوشمند سالن‌های زیبایی و کلینیک‌های پوست و مو

A multi-tenant SaaS platform that lets beauty salons and dermatology clinics manage online bookings, staff scheduling, client records, and payments.

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15 (App Router), TypeScript, TanStack Query |
| **Backend** | NestJS, TypeScript, Prisma ORM |
| **Database** | PostgreSQL 16 |
| **Cache / Queue** | Redis 7, BullMQ |
| **Monorepo** | Turborepo + npm workspaces |
| **Shared Types** | `@beautyhub/shared` (internal package) |

---

## 📁 Project Structure

```
BeautyHub/
├── apps/
│   ├── api/          # NestJS backend  →  http://localhost:8080/api
│   └── web/          # Next.js frontend →  http://localhost:4000
├── packages/
│   └── shared/       # Shared enums, constants, types
├── docker-compose.yml
├── .env.example
└── package.json
```

---

## ⚡ Getting Started (5 minutes)

### Prerequisites

Make sure you have these installed:

| Tool | Version | Download |
|---|---|---|
| **Node.js** | ≥ 20.x | https://nodejs.org |
| **Docker Desktop** | Latest | https://www.docker.com/products/docker-desktop |
| **Git** | Latest | https://git-scm.com |

> **Windows users**: Use PowerShell or Windows Terminal. Git Bash also works.

---

### Step 1 — Clone the repo

```bash
git clone https://github.com/shahrzad1378/BeautyHub.git
cd BeautyHub
```

---

### Step 2 — Install dependencies

```bash
npm install
```

---

### Step 3 — Set up environment variables

```bash
cp .env.example .env
```

Open `.env` and fill in the required values:

```env
# Database — leave as-is if using Docker Compose below
DATABASE_URL=postgresql://beautyhub:beautyhub_secret@localhost:6543/beautyhub?schema=public

# Redis — leave as-is if using Docker Compose
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT secrets — CHANGE THESE to any random string
JWT_ACCESS_SECRET=your-random-secret-here
JWT_REFRESH_SECRET=another-random-secret-here
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d

# OTP / SMS — use 'mock' for local dev (OTP codes will appear in the API terminal)
SMS_PROVIDER=mock
SMS_API_KEY=

# Ports
API_PORT=8080
WEB_PORT=4000
NODE_ENV=development
```

> ⚠️ **Never commit `.env` to Git.** It is already in `.gitignore`.

---

### Step 4 — Start the database

```bash
docker-compose up -d
```

This starts:
- **PostgreSQL** on port `6543`
- **Redis** on port `6379`

Verify they are running:

```bash
docker ps
```

You should see `beautyhub-postgres` and `beautyhub-redis` with status `Up`.

---

### Step 5 — Run database migrations

```bash
npm run db:migrate
```

This applies all Prisma migrations and creates all tables.

---

### Step 6 — Seed initial data

```bash
npm run db:seed
```

This populates the database with:
- Global service categories (سالن آرایشگاهی / کلینیک پوست و مو)
- All standard services (پدیکور، مانیکور، بوتاکس، فیلر، ...)

---

### Step 7 — Start the application

```bash
npm run dev
```

This starts both the API and the web app simultaneously via Turborepo.

| Service | URL |
|---|---|
| 🌐 **Frontend** | http://localhost:4000 |
| 🚀 **API** | http://localhost:8080/api |
| 📚 **Swagger Docs** | http://localhost:8080/api/docs |

---

## 🔑 Creating your first admin account

After seeding, create a Super Admin user:

```bash
cd apps/api
npm run admin:create
```

Follow the interactive prompts to enter a phone number and name.
That phone can then log in via OTP from the `/login` page using the **پرسنل / مدیر** toggle.

> 💡 In `mock` SMS mode, the OTP code is printed directly in the API terminal — no real SMS is sent.

---

## 🛠️ Common Commands

Run all commands from the **project root** unless noted.

### Development

```bash
npm run dev              # Start everything (API + Web)
```

### Database

```bash
npm run db:migrate       # Apply all pending migrations
npm run db:seed          # Seed global service data
npm run db:studio        # Open Prisma Studio (visual DB browser)
```

### Prisma (run from apps/api)

```bash
cd apps/api
npx prisma migrate dev --name <migration_name>   # Create a new migration
npx prisma generate                              # Regenerate Prisma client
npx prisma studio                                # Visual DB editor
```

### Docker

```bash
docker-compose up -d     # Start Postgres + Redis
docker-compose down      # Stop containers
docker-compose down -v   # Stop AND delete all data (fresh start)
```

---

## 🔑 Login Roles

BeautyHub has a unified login page at `/login` with a role toggle switch:

| Role | Toggle to select | Access |
|---|---|---|
| `CLIENT` | مشتری هستم | Book appointments, view personal history |
| `STAFF` | پرسنل / مدیر | Staff dashboard, manage daily calendar |
| `ADMIN` | پرسنل / مدیر | Full salon management: team, services, reports |
| `SUPER_ADMIN` | پرسنل / مدیر | Platform-level administration |

> OTP codes are sent via SMS. In `mock` mode they appear in the **API terminal logs**.

---

## 🤝 Team Collaboration Guide

### How the database is shared

The database is **not committed to Git** — only the schema (migrations) is.
Each developer runs their own isolated local database via Docker Compose.

### Workflow when the schema changes

1. **Developer A** makes a schema change in `schema.prisma`
2. **Developer A** creates and commits a migration:
   ```bash
   cd apps/api
   npx prisma migrate dev --name describe_your_change
   git add prisma/migrations
   git commit -m "db: add xyz column"
   git push
   ```
3. **Developer B** pulls and runs:
   ```bash
   git pull
   npm run db:migrate
   ```
4. ✅ Both now have identical database schemas

### Sharing test data (optional)

If you want teammates to start with real-looking data (e.g. a test salon with appointments), export a snapshot:

```bash
# Export your current local DB (Windows: adjust pg_dump path to your PG installation)
pg_dump -U beautyhub -h localhost -p 6543 beautyhub > dev-snapshot.sql
```

Share `dev-snapshot.sql` via **Google Drive, Slack, or a private GitHub Gist** — never commit it to the repo (it may contain personal data).

A teammate imports it:

```bash
psql -U beautyhub -h localhost -p 6543 beautyhub < dev-snapshot.sql
```

---

## 🌐 Shared Staging Database (Optional)

For true real-time collaboration on the same data, use a free cloud PostgreSQL:

1. Create a free project at [neon.tech](https://neon.tech) or [supabase.com](https://supabase.com)
2. Copy the connection string from the dashboard
3. Each teammate updates their `.env`:
   ```env
   DATABASE_URL=postgresql://user:pass@your-cloud-host/beautyhub?sslmode=require
   ```
4. Run migrations once:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
5. ✅ All teammates now read and write the same shared database

---

## ❓ Troubleshooting

### Port already in use

```bash
npx kill-port 4000    # kill frontend port
npx kill-port 8080    # kill API port
```

### "Internal Server Error" on the frontend

The `.next` build cache may be corrupted. Delete it and restart:

```bash
# PowerShell
cd apps/web
Remove-Item -Recurse -Force .next
npm run dev

# bash/zsh
cd apps/web && rm -rf .next && npm run dev
```

### Database connection refused

Check Docker is running:

```bash
docker ps
docker-compose up -d   # restart if containers are stopped
```

### OTP code not arriving in local dev

In `mock` mode, look in the **API terminal output** for a line like:

```
[SMS Mock] Sending to 09123456789: Your code is 48271
```

### Prisma client out of sync

If you see Prisma errors after pulling new migrations:

```bash
cd apps/api
npx prisma generate
npm run db:migrate
```

---

## 📄 License

Private & proprietary — © BeautyHub 2026
