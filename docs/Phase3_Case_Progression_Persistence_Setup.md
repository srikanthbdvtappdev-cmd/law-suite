# NyayaAI Phase 3 — Case Progression Persistence

This update connects the **Move Case Forward** workflow to Supabase and stores progression data by selected case.

## What changed

- Choose an existing, non-archived case in Move Case Forward.
- The questionnaire profile (title, category, jurisdiction, initial summary, and answers) is autosaved to Supabase after a short debounce.
- Saved profile data is loaded when selecting a case and is available after refresh or on another signed-in device in the same organization (subject to Supabase policies).
- Hearing notes are submitted to the existing AI endpoint. On successful analysis, the hearing notes and AI response are saved as a case hearing update.
- Checklist items extracted from the AI response are saved as database tasks; checkbox completion is persisted.
- Hearing updates are shown in chronological history. Each includes the AI summary.
- The reset questionnaire action clears questionnaire/profile summary values but keeps hearing history and tasks.
- Progression draft answers are no longer stored in localStorage. Typed hearing notes are held in UI memory until analysis/save succeeds.

## Database migration

Apply the new SQL migration **after** Phase 1 and Phase 2 migrations:


`supabase/migrations/202611280003_case_progression_persistence.sql`

Steps:
1. Supabase Dashboard → SQL Editor → New query.
2. Open the migration file in this project and copy all of its SQL.
3. Paste and Run.
4. Confirm SQL execution completes successfully before deploying the frontend.

The migration creates:
- `case_progression_profiles`
- `case_hearing_updates`
- `case_progression_tasks`

It enables RLS and grants authenticated access limited by organization-membership policies. Task completion updates are allowed to organization members; hearing updates are read-only after creation in the current UI.

## Deploy

1. Keep your local `.env` file; it is not included in this ZIP.
2. Extract this ZIP over your existing local project folder without deleting `.git`.
3. Apply the migration first (above).
4. Run `npm install` if needed, then `npm run build`.
5. If the build passes, commit and push to GitHub so Netlify deploys.

## Smoke-test after deployment

1. Open NyayaAI and sign in.
2. Navigate to **Move case forward**.
3. Select an existing case from the dropdown.
4. Confirm profile values load.
5. Fill a questionnaire answer and wait for the save indicator to report autosave complete.
6. Refresh the page and select the same case; confirm the answer is still present.
7. Enter a hearing update (at least 20 characters) and run AI analysis.
8. Confirm the hearing update and AI report appear in the timeline.
9. Confirm tasks are visible; toggle a task complete.
10. Refresh and confirm the task remains completed.
11. Select a different case and confirm it does not show the first case's profile/history.

## Notes / limitations

- This was syntax-checked with the TypeScript transpiler for JSX parsing, and the Netlify function was checked with `node --check`. A full Vite production build could not be run here because dependency installation timed out in the environment.
- The current RLS policies are organization-level for firm members. Case-specific assignments and client portal permissions are not yet enforced in this progression module.
- AI-generated legal analysis is a research lead; verify all laws, procedural directions, deadlines, and citations against official sources and court records.
- Do not use real client confidential information until security, backups, access controls, privacy, and applicable professional obligations have been reviewed.
