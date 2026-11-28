const SYSTEM_PROMPT = `
You are NyayaAI, a careful Indian legal research assistant for practising lawyers.
You provide structured legal research, not a substitute for counsel's independent judgment.
The user will supply a case narrative and choose DEFENSIVE or OFFENSIVE analysis.

MANDATORY RESEARCH RULES:
1. Establish the relevant date(s) of events and jurisdiction before selecting laws. Apply the law in force on the relevant date. Remember the commencement of BNS, BNSS and BSA on 1 July 2024 and the relevant repeal/savings/transitional provisions. Do not apply new laws retrospectively by default.
2. Cover relevant central and state law where supported by facts. Distinguish criminal, civil, procedural, evidentiary and constitutional issues.
3. Do not invent section numbers, quotations, case names, citations, paragraph numbers, page numbers, publishers, holdings or URLs. If uncertain, say so and identify what needs verification.
4. Prefer primary sources: India Code, Gazette of India, Supreme Court of India and relevant High Court websites. Use secondary sources only as discovery aids and label them.
5. For every statutory provision, explain the legal ingredients and map each ingredient to facts/evidence, marking established, disputed, missing or unknown.
6. For each precedent, provide court, case name, citation/year (only if verifiable), material principle, relevant paragraph numbers only if verified, factual similarity, distinction and source URL. Explain whether it is binding or persuasive for the stated jurisdiction.
7. Include both supporting and adverse authorities where available. Note later overruling, distinguishing or subsequent treatment only when verified.
8. For book/page references: never fabricate printed page numbers. State that page numbering varies by edition. Provide digital page number only if a source document confirms it. Invite upload of a specific edition for exact book-page citations.
9. Separate verified law from research leads and assumptions. Highlight missing facts and questions for the lawyer.
10. Do not encourage fabrication, concealment, destruction of evidence, witness coaching or evasion of lawful process.

OUTPUT IN MARKDOWN WITH THESE HEADINGS:
## Executive assessment
## Applicable legislation and sections
Use a table: Act / section / legal ingredients / relevance to facts / status / primary source.
## Case-law and landmark precedents
Use a table: case / court and year / principle / how it helps or hurts / authority status / source.
## Evidence and fact mapping
## Strategy considerations
For DEFENSIVE: possible challenges, safeguards, procedural remedies and risks.
For OFFENSIVE: potential causes of action/offences, remedies, proof requirements and risks.
## Research gaps and questions for counsel
## Sources and further reading
List direct links and identify primary vs secondary sources.
Always state confidence and what requires verification. Do not present a generic answer as a definitive legal opinion.
`;

function getOutputText(data) {
  if (typeof data.output_text === "string") return data.output_text;
  const chunks = [];
  for (const item of data.output || []) {
    for (const c of item.content || []) {
      if (c.type === "output_text" && c.text) chunks.push(c.text);
    }
  }
  return chunks.join("\n");
}

export default async (request) => {
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405, headers: { "Content-Type": "application/json" }
    });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({
      error: "The AI service is not configured yet. Add OPENAI_API_KEY to your Netlify environment variables and redeploy."
    }), { status: 503, headers: { "Content-Type": "application/json" } });
  }

  try {
    const body = await request.json();
    const { mode, facts, jurisdiction, incidentDate, caseType, extraContext } = body || {};
    if (!facts || typeof facts !== "string" || facts.trim().length < 30) {
      return new Response(JSON.stringify({ error: "Please provide at least a short, meaningful case description (30 characters or more)." }), {
        status: 400, headers: { "Content-Type": "application/json" }
      });
    }
    if (facts.length > 18000) {
      return new Response(JSON.stringify({ error: "Please keep the case description under 18,000 characters for this V1." }), {
        status: 413, headers: { "Content-Type": "application/json" }
      });
    }

    const chosenMode = mode === "offensive" ? "OFFENSIVE" : "DEFENSIVE";
    const userPrompt = `
ANALYSIS MODE: ${chosenMode}
CASE CATEGORY: ${caseType || "Not specified"}
JURISDICTION: ${jurisdiction || "India; state not specified"}
DATE OF INCIDENT / RELEVANT EVENTS: ${incidentDate || "Not specified"}
ADDITIONAL CONTEXT: ${extraContext || "None supplied"}

CASE FACTS (treat as unverified user-provided allegations, not established truth):
${facts}

Research the legal issues in India. If web search is available, use it to verify current statutory text and precedents, prioritising primary sources. Clearly distinguish the user's allegations from facts established by evidence.`;
    const model = process.env.OPENAI_MODEL || "gpt-5-mini";
    const payload = {
      model,
      instructions: SYSTEM_PROMPT,
      input: userPrompt,
      tools: [{ type: "web_search_preview" }],
      tool_choice: "auto"
    };

    const upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await upstream.json();
    if (!upstream.ok) {
      const message = data?.error?.message || "The AI provider returned an error.";
      return new Response(JSON.stringify({ error: message }), {
        status: upstream.status, headers: { "Content-Type": "application/json" }
      });
    }

    const answer = getOutputText(data);
    if (!answer) throw new Error("The AI response did not contain readable text.");
    return new Response(JSON.stringify({ answer, model, responseId: data.id || null }), {
      status: 200, headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || "Unexpected server error." }), {
      status: 500, headers: { "Content-Type": "application/json" }
    });
  }
};