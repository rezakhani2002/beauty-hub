# BeautyHub — Complete Architectural & Codebase Context Document

> **Document Purpose**: This comprehensive reference document provides full awareness of the BeautyHub monorepo codebase. It is designed for new developers and coding agents to understand the system architecture, data models, state flows, controller endpoints, multi-tenancy mechanics, and business logic before making any code modifications or additions.

---

## 1. Executive Summary & Domain Overview

**BeautyHub** is an enterprise-grade multi-tenant SaaS platform built for beauty salons and dermatology clinics in Iran. 

### Key Domain Capabilities
* **Multi-Tenant Isolation**: Complete data segregation for salons and clinics, with independent service catalogs, pricing, staff management, and appointment schedules.
* **4-Tier Iranian Location Hierarchy**: Hierarchical location system (*Province* → *City* → *District* → *Neighborhood*) for hyper-local business discovery.
* **Role-Based Access Control (RBAC)**: Support for 5 user roles: `SUPER_ADMIN`, `OWNER`, `SPECIALIST`, `RECEPTIONIST`, and `CLIENT`.
* **Flexible Booking Engine**: Handles multi-service booking, dynamic time-slot calculation (30-minute intervals), pessimistic slot collision checking, walk-in creation by staff, and client cancellation requests.
* **Specialist Scheduling System**: Supports recurring weekly working hours (Saturday–Friday) and one-off overrides (`DAY_OFF` or `CUSTOM_HOURS`).
* **Automated SMS Pipeline**: Redis-backed Bull job queue for OTP login, 24-hour appointment reminders, and 2-hour post-care instruction messages.
* **Financial Receipts & Client CRM**: Basic payment recording (`CASH` and `CARD`), daily financial summaries, client note histories, and appointment auditing.

---

## 2. Monorepo Architecture & Technology Stack

The project is structured as a TypeScript monorepo managed by **Turborepo** and **npm Workspaces**.

```
BeautyHub-develop/
├── apps/
│   ├── api/             # Backend REST API (NestJS v11, Prisma ORM, Bull, Redis)
│   └── web/             # Frontend Application (Next.js 15 App Router, React 19)
├── packages/
│   └── shared/          # Shared Workspace Package (@beautyhub/shared: types, enums, DTOs, constants)
├── package.json         # Workspace root package definition
├── turbo.json           # Turborepo task pipeline configuration
├── tsconfig.base.json   # Base TypeScript configuration
├── docker-compose.yml   # PostgreSQL 16 & Redis 7 container configuration
└── .env.example         # Environment template
```

### Stack Breakdown
| Tier | Technology | Purpose |
| :--- | :--- | :--- |
| **Language** | TypeScript (v5.7) | Shared type safety across full stack |
| **Monorepo Manager** | Turborepo (v2.5) + npm Workspaces | Orchestrates build/dev task dependencies |
| **Backend Framework**| NestJS (v11) | Modular architecture, DI, Guards, Interceptors |
| **Database & ORM** | PostgreSQL 16 & Prisma ORM (v6.8) | Relational database & multi-tenant client extensions |
| **Queue / Background**| Bull (v4) & Redis (v7) | Asynchronous job processing (SMS automation) |
| **Frontend Framework**| Next.js (v15.3 App Router) & React (v19) | Server & Client Components, SSG/SSR |
| **State & Data Fetching**| TanStack React Query (v5) & Axios | Client-side API fetching, caching & sync |
| **Styling** | Vanilla CSS & CSS Variables | Tokens design system (`tokens.css`, `globals.css`) |
| **Localization** | `date-fns-jalali`, `jalaali-js` | Iranian calendar & Saturday-first week indexing |

---

## 3. Core Database Models & Prisma Schema Architecture

Located in `apps/api/prisma/schema.prisma`.

### 3.1 Multi-Tenant Data Isolation Pattern
Multi-tenancy is enforced at the ORM level using Prisma Client extensions in `PrismaService.forTenant(tenantId)` (`apps/api/src/prisma/prisma.service.ts`).
When invoked, the extension automatically injects `where: { tenantId }` into all `findMany`, `findFirst`, `create`, `update`, `delete`, and `count` operations, ensuring strict data isolation across tenants.

### 3.2 Data Models Summary

