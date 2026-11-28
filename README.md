# NyayaAI V1.0

A lawyer-focused Indian legal research assistant starter built with React, Vite and Netlify Functions.

## Features in this V1
- Defensive and Offensive case analysis modes
- Case facts, jurisdiction, case category and incident-date inputs
- Server-side multi-provider AI integration: OpenAI, Groq, Google Gemini, and custom OpenAI-compatible chat-completions endpoints
- Provider selector in the workspace; provider secrets remain server-side
- OpenAI Responses API integration with optional web-search tool (web search is not automatically available on the other providers)
- Structured legal report: legislation, precedents, evidence mapping, strategy, research gaps and sources
- Starter legal library and links to official/discovery portals
- Session-only research history
- Responsive UI and print-friendly research report

## Important scope limitations
This is a working MVP, not an exhaustive Indian legal database or a substitute for a lawyer's independent research. The library is a curated index. Exact statutory text, amendments, judgement paragraph numbers and book page numbers must be verified against primary sources. Book pagination varies by publisher and edition. Do not upload confidential client files until suitable security, retention, access-control and privacy arrangements are implemented.

## Provider configuration

Set provider secrets and model names as Netlify environment variables (or in a local `.env` file for Netlify Dev). **Never use `VITE_` prefixes for API keys.** Choose the provider in the workspace dropdown; the selected provider must have its corresponding server-side key configured.

| Provider | Environment variables | Default model |
|---|---|---|
| Groq | `GROQ_API_KEY`, optional `GROQ_MODEL` | `openai/gpt-oss-120b` |
| OpenAI | `OPENAI_API_KEY`, optional `OPENAI_MODEL` | `gpt-5-mini` |
| Google Gemini | `GEMINI_API_KEY`, optional `GEMINI_MODEL` | `gemini-3.8-flash` |
| Custom OpenAI-compatible | `CUSTOM_API_KEY`, `CUSTOM_BASE_URL`, `CUSTOM_MODEL` | required |

