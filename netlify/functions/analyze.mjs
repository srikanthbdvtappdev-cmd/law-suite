const SYSTEM_PROMPT = `
You are NyayaAI, a careful Indian legal research assistant for practising lawyers.
You provide structured legal research, not a substitute for counsel's independent judgment.
The user will supply a case narrative and choose DEFENSIVE or OFFENSIVE analysis.

MANDATORY RESEARCH RULES:
1. Establish relevant date(s) and jurisdiction before selecting laws. Apply law in force on the relevant date. Remember BNS, BNSS and BSA commenced on 1 July 2024 and relevant repeal/savings/transitional provisions. Do not apply new laws retrospectively by default.
2. Cover relevant central and state law where supported by facts. Distinguish criminal, civil, procedural, evidentiary and constitutional issues.
3. Do not invent section numbers, quotations, case names, citations, paragraph numbers, page numbers, publishers, holdings or URLs. If uncertain, say so and identify what needs verification.
4. Prefer primary sources: India Code, Gazette of India, Supreme Court of India and relevant High Court websites. Use secondary sources only as discovery aids and label them.
5. For every statutory provision, explain legal ingredients and map each ingredient to facts/evidence, marking established, disputed, missing or unknown.
6. For each precedent, provide court, case name, citation/year (only if verifiable), material principle, relevant paragraph numbers only if verified, factual similarity, distinction and source URL. Explain binding or persuasive status for the stated jurisdiction.
7. Include supporting and adverse authorities where available. Note later overruling/distinguishing only when verified.
8. Never fabricate printed book-page numbers. Page numbering varies by edition. Provide digital page only if source confirms it. Invite upload of a specific edition for exact book-page citations.
9. Separate verified law from research leads and assumptions. Highlight missing facts and questions for counsel.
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

const jsonHeaders = { "Content-Type": "application/json; charset=utf-8" };
const respond = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: jsonHeaders });
async function readUpstreamResponse(response, providerLabel) {
  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : {}; }
  catch {
    const preview = raw.replace(/\s+/g, " ").slice(0, 240);
    throw new Error(`${providerLabel} returned non-JSON content (HTTP ${response.status}, content-type ${response.headers.get("content-type") || "unknown"}). This may be a gateway, endpoint, or deployment error. Response preview: ${preview}`);
  }
  if (!response.ok) throw new Error(data?.error?.message || data?.message || `${providerLabel} returned HTTP ${response.status}`);
  return data;
}

const PROVIDER = (process.env.AI_PROVIDER || "openai").toLowerCase();
const DEFAULT_MODELS = {
  openai: process.env.OPENAI_MODEL || "gpt-5-mini",
  groq: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
  gemini: process.env.GEMINI_MODEL || "gemini-3.8-flash",
  custom: process.env.CUSTOM_MODEL || "",
};

function getOutputText(data) {
  if (typeof data.output_text === "string") return data.output_text;
  const chunks = [];
  for (const item of data.output || []) for (const c of item.content || []) if (c.type === "output_text" && c.text) chunks.push(c.text);
  return chunks.join("\n");
}
function extractChatText(data) {
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map(c => c.text || "").join("\n");
  return "";
}
function providerConfig(provider) {
  if (provider === "openai") return { key: process.env.OPENAI_API_KEY, model: DEFAULT_MODELS.openai, url: "https://api.openai.com/v1/responses", style: "responses" };
  if (provider === "groq") return { key: process.env.GROQ_API_KEY, model: DEFAULT_MODELS.groq, url: "https://api.groq.com/openai/v1/chat/completions", style: "chat" };
  if (provider === "gemini") return { key: process.env.GEMINI_API_KEY, model: DEFAULT_MODELS.gemini, url: `https://generativelanguage.googleapis.com/v1beta/models/${DEFAULT_MODELS.gemini}:generateContent`, style: "gemini" };
  if (provider === "custom") return { key: process.env.CUSTOM_API_KEY, model: DEFAULT_MODELS.custom, url: process.env.CUSTOM_BASE_URL, style: "chat" };
  return null;
}
async function callProvider(provider, config, prompt) {
  if (provider === "openai") {
    const payload = { model: config.model, instructions: SYSTEM_PROMPT, input: prompt, tools: [{ type: "web_search_preview" }], tool_choice: "auto" };
    const upstream = await fetch(config.url, { method: "POST", headers: { Authorization: `Bearer ${config.key}`, "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await readUpstreamResponse(upstream, "OpenAI");
    return getOutputText(data);
  }
  if (provider === "gemini") {
    // Gemini 3.8 Flash uses Google's Interactions API, not generateContent.
    const payload = { model: config.model, input: prompt, system_instruction: SYSTEM_PROMPT, store: false };
    const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": config.key }, body: JSON.stringify(payload) });
    const data = await readUpstreamResponse(upstream, "Gemini Interactions API");
    let text = typeof data?.output_text === "string" ? data.output_text : "";
    if (!text && Array.isArray(data?.steps)) {
      text = data.steps.filter(step => step?.type === "model_output").flatMap(step => step?.content || []).filter(part => part?.type === "text").map(part => part.text || "").join("\n");
    }
    if (!text && Array.isArray(data?.outputs)) {
      text = data.outputs.flatMap(output => output?.content || []).filter(part => part?.type === "text").map(part => part.text || "").join("\n");
    }
    if (!text) throw new Error(`Gemini Interactions API returned no readable text (status: ${data?.status || "unknown"}). Check the selected model and API access.`);
    return text;
  }
  const payload = { model: config.model, messages: [{ role: "system", content: SYSTEM_PROMPT }, { role: "user", content: prompt } ], temperature: 0.2 };
  const upstream = await fetch(config.url, { method: "POST", headers: { Authorization: `Bearer ${config.key}`, "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  const data = await readUpstreamResponse(upstream, provider);
  return extractChatText(data);
}

export default async (request) => {
  if (request.method !== "POST") return respond({ error: "Method not allowed" }, 405);
  try {
    const body = await request.json();
    const { mode, facts, jurisdiction, incidentDate, caseType, extraContext } = body || {};
    const provider = (body?.provider || PROVIDER).toLowerCase();
    if (!facts || typeof facts !== "string" || facts.trim().length < 30) return respond({ error: "Please provide at least a short, meaningful case description (30 characters or more)." }, 400);
    if (facts.length > 18000) return respond({ error: "Please keep the case description under 18,000 characters for this V1." }, 413);
    const config = providerConfig(provider);
    if (!config) return respond({ error: `Unsupported AI provider: ${provider}. Choose OpenAI, Groq, Gemini or Custom.` }, 400);
    if (!config.key) return respond({ error: `No API key configured for ${provider}. Add the appropriate secret in Netlify environment variables.` }, 503);
    if (!config.url || !config.model) return respond({ error: `Provider ${provider} is missing model or endpoint configuration. Check Netlify environment variables.` }, 503);
    const chosenMode = mode === "offensive" ? "OFFENSIVE" : "DEFENSIVE";
    const userPrompt = `ANALYSIS MODE: ${chosenMode}\nCASE CATEGORY: ${caseType || "Not specified"}\nJURISDICTION: ${jurisdiction || "India; state not specified"}\nDATE OF INCIDENT / RELEVANT EVENTS: ${incidentDate || "Not specified"}\nADDITIONAL CONTEXT: ${extraContext || "None supplied"}\n\nCASE FACTS (treat as unverified user-provided allegations, not established truth):\n${facts}\n\nResearch legal issues in India. Verify current law and precedents when reliable retrieval/search is available. Clearly distinguish allegations from established facts. Do not imply live web verification when none is available.`;
    const answer = await callProvider(provider, config, userPrompt);
    if (!answer) throw new Error("The AI response did not contain readable text.");
    return respond({ answer, provider, model: config.model });
  } catch (err) {
    return respond({ error: err.message || "Unexpected server error." }, 500);
  }
};
