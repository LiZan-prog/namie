# KMH Chronic Patient Care

KMH Chronic Patient Care is a browser-based refill and patient record application for a clinic pharmacist. It provides patient registration, multiple chronic-condition tracking, chronic and short-term medication records, dispensing history, substitutions, notes, and a refill dashboard.

The application is a plain JavaScript single-page application built with Vite. Supabase provides authentication and PostgreSQL-backed data storage.

## Technology

- Vite 5
- Plain JavaScript ES modules
- Supabase JavaScript client
- Supabase Auth
- PostgreSQL with Row Level Security
- Plain HTML and CSS

## Features

- Supabase email/password sign-in
- Refill dashboard with overdue, due-soon, current, and substitution status
- Search and filter patients by name, condition, medication, and refill status
- Add, view, edit, and delete patient records
- Track a primary condition and additional chronic conditions
- Maintain regular medications and refill intervals
- Record dispensed medication and substitutions
- Record short-term treatments separately from chronic medication
- Maintain pharmacist notes
- Configure condition-specific medication names and strengths

## Requirements

- Node.js 18 or newer
- npm
- A Supabase project

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root:

   ```dotenv
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-key
   ```

   Use the public anon key, not the service-role key. The Supabase **Project URL** and **Project API keys** are available in Supabase under **Project Settings → API**.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:5173`.

The app remains on the setup-needed screen if either environment variable is missing.

## Supabase setup

Apply the SQL files in the Supabase SQL Editor in this order:

1. [`supabase/schema.sql`](supabase/schema.sql) - creates tables, indexes, the patient-number sequence, starter medication catalog data, and data migrations.
2. [`supabase/policies.sql`](supabase/policies.sql) - enables Row Level Security and restricts table access to authenticated users.

For an existing database that already uses the earlier patient-condition schema, [`supabase/migrations/20261102000000_patient_conditions.sql`](supabase/migrations/20261102000000_patient_conditions.sql) adds the `conditions` array and backfills it from the legacy `condition` column.

The SQL scripts are written to be safe to run repeatedly. Rerunning the schema does not remove patient or medication data.

Create at least one user in Supabase under **Authentication → Users** before opening the application.

## Commands

```bash
npm run dev       # Start the Vite development server
npm run build     # Create a production build in dist/
npm run preview   # Preview the production build locally
```

## Application structure

```text
index.html                  HTML entry point
src/main.js                 Authentication bootstrap and hash-route dispatch
src/style.css               Shared application styles
src/config.js               Fixed condition, form, sex, status, and refill values
src/supabase.js             Supabase client and all database operations
src/pages/                  Top-level application screens
src/components/             Shared page and form UI components
src/lib/                    DOM, date, catalog, status, and patient helpers
supabase/schema.sql         Database schema and initial catalog
supabase/policies.sql       Row Level Security policies
supabase/migrations/        Incremental database migrations
dist/                       Generated production build
```

### Entry and routing

[`src/main.js`](src/main.js) is the application entry point. It:

- Loads the shared stylesheet.
- Checks for Supabase configuration.
- Reads the current Supabase session.
- Displays the sign-in screen when signed out.
- Reacts to authentication state changes.
- Maps hash routes to page render functions.

Supported routes:

| Route | Page |
| --- | --- |
| `#/dashboard` | Refill dashboard |
| `#/patients` | Patient list |
| `#/patients/new` | Add patient |
| `#/patients/:id` | Patient details |
| `#/medications` | Medication catalog |

Unknown routes redirect to `#/dashboard`.

### Pages

- [`src/pages/login.js`](src/pages/login.js) renders sign-in UI and password visibility controls.
- [`src/pages/dashboard.js`](src/pages/dashboard.js) loads patients and catalog data, calculates refill metrics, filters rows, and opens dispense actions.
- [`src/pages/patients.js`](src/pages/patients.js) renders condition counts and the searchable patient table.
- [`src/pages/add-patient.js`](src/pages/add-patient.js) validates and creates a patient, with optional initial medication and substitution details.
- [`src/pages/patient-details.js`](src/pages/patient-details.js) manages patient details, conditions, medication, notes, short-term treatments, dispense history, and deletion.
- [`src/pages/medication.js`](src/pages/medication.js) edits the medication and alternative-medication catalog.