```mermaid
erDiagram
    User ||--o{ Tenant : "owns"
    User }|--o| Tenant : "belongs to"
    User ||--o| SpecialistProfile : "has profile"
    User ||--o{ Appointment : "books (as Client)"
    Tenant ||--o{ Service : "offers"
    Tenant ||--o{ SpecialistProfile : "employs"
    Tenant ||--o{ Appointment : "hosts"
    Tenant ||--o{ Payment : "collects"
    GlobalServiceCategory ||--o{ GlobalService : "contains"
    GlobalService ||--o{ Service : "instantiates"
    SpecialistProfile ||--o{ SpecialistService : "configures"
    SpecialistProfile ||--o{ WeeklySchedule : "has"
    SpecialistProfile ||--o{ ScheduleOverride : "has"
    Appointment ||--o{ AppointmentService : "includes"
    Appointment ||--o| Payment : "has receipt"
    Province ||--o{ City : "contains"
    City ||--o{ District : "contains"
    District ||--o{ Neighborhood : "contains"
    Neighborhood ||--o{ Tenant : "located in"
```

#### Detailed Model Specifications
1. **User** (`users`): Identity record. Stores `phone` (unique), `firstName`, `lastName`, `gender` (`MALE`/`FEMALE`), `role` (`SUPER_ADMIN`, `OWNER`, `CLIENT`, `SPECIALIST`, `RECEPTIONIST`), `isActive`, `tenantId` (foreign key to `Tenant`), and hashed `refreshToken`.
2. **OtpCode** (`otp_codes`): Manages authentication OTPs. Fields: `phone`, hashed `code`, `expiresAt`, `verified`, `attempts`.
3. **Tenant** (`tenants`): Business profile. Fields: `name`, `slug` (unique URL slug), `type` (`SALON`/`CLINIC`), `phone`, `address`, 4 location foreign keys (`provinceId`, `cityId`, `districtId`, `neighborhoodId`), `ownerId`, `logoUrl`, `isActive`, `isVerified` (Super Admin approval flag).
4. **Location Hierarchy** (`provinces`, `cities`, `districts`, `neighborhoods`): Iranian geographical tree.
5. **GlobalServiceCategory** & **GlobalService**: System-wide standardized catalog of beauty/clinical services (e.g. Laser, Facial, Haircut) partitioned by `TenantType`.
6. **Service** (`services`): Tenant-specific instance of a `GlobalService`. Stores custom `postCareInstructions` and `isActive` flag.
7. **SpecialistProfile** (`specialist_profiles`): Staff member bio and tenant relation linked to a `User`.
8. **SpecialistService** (`specialist_services`): Specialist-specific service mapping. Defines custom `durationMinutes` (min 15) and custom `price` (Decimal).
9. **WeeklySchedule** (`weekly_schedules`): Recurring weekly availability per day (`DayOfWeek`: `SATURDAY` = 0 to `FRIDAY` = 6) with `startTime` and `endTime` ("HH:mm").
10. **ScheduleOverride** (`schedule_overrides`): Date-specific schedule modifications (`DAY_OFF` or `CUSTOM_HOURS`).
11. **Appointment** (`appointments`): Booking records. Tracks `tenantId`, `clientId`, `specialistId`, `status` (`PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `NO_SHOW`, `CANCEL_REQUESTED`), `startTime`, `endTime`, `totalPrice`, `totalDurationMinutes`, `isWalkIn`, `notes`, `cancelledById`, `cancelReason`.
12. **AppointmentService** (`appointment_services`): Immutable snapshot of services attached to an appointment at booking time (capturing price and duration).
13. **Payment** (`payments`): Financial receipt linked to a `COMPLETED` appointment. Stores `amount`, `paymentMethod` (`CASH`/`CARD`), and `paidAt`.
14. **SmsLog** (`sms_logs`): Outbound message logs (`OTP`, `REMINDER`, `POST_CARE`, `BIRTHDAY`) and provider responses.
15. **ClientProfile** (`client_profiles`): Tenant-scoped CRM notes for individual clients.

---

## 4. Shared Package (`@beautyhub/shared`)

Located in `packages/shared/src`. Contains shared domain constants, TypeScript interfaces, and helper functions used by both API and Web.

* **`constants/index.ts`**:
  * `SLOT_DURATION_MINUTES = 30`
  * `OTP_CODE_LENGTH = 5`, `OTP_EXPIRATION_SECONDS = 120`, `OTP_MAX_ATTEMPTS = 3`
  * `REMINDER_HOURS_BEFORE = 24`
  * `IRAN_PHONE_REGEX = /^(\+98|0)9\d{9}$/`
  * `normalizeIranPhone(phone)`: Converts Iranian phone numbers to standard E.164 format (`+989xxxxxxxxx`).
  * `isValidIranPhone(phone)`: Validates format.
  * `WEEK_START_DAY = 0` (Saturday).
  * `CURRENCY_LABEL = 'تومان'`, `CURRENCY_CODE = 'IRR'`.
* **`types/enums.ts`**: Exports `Gender`, `UserRole`, `TenantType`, `AppointmentStatus`, `PaymentMethod`, `DayOfWeek`, `ScheduleOverrideType`, `SmsType`, `SmsStatus`.
* **`types/interfaces.ts`**: Defines standard DTO interfaces (`SendOtpDto`, `VerifyOtpDto`, `UserProfile`, `CreateTenantDto`, `CreateAppointmentDto`, `TimeSlot`, `ApiResponse`, etc.).

---

## 5. Backend Architecture (`apps/api`)

Built on **NestJS v11**.

```
apps/api/src/
├── common/
│   ├── decorators/     # Custom decorators: @CurrentUser(), @CurrentTenant(), @Roles()
│   ├── guards/         # Security guards: JwtAuthGuard, RolesGuard
│   └── interceptors/   # Interceptors: TenantInterceptor (resolves x-tenant-id)
├── modules/
│   ├── auth/           # OTP generation/verification, JWT strategy, profile updates
│   ├── booking/        # Appointment creation, status flow, conflict resolution
│   ├── clients/        # Staff CRM, client list, notes, search
│   ├── location/       # 4-tier location lookup and search API
│   ├── payment/        # Payment receipt recording and daily financial summary
│   ├── service-catalog/# Global & tenant service catalog management
│   ├── sms/            # SMS sending service & provider abstractions (MockProvider)
│   ├── sms-jobs/       # Bull queue processors for 24h reminders & 2h post-care SMS
│   ├── specialist/     # Specialist profiles, weekly schedules, overrides & slot availability
│   └── tenant/         # Business registration, Super Admin approval, staff management
├── prisma/             # Prisma client service & tenant-isolation extensions
├── app.module.ts       # Root NestJS module importing Config, Bull, and Feature modules
├── health.controller.ts# Endpoint GET /api/health
└── main.ts             # Application bootstrapper (Cors, Helmet, Pipes, Swagger)
```

### 5.1 Authentication & Request Lifecycle
1. **Request Interception**: Incoming requests pass through Helmet (security headers) and CORS middleware.
2. **Global Prefix**: All endpoints prefixed with `/api`.
3. **Validation Pipe**: Global `ValidationPipe` validates request DTOs using `class-validator` and `class-transformer` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`).
4. **JWT Verification**: `JwtAuthGuard` triggers Passport `JwtStrategy` (`jwt.strategy.ts`). It extracts the Bearer token and re-verifies the user's role and `tenantId` directly against the database to avoid stale JWT claim issues.
5. **Role Guard**: `RolesGuard` verifies user roles specified via `@Roles(...)`. `SUPER_ADMIN` bypasses role restrictions.
6. **Tenant Context**: `TenantInterceptor` detects `tenantId` from authenticated staff user records or reads the `x-tenant-id` header for public/client queries.

