# NyayaAI Phase 2.1 — Clients & Cases

This release adds firm-scoped Client and Case pages to the existing React/Vite app.

## Included
- Clients: create, edit, search, and archive client records (archiving is soft; no delete button).
- Cases: create, edit, search, and change status (active, pending, closed, archived).
- Case details: title, case number, type, linked client, jurisdiction/court, filing date, next hearing date, assigned lawyer (text for this phase), summary.
- Database-backed list and form operations using the current authenticated Supabase client.
- Organization ID is included in writes and queries; the existing database RLS policies restrict rows to organization membership.
- A database trigger rejects a case/client link if the client is from a different organization.
- Updated-at triggers for client and case records.

## Apply the database migration first
The original Phase 1 migration is already applied to the project. Run only the new migration in this release:


`supabase/migrations/202611280002_clients_cases_module.sql`

Steps:
1. Open the Supabase Dashboard for the NyayaAI project.
2. Select SQL Editor and create a new query.
3. Open the migration file, copy all SQL, and paste it into the query.
4. Click Run. Confirm it completes without an error.

## Deploy the frontend
1. Back up your working local folder.
2. Extract this ZIP over your existing `law-suite` working folder. It intentionally omits `.env`, `.git`, `node_modules`, and `dist`.
3. Keep your local `.env` file. It should contain only the frontend project URL and publishable/anon key, not a database password or Supabase service-role key.
4. In the project terminal run `npm install` if dependencies need refreshing, then `npm run build`.
5. If the build succeeds, commit and push the changed files so Netlify deploys them.


## Authorization note
The existing Phase 1 policies provide organization-level access to clients and cases for organization members. This phase does **not** implement per-case member restrictions, client portal permissions, or a full role-based permission matrix. Do not treat this release as final production-grade confidentiality controls for sensitive case files until those are implemented and security-tested.
