# Pull Request: Slot Validation Engine & Environment Stabilization

## 1. Feature Overview

This PR introduces a robust, pessimistic locking slot-based availability engine for the booking module, solving two heavily coupled constraints:

*   **Specialist Constraint (Contiguous Slots):** The schedule engine now accurately calculates 30-minute availability blocks based on service duration. It steps through the agenda incrementally, ensuring that the selected block guarantees contiguous free time without intersecting pre-existing appointments.
*   **Client Constraint (Overlap Prevention):** A pessimistic validation lock has been injected into the appointment creation flow. The system independently verifies the `clientId` (resolving walk-in profiles *prior* to checks) against existing active appointments. If a client attempts to double-book themselves—even with a different specialist—the transaction is rolled back with a strict `409 ConflictException`.
*   **Timezone Fix:** Overhauled the slot generator's date string parser. The engine now constructs dynamic boundaries `(new Date(y, m, d, h, m))` relative to the local execution timezone, removing hardcoded `Z` shifts that historically pushed schedules out of sync on boundary thresholds.

## 2. Port Configuration Update

To mitigate aggressive Windows Hyper-V dynamic port exclusions (`EACCES: permission denied`), the local development ports have been decoupled from default ranges:
*   **NestJS API:** Migrated from `8001` to `8080`.
*   **Next.js Web:** Migrated from `3000` to `4000` (initially targeted 3005).

CORS configurations and internal API client base URLs (`api-client.ts`) have been synchronized globally to reflect this architectural shift.

## 3. Files Modified & Created

### Core Logic Modified
*   `apps/api/src/modules/booking/booking.service.ts` - Refactored client profile resolution and injected pessimistic overlap locks.
*   `apps/api/src/modules/specialist/specialist.service.ts` - Implemented accurate local timezone date casting and client-agenda slot filtering.
*   `apps/api/src/modules/specialist/specialist.controller.ts` - Added optional `clientId` parameter passthrough.

### Configuration Modified
*   `apps/api/src/main.ts` - Updated CORS.
*   `apps/web/package.json` - Updated dev script ports.
*   `apps/web/src/lib/api-client.ts` - Updated backend base URL.
*   `.env` / `apps/api/.env` - Updated `API_PORT`.

### Testing Assets Created
*   `apps/api/src/modules/booking/booking.service.spec.ts` - Comprehensive unit tests mocking double bookings and profile resolutions.
*   `apps/api/src/modules/specialist/specialist.service.spec.ts` - Unit tests validating local timezone offsets and contiguous slot generation.
*   `apps/api/jest.config.js` - Integrated to resolve `ts-jest` parser mismatches.
*   `manual-test.http` - End-to-end REST client testing payload definitions.

---

## 4. Admin Testing Guide

> [!IMPORTANT]  
> **Authentication Note:** Before running manual tests or interacting with the endpoints, you must generate a JWT token via the `/api/auth/otp/send` and `/api/auth/otp/verify` endpoints. Inject the resulting Bearer Token into your headers to authorize Tenant and Appointment creation.

Please execute the following steps to thoroughly vet the engine:

### A. Automated Tests
To run the specialized Jest testing suite against the newly implemented locking constraints:
1. Open your terminal at the repository root.
2. Run:
   ```bash
   npm run test --workspace=apps/api
   ```
3. Confirm all 6 tests evaluating overlap rejections and contiguous generation resolve to **PASS**.

### B. Manual API Testing
A `manual-test.http` file has been provided at the project root for rapid endpoint verification. 

1. **Spin up the application:**
   ```bash
   npm run dev
   ```
2. Navigate to the **Swagger UI** to populate prerequisites: [http://localhost:8080/api/docs](http://localhost:8080/api/docs).
3. Open `manual-test.http` in your IDE. You can use the **VS Code REST Client** extension to execute calls directly inline.
4. Replace the `@tenantId`, `@specialist1Id`, `@specialist2Id`, and `@serviceId` placeholder variables at the top of the file with live UUIDs from your Swagger session.
5. **Execute Scenario 1:** Run the GET availability endpoint to confirm 15-minute standard intervals.
6. **Execute Scenario 2:** POST a walk-in booking payload to claim a 60-minute block.
7. **Execute Scenario 3:** POST a conflicting booking payload targeting identical times but a separate specialist. Confirm you receive `409 Conflict`.
8. **Execute Scenario 4:** Re-query the GET availability endpoint while passing the `clientId` URL parameter. Verify the booked times are dynamically masked (`isAvailable: false`).