### 5.2 Summary of API Controllers & Endpoints

#### `AuthController` (`/api/auth`)
* `POST /auth/otp/send`: Sends OTP to phone (In `development`, defaults to `12345`).
* `POST /auth/otp/verify`: Verifies OTP code, creates client user if new, returns access & refresh tokens.
* `POST /auth/refresh`: Rotates JWT access token using refresh token.
* `GET /auth/me`: Returns current authenticated user profile.
* `PATCH /auth/me`: Updates first name, last name, and gender.
* `POST /auth/me/request-phone-change`: Initiates phone change by sending OTP to new phone.
* `POST /auth/me/confirm-phone-change`: Verifies OTP on new phone and updates user record.

#### `TenantController` (`/api/tenants`)
* `POST /tenants/register`: Authenticated registration of a new salon/clinic (sets `isVerified = false`).
* `POST /tenants/public-register`: Unauthenticated guest business registration.
* `GET /tenants/admin/pending`: [Super Admin] Lists pending unverified businesses.
* `PATCH /tenants/admin/:id/approve`: [Super Admin] Approves a tenant (`isVerified = true`).
* `PATCH /tenants/admin/:id/reject`: [Super Admin] Rejects/deactivates a tenant.
* `GET /tenants/me`: Retrieves current user's business profile.
* `PATCH /tenants/me`: [Owner] Updates business name, description, address, phone.
* `GET /tenants/staff`: [Owner] Lists all staff members in the tenant.
* `POST /tenants/staff`: [Owner] Adds a new staff member (Specialist or Receptionist).
* `PATCH /tenants/staff/:id`: [Owner] Updates staff details, role, or specialist services.
* `DELETE /tenants/staff/:id`: [Owner] Removes staff member (reverts role to `CLIENT`).
* `GET /tenants/search`: Public business search with location and category filters.
* `GET /tenants/:slug`: Public lookup of a business profile by slug.