### Components

- [`src/components/layout.js`](src/components/layout.js) renders the application header and navigation.
- [`src/components/medication-picker.js`](src/components/medication-picker.js) renders medication, strength, form, and dose fields.
- [`src/components/short-term-fields.js`](src/components/short-term-fields.js) renders fields for a short-term treatment.
- [`src/components/dispense-modal.js`](src/components/dispense-modal.js) records a dispense and optional substitute or short-term treatment.

### Shared libraries

- [`src/lib/date.js`](src/lib/date.js) provides UTC-stable ISO date, formatting, and age calculations.
- [`src/lib/status.js`](src/lib/status.js) calculates refill states and medication display values.
- [`src/lib/catalog.js`](src/lib/catalog.js) resolves medications and strengths for one or more conditions.
- [`src/lib/dom.js`](src/lib/dom.js) provides HTML escaping, options, notifications, busy controls, and load-error UI.
- [`src/lib/patient.js`](src/lib/patient.js) normalizes primary and additional patient conditions.

## Data model

### `patients`

Stores one row per patient. `condition` is the primary/legacy condition; `extra_conditions` and the migration-added `conditions` field support additional chronic conditions.

Important fields include:

- `pid`: display identifier such as `ID 0001`
- `name`, `phone`, `dob`, `sex`, `address`
- `condition`: primary condition
- `extra_conditions`: additional conditions
- `refill_every`: refill interval in days
- `last_given`: date of the most recent dispense
- `alt_medication` and `alt_reason`: most recent substitution details

### `patient_medications`

Stores the patient's regular chronic medication list. Each row belongs to a patient and includes medication name, strength, form, and dose.

### `dispenses`

Stores dispense history, including the date, display text of medication given, and any substitute. The latest row is not used alone for all patient state; the patient record also stores `last_given`, `alt_medication`, and `alt_reason`.

### `short_term_treatments`

Stores treatments prescribed during a visit. These have a prescribed date and a duration of 1–14 days and do not modify the chronic refill schedule.

### `notes`

Stores timestamped pharmacist notes for individual patients.

### `medication_catalog`

Stores medication and alternative choices grouped by condition. Each row has a name, kind, and strength list.

## Data and rendering conventions

- PostgreSQL `date` values are handled as `YYYY-MM-DD` strings.
- Date calculations use UTC day numbers to avoid local timezone and daylight-saving shifts.
- Database reads and writes are centralized in [`src/supabase.js`](src/supabase.js).
- All database values inserted into HTML must pass through `esc()` or the corresponding option helper.
- Pages export a `render(view, options)` function and render inside the supplied `view` element.
- Reusable UI actions call Supabase functions and reload the relevant page state after successful writes.

## Deployment

Deploy through Vite-compatible static hosting such as Vercel:

1. Build with `npm run build`.
2. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the hosting environment.
3. Deploy the contents of `dist/` or configure the project for Vite builds.
4. Redeploy after changing environment variables.

The application uses hash routes, so no server rewrite rules are required for route navigation.

## Security

- Never expose a Supabase service-role key in a browser environment.
- The SQL policy file enables Row Level Security and permits data access only to Supabase-authenticated users.
- Create and manage sign-in users only through the Supabase Auth dashboard or an appropriately authorized administration workflow.
- Supabase policies are not a substitute for protecting environment variables or reviewing SQL changes.

## Troubleshooting

- **Setup needed screen:** Confirm both Vite environment variables are present and restart the development server after changing `.env`.
- **Wrong email or password:** Confirm the user exists under Supabase Authentication → Users.
- **Blank or failing page:** Open the browser Console. Database failures include the operation name from [`src/supabase.js`](src/supabase.js).
- **Missing patient data:** Verify the row and related tables in Supabase Table Editor.
- **Missing medication choices:** Confirm medication catalog rows exist for the patient's condition.
- **Migration or policy errors:** Run `schema.sql` first, then `policies.sql`, and run migrations before starting the app.
