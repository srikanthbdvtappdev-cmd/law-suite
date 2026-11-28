# NyayaAI V1.0

A lawyer-focused Indian legal research assistant starter built with React, Vite and Netlify Functions.

## Features in this V1
- Defensive and Offensive case analysis modes
- Case facts, jurisdiction, case category and incident-date inputs
- Server-side OpenAI Responses API integration
- Optional web research tool invocation for current legal research
- Structured legal report: legislation, precedents, evidence mapping, strategy, research gaps and sources
- Starter legal library and links to official/discovery portals
- Session-only research history
- Responsive UI and print-friendly research report

## Important scope limitations
This is a working MVP, not an exhaustive Indian legal database or a substitute for a lawyer's independent research. The library is a curated index. Exact statutory text, amendments, judgement paragraph numbers and book page numbers must be verified against primary sources. Book pagination varies by publisher and edition. Do not upload confidential client files until suitable security, retention, access-control and privacy arrangements are implemented.

## Local development
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Install Netlify CLI: `npm install -g netlify-cli`.
4. Set `OPENAI_API_KEY` in your shell or in a local `.env` file (do not commit it).
5. Run `netlify dev`.
6. Open the local URL shown by Netlify CLI.

The `/api/analyze` endpoint is a Netlify Function. Running only `npm run dev` will not run the function; use `netlify dev`.

## Deploy to Netlify
1. Create a new Git repository and push this project.
2. In Netlify, choose **Add new site → Import an existing project** and connect the repository.
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Functions directory: `netlify/functions` (already configured in `netlify.toml`).
6. In **Site configuration → Environment variables**, add:
   - `OPENAI_API_KEY` = your secret API key
   - `OPENAI_MODEL` = `gpt-5-mini` (optional)
7. Trigger a fresh deploy after adding the environment variables.

Never put the API key in `src/`, `VITE_` variables, browser JavaScript, GitHub, or a public ZIP.

## API behaviour
`POST /api/analyze` accepts:
```json
{
  "mode": "defensive",
  "facts": "A sufficiently detailed case narrative...",
  "jurisdiction": "Karnataka",
  "incidentDate": "2024-08-01",
  "caseType": "Criminal",
  "extraContext": "FIR registered..."
}
```
The server calls `https://api.openai.com/v1/responses`. The function requests web search capability to support source discovery. Web tool availability, model access and API billing depend on the connected OpenAI API project. The function returns the model's research brief as Markdown.

## Before production
- Add user authentication and role-based access.
- Add case-level encryption, secure document storage, audit logs and retention controls.
- Add request throttling, usage limits and abuse protection.
- Add licensed and versioned statute/judgement corpora with source provenance.
- Add citation validation, amendment tracking, and human review workflows.
- Complete privacy, confidentiality, terms and legal compliance review.