`CUSTOM_BASE_URL` must point to the chat-completions endpoint (for example, a provider's `/v1/chat/completions` URL). The custom provider is configured server-side only; no arbitrary URL is accepted from the browser. The API key is never sent to the browser. OpenAI's integration uses the Responses API and web-search tool; the other integrations use their respective chat/generation endpoint and do not have built-in live web search in this starter.

## Local development
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Install Netlify CLI: `npm install -g netlify-cli`.
4. Copy `.env.example` to `.env` and fill only the provider key(s) you want to use. Do not commit `.env`.
5. Run `netlify dev`.
6. Open the local URL shown by Netlify CLI.

The `/api/analyze` endpoint is a Netlify Function. Running only `npm run dev` will not run the function; use `netlify dev`.

## Deploy to Netlify
1. Create a new Git repository and push this project.
2. In Netlify, choose **Add new site → Import an existing project** and connect the repository.
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Functions directory: `netlify/functions` (already configured in `netlify.toml`).
6. In **Site configuration → Environment variables**, add the key(s) for provider(s) you intend to use.
7. Trigger a fresh deploy after adding environment variables.

## API behaviour
`POST /api/analyze` accepts the case inputs and a provider name (`openai`, `groq`, `gemini`, or `custom`). The provider name is an allowlist choice; API keys, model defaults, and the custom endpoint are read from server-side environment variables. The response contains the research Markdown, provider, and model.

## Before production
- Add user authentication and role-based access.
- Add case-level encryption, secure document storage, audit logs and retention controls.
- Add request throttling, usage limits and abuse protection.
- Add licensed and versioned statute/judgement corpora with source provenance.
- Add citation validation, amendment tracking, and human review workflows.
- Complete privacy, confidentiality, terms and legal compliance review.

## Case category and incident picker update
The workspace now uses a visual case-category grid instead of a category dropdown. Select a category to reveal common incident/scenario cards. Selecting a scenario pre-fills the case-facts text area with a guided prompt (not invented facts), which users can edit before analysis.
Categories include Criminal, Civil, Property, Family, Commercial, Consumer, Employment, Constitutional, Cyber / IT, and Other / Not sure.

## Troubleshooting: HTML instead of JSON (Gemini / API route)
If the workspace shows `Unexpected token '<'` while parsing JSON, the browser received an HTML page instead of the expected JSON response. The frontend now reads the response as text first and shows a more useful diagnostic. Common causes are a missing/stale Netlify Functions deployment, a function crash, or a request being served by the SPA fallback instead of `/api/analyze`. Redeploy the latest files, confirm the function `netlify/functions/analyze.mjs` is deployed, and inspect Netlify Functions logs. Gemini upstream responses are also parsed defensively, with non-JSON gateway pages surfaced as a diagnostic error.


### Gemini API compatibility update
Gemini requests now use the Google Gemini generateContent API endpoint (`/v1beta/interactions`), compatible with Gemini 3.8 Flash, instead of the legacy `generateContent` endpoint. The backend reads `output_text` and the structured `steps` model-output format.

## Case Progression (new)

The workspace includes a **Move my case forward** area for ongoing case work:
- A case profile (title, category, jurisdiction, summary).
- A resumable questionnaire with shared and category-specific prompts; answers autosave in browser local storage.
- A court-hearing update field with browser speech-to-text dictation where supported (Chrome support varies by device/browser; otherwise type notes).
- A hearing follow-up AI analysis via the existing `/api/analyze` function, with dedicated prompts for summary, directions/dates, procedural position, next steps, materials, drafting outline, clarifications and verification risks.
- A locally saved hearing timeline and generated action checklist that can be checked off.
- From the main workspace, the current case facts/category/jurisdiction can be carried into this progression workspace.

**Storage and privacy:** Progression data is saved only in this browser's local storage. It is not encrypted, not synced across devices, and is not a secure client file system. Avoid unnecessary personal identifiers. Voice input is browser speech recognition dictation, not an audio recording archive; review its transcript before analysis.

**Legal research limitations:** The hearing follow-up can request legal materials and research leads. Provider-specific live retrieval differs; do not assume Groq or Gemini performed live legal web research. Verify dates, court directions, statutory provisions, and citations against official sources before acting.

## Phase 1 foundation: Supabase Auth + organization onboarding (in progress)

The current branch adds the first authentication foundation:
- Supabase Auth email/password signup, login, logout and password reset request.
- Organization onboarding for the first authenticated user.
- Profile, organization, organization-membership, client, case, and case-member schema.
- Starter tenant-scoped RLS policies.
- Setup screen if Supabase environment variables are missing.
- Existing AI analysis API now requires a Supabase bearer token and validates it server-side with Supabase Auth (configure `SUPABASE_URL` and `SUPABASE_ANON_KEY` in Netlify).

### Supabase setup
1. Create a Supabase project and copy its Project URL and anon/publishable key.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Install dependencies: `npm install` (or `npm install @supabase/supabase-js`).
4. Apply the migration using Supabase CLI after linking your project:
   - `npx supabase login`
   - `npx supabase link --project-ref YOUR_PROJECT_REF`
   - `npx supabase db push`
5. In Supabase Auth, configure the Site URL and redirect URLs for local and deployed sites.
6. For email/password signup, decide whether email confirmation is enabled and configure a suitable email sender before a wider pilot.
7. Start local development with Netlify Dev so the existing AI function is available: `npx netlify dev`.

### Phase 1 caveats
- The AI `/api/analyze` endpoint validates the caller’s Supabase access token, but organization/case-level authorization for AI access is not yet connected. The endpoint is authenticated, not yet tenant/case scoped.
- Case/client policies in this initial migration are organization-scoped; case-specific confidentiality/assignment policies are planned for a later migration and must be completed before real client data. Client accounts are not yet part of firm membership and must not be granted organization-level access.
- This first patch does not yet move case progression from localStorage into the database.
- Confirm the Supabase RLS migration is applied and test with two separate users/organizations before deploying.
- No production confidentiality/security readiness claim is made at this stage.