#### `BookingController` (`/api/appointments`)
* `POST /appointments`: [Client] Creates online appointment.
* `POST /appointments/walk-in`: [Staff] Creates walk-in appointment for a client.
* `PATCH /appointments/:id/status`: [Staff] Updates appointment status (`CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `NO_SHOW`).
* `POST /appointments/:id/cancel-request`: [Client] Requests cancellation for own appointment (sets status to `CANCEL_REQUESTED`).
* `GET /appointments`: [Staff] Lists tenant appointments with status, specialist, and date filters.
* `GET /appointments/my`: [Client] Gets personal appointment booking history.
* `GET /appointments/:id`: Gets details of a specific appointment.

#### `SpecialistController` (`/api/specialists`)
* `POST /specialists`: [Owner] Creates a specialist profile.
* `GET /specialists/public` & `GET /specialists`: Lists specialists for a tenant (filterable by services).
* `GET /specialists/:id`: Gets specialist detail including assigned services.
* `PATCH /specialists/:id` & `DELETE /specialists/:id`: Updates or deactivates a specialist.
* `POST /specialists/:id/schedule` & `GET /specialists/:id/schedule`: Manages recurring weekly schedules.
* `POST /specialists/:id/overrides`, `GET /specialists/:id/overrides`, `DELETE /specialists/overrides/:overrideId`: Manages date-specific overrides.
* `GET /specialists/:id/availability`: Public endpoint to calculate available time slots for a given date and service duration.

#### `ServiceCatalogController` (`/api/catalog`)
* `GET /catalog/global`: Lists standardized global service catalog.
* `POST /catalog/services`, `GET /catalog/services`, `PATCH /catalog/services/:id`, `DELETE /catalog/services/:id`: Tenant service catalog CRUD.
* `GET /catalog/public/:tenantId`: Public listing of active services for a salon/clinic.

#### `PaymentController` (`/api/payments`)
* `POST /payments`: [Staff] Records cash or card payment for a `COMPLETED` appointment.
* `GET /payments/daily`: [Staff] Gets daily financial summary (totals, cash vs. card breakdowns).

#### `ClientsController` (`/api/clients`)
* `GET /clients`: [Staff] Paginated list of clients who have booked with the tenant.
* `GET /clients/search`: [Staff] Fast lookup of clients by phone number.
* `GET /clients/:id`: [Staff] Detailed client profile.
* `PATCH /clients/:id/notes`: [Staff] Updates CRM notes for a client.
* `PATCH /clients/:id` & `DELETE /clients/:id`: Updates client information or removes client record.

#### `LocationController` (`/api/locations`)
* `GET /locations/provinces`: Lists all Iranian provinces.
* `GET /locations/provinces/:id/cities`: Lists cities in a province.
* `GET /locations/cities/:id/districts`: Lists districts in a city.
* `GET /locations/districts/:id/neighborhoods`: Lists neighborhoods in a district.
* `GET /locations/search?q=...`: Search across location hierarchy.

---

## 6. Frontend Architecture (`apps/web`)

Built on **Next.js 15 App Router** and **React 19**.

```
apps/web/src/
├── app/
│   ├── (admin)/        # Super Admin portal (/admin)
│   ├── (auth)/         # Auth pages (/login, /register, /staff/login)
│   ├── (dashboard)/    # Salon management portal (/dashboard/*)
│   └── (public)/       # Landing (/), Search (/search), Profile (/[tenantSlug]), Booking (/[tenantSlug]/book)
├── components/         # Reusable UI components & Dashboard Modals (WalkInModal, ScheduleModal, CheckoutModal)
├── contexts/           # React Contexts: AuthContext, ToastContext, QueryProvider
├── lib/                # Axios API client setup (api-client.ts)
└── styles/             # Vanilla CSS Modules (tokens.css, globals.css, pages/, components/)
```

### 6.1 State Management & Auth Flow
* **`AuthContext`**: Manages current user state, token rehydration from `GET /auth/me` on mount, and cookie storage via `js-cookie`.
* **`apiClient` (`lib/api-client.ts`)**: Pre-configured Axios instance. Automatically injects `Authorization: Bearer <token>` from cookies. Automatically redirects to `/login` on HTTP 401 response.
* **Query Caching**: Managed by `@tanstack/react-query` wrapper (`QueryProvider`).

### 6.2 Primary Frontend Routes

| Route Group | Path | Description |
| :--- | :--- | :--- |
| **Public** | `/` | Platform landing page with hero search and featured businesses |
| | `/search` | Directory search page with location cascade filters and type filters |
| | `/[tenantSlug]` | Public salon/clinic profile page listing staff, services, and location |
| | `/[tenantSlug]/book` | 4-Step public booking wizard (Service → Specialist → Slot → Confirm) |
| | `/my-appointments` | Client dashboard to view upcoming/past bookings and request cancellation |
| **Auth** | `/login` | Client OTP login / registration page |
| | `/register` | Business owner onboarding form (Salon/Clinic request) |
| | `/staff/login` | Dedicated staff portal login page |
| **Dashboard**| `/dashboard` | Main operational dashboard for Owners, Receptionists, and Specialists |
| | `/dashboard/services` | Service catalog management (pricing, duration, post-care) |
| | `/dashboard/staff` | Staff directory, role assignment, and service mapping |
| | `/dashboard/clients` | Client CRM directory, search, and history notes |
| | `/dashboard/my-schedule`| Specialist weekly availability and override manager |
| | `/dashboard/finances` | Daily income receipt ledger and payment processing |
| | `/dashboard/profile` | Business profile settings (address, description, phone) |
| | `/dashboard/pending-approval` | Pending approval notification screen for unverified tenants |
| **Admin** | `/admin` | Super Admin dashboard to approve or reject pending tenant registrations |

---

## 7. Configuration & Environment Variables

The project uses a single `.env` file at the repository root.

```ini
# Database (PostgreSQL)
DATABASE_URL=postgresql://beautyhub:beautyhub_secret@localhost:5432/beautyhub?schema=public

# Cache & Job Queue (Redis)
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT Secrets
JWT_ACCESS_SECRET=change-me-to-a-random-secret
JWT_REFRESH_SECRET=change-me-to-another-random-secret
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d

# OTP Settings
OTP_LENGTH=5
OTP_EXPIRATION_SECONDS=120
OTP_MAX_ATTEMPTS=3

# SMS Provider Configuration (mock, kavenegar, ghasedak, melipayamak)
SMS_PROVIDER=mock
SMS_API_KEY=your-sms-provider-api-key

# Server Ports
API_PORT=3001
WEB_PORT=3000
NODE_ENV=development
```

---

## 8. Development Gotchas & Operational Guidelines

> [!IMPORTANT]
> **Build Dependency Order**:
> The NestJS API (`apps/api`) and Next.js frontend (`apps/web`) both import TypeScript interfaces and constants from `@beautyhub/shared`.
> If `@beautyhub/shared` has not been compiled (`npm run build` in `packages/shared`), running `npm run dev` will cause module resolution errors (`Cannot find module '@beautyhub/shared'`). Always ensure `@beautyhub/shared` is compiled prior to starting app dev servers.

### Common Workspace Commands
```bash
# Install all dependencies across workspaces
npm install

# Build shared package first
npm run build --workspace=packages/shared

# Start development servers via Turborepo
npm run dev

# Database Operations
npm run db:migrate    # Run Prisma migrations
npm run db:seed       # Seed Iranian location data & global service categories
npm run db:studio     # Open Prisma Studio UI
```

### Seeding & Initial Database Setup
* **`apps/api/prisma/seed.ts`**: Populates the database with:
  1. Iranian provinces, cities, districts, and neighborhoods.
  2. Global Service Categories (`Hair`, `Nails`, `Skin`, `Laser`, etc.).
  3. Default Global Services linked to categories.
* **`apps/api/src/cli/create-admin.ts`**: Script to generate a `SUPER_ADMIN` user account for testing approval workflows.
